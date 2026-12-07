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

export const clarificationSchema = z.object({
  status: z.literal("clarification"),
  question: z.string().trim().min(1).max(240).endsWith("?"),
});

export const generationResultSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("recipe"), data: draftSchema }),
  clarificationSchema,
  z.object({ status: z.literal("blocked"), message: z.string().trim().min(1).max(240) }),
]);

export type GenerationResult = z.infer<typeof generationResultSchema>;
