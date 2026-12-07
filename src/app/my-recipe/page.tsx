import { redirect } from "next/navigation";
import { MyRecipeComponent } from "@/components/myRecipe/getMyRecipeOnly";
import { readMyRecipes } from "@/lib/my-recipes";
import { getSession } from "@/lib/supabase/server";

export default async function MyRecipePage() {
  const session = await getSession();
  if (!session) redirect("/login?next=%2Fmy-recipe");
  const { recipes, loadFailed } = await readMyRecipes(session);
  return (
    <main className="space-x-2 p-5">
      <div>
        <h1 className="font-bold text-3xl text-center">My Recipe</h1>
      </div>
      <div>
        <MyRecipeComponent initialRecipes={recipes} loadFailed={loadFailed} />
      </div>
    </main>
  );
}
