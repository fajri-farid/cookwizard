import "server-only";

import { z } from "zod";
import { clarificationSchema, recipeSchema } from "./recipe";
import {
  fitsStock,
  hasUndeclaredIngredient,
  isPlainWater,
  readRecipeContext,
  recipeUnit,
  usesExcludedIngredient,
  words,
} from "./recipe-context";

const generatedRecipeSchema = recipeSchema.pick({ dishTitle: true, desc: true }).extend({
  ingredients: z
    .array(
      z.object({
        name: z
          .string()
          .trim()
          .max(100)
          .regex(/^\p{L}[\p{L}\p{N} '\u2019-]*$/u),
        amount: z.number().min(0.001).max(100_000),
        unit: z.string().trim().min(1).max(24),
      }),
    )
    .min(1)
    .max(40),
  steps: recipeSchema.shape.recipe,
});

const blockedMessages = {
  unsafe_ingredient:
    "Ada bahan yang berisiko. Keluarkan bahan yang tidak layak dari daftar sebelum membuat resep.",
  unsafe_preparation: "Cara memasak pada hasil ini berisiko. Coba buat ulang resep.",
  allergy_conflict:
    "Bahan yang tersedia bertentangan dengan pantangan yang kamu tulis. Coba masukkan bahan lain.",
};

const modelResponseSchema = z.object({
  result: z.union([
    z.object({ status: z.literal("recipe"), recipe: generatedRecipeSchema }),
    clarificationSchema,
    z.object({
      status: z.literal("blocked"),
      reason: z.enum(["unsafe_ingredient", "allergy_conflict"]),
    }),
  ]),
});

export const modelResultJsonSchema = z.toJSONSchema(modelResponseSchema, {
  io: "input",
  override: ({ jsonSchema }) => {
    // Gemini needs the shape. Zod checks these limits and text patterns after generation.
    delete jsonSchema.pattern;
    delete jsonSchema.minLength;
    delete jsonSchema.maxLength;
    delete jsonSchema.minimum;
    delete jsonSchema.maximum;
    delete jsonSchema.minItems;
    delete jsonSchema.maxItems;
    if (typeof jsonSchema.const === "string") {
      jsonSchema.enum = [jsonSchema.const];
      delete jsonSchema.const;
    }
  },
});
delete modelResultJsonSchema.$schema;

export function blockedRecipe(reason: keyof typeof blockedMessages) {
  return { status: "blocked" as const, message: blockedMessages[reason] };
}

const quantityFormat = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 6,
  useGrouping: false,
});

export function validateModelResult(text: string | undefined, input: string) {
  if (!text) return { status: "invalid", reason: "empty_response" } as const;
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return { status: "invalid", reason: "invalid_json" } as const;
  }
  const result = modelResponseSchema.safeParse(payload);
  if (!result.success) return { status: "invalid", reason: "invalid_response_schema" } as const;
  const outcome = result.data.result;
  if (outcome.status === "blocked") return blockedRecipe(outcome.reason);
  if (outcome.status === "clarification") return outcome;

  const { dishTitle, desc, ingredients, steps } = outcome.recipe;
  const { available, excluded, implicitWater } = readRecipeContext(input);
  const names = ingredients.map((ingredient) => words(ingredient.name));
  if (new Set(names).size !== names.length)
    return { status: "invalid", reason: "duplicate_ingredient" } as const;
  if (ingredients.some(({ name }) => usesExcludedIngredient(name, excluded))) {
    return blockedRecipe("allergy_conflict");
  }

  const ingredientsForDisplay: string[] = [];
  if (implicitWater && ingredients.every(({ name }) => isPlainWater(name))) {
    return { status: "invalid", reason: "ingredient_stock_mismatch" } as const;
  }
  for (const { name, amount, unit } of ingredients) {
    const normalizedUnit = recipeUnit(unit);
    if (!normalizedUnit) return { status: "invalid", reason: "unsupported_unit" } as const;
    if (
      !(implicitWater && isPlainWater(name)) &&
      !fitsStock(name, amount, normalizedUnit, available)
    )
      return { status: "invalid", reason: "ingredient_stock_mismatch" } as const;
    ingredientsForDisplay.push(`${quantityFormat.format(amount)} ${normalizedUnit} ${name}`);
  }

  const used = new Set<number>();
  const recipe = steps.map((step) =>
    step.replace(/\{(\d+)\}/gu, (reference, index: string) => {
      const ingredientIndex = Number(index) - 1;
      const ingredient = ingredients[ingredientIndex];
      if (!ingredient) return reference;
      used.add(ingredientIndex);
      return ingredient.name;
    }),
  );
  if (used.size !== ingredients.length || recipe.some((step) => /[{}]/u.test(step)))
    return { status: "invalid", reason: "invalid_step_reference" } as const;
  const inlineQuantity =
    /\b(?:\d+(?:[.,/]\d+)?|setengah)\s*(?:(?:g|gr|gram|kg|ml|liter|butir|buah|siung|potong|sdm|sdt)\s+)?\{\d+\}/iu;
  if (steps.some((step) => inlineQuantity.test(step)))
    return { status: "invalid", reason: "quantity_in_step" } as const;
  if (steps.some((step) => hasUndeclaredIngredient(step, names, excluded, implicitWater)))
    return { status: "invalid", reason: "undeclared_ingredient_in_step" } as const;

  const unsafeServing =
    /\b(?:sajikan|hidangkan|makan|konsumsi)\s+(?:(?:ayam|unggas|bebek|daging|telur|ikan|udang)\s+)?(?:secara\s+)?(?:mentah|setengah matang|tanpa dimasak)\b/u;
  if ([dishTitle, desc, ...recipe].some((step) => unsafeServing.test(words(step)))) {
    return blockedRecipe("unsafe_preparation");
  }

  for (const name of names) {
    if (!/\b(?:ayam|bebek|unggas|kalkun|puyuh)\b/u.test(name)) continue;
    if (/\b(?:telur|kaldu|bumbu|matang|goreng|rebus|panggang)\b/u.test(name)) continue;
    // The USDA minimum internal temperature for poultry is 74 °C.
    const cooked = recipe.some((step) => {
      const normalized = words(step);
      return (
        ` ${normalized} `.includes(` ${name} `) &&
        /\b(?:masak|panggang|rebus|kukus|goreng|tumis)\b/u.test(normalized) &&
        /\b74 c\b/u.test(normalized)
      );
    });
    if (!cooked) return { status: "invalid", reason: "missing_poultry_cooking_step" } as const;
  }

  const formatted = recipeSchema.safeParse({
    dishTitle,
    desc,
    ingredients: ingredientsForDisplay,
    recipe,
  });
  if (!formatted.success) return { status: "invalid", reason: "invalid_formatted_recipe" } as const;
  return { status: "recipe" as const, data: { id: crypto.randomUUID(), recipe: formatted.data } };
}
