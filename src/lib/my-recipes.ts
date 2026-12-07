import "server-only";

import type { getSession } from "@/lib/supabase/server";

export type LegacyRecipe = {
  id: string;
  dishTitle: string;
  desc: string;
  ingredients: string[];
  recipe: string[];
};

export async function readMyRecipes(
  session: NonNullable<Awaited<ReturnType<typeof getSession>>>,
): Promise<{ recipes: LegacyRecipe[]; loadFailed: boolean }> {
  const batchSize = 1000;
  const recipes: LegacyRecipe[] = [];
  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await session.supabase
      .from("recipes")
      .select("id,title,description,ingredients,steps")
      .eq("author_id", session.userId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + batchSize - 1);
    if (error) return { recipes, loadFailed: true };

    recipes.push(
      ...data.map((row) => ({
        id: row.id,
        dishTitle: row.title,
        desc: row.description,
        ingredients: row.ingredients,
        recipe: row.steps,
      })),
    );
    if (data.length < batchSize) return { recipes, loadFailed: false };
  }
}
