import { z } from "zod";

export const ingredientInput = z.object({
  bahan: z.string().trim().min(2).max(1000),
});

export const recipeSchema = z.object({
  dishTitle: z.string().trim().min(1).max(150),
  desc: z.string().trim().min(1).max(1600),
  ingredients: z.array(z.string().trim().min(1).max(350)).min(1).max(40),
  recipe: z.array(z.string().trim().min(1).max(850)).min(1).max(30),
});

export const draftSchema = z.object({ id: z.uuid(), recipe: recipeSchema });

export type Recipe = z.infer<typeof recipeSchema>;
export type RecipeDraft = z.infer<typeof draftSchema>;

export function parseGeneratedRecipe(text: string | undefined) {
  if (!text) return null;
  try {
    const result = recipeSchema.safeParse(JSON.parse(text));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
