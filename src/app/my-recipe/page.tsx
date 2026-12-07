import { redirect } from "next/navigation";
import { MyRecipeComponent } from "@/components/myRecipe/getMyRecipeOnly";
import { readMyRecipes } from "@/lib/my-recipes";
import { getSession } from "@/lib/supabase/server";

export default async function MyRecipePage() {
  if (!(await getSession())) redirect("/login?next=%2Fmy-recipe");
  const recipes = await readMyRecipes();
  return (
    <main className="space-x-2 p-5">
      <div>
        <h1 className="font-bold text-3xl text-center">My Recipe</h1>
      </div>
      <div>
        <MyRecipeComponent initialRecipes={recipes} />
      </div>
    </main>
  );
}
