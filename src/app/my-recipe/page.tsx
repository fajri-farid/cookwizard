import { redirect } from "next/navigation";
import { MyRecipeComponent } from "@/components/myRecipe/getMyRecipeOnly";
import { Footer } from "@/components/sharedUI/Footer";
import { Newhead } from "@/components/sharedUI/Newhead";
import { readMyRecipes } from "@/lib/my-recipes";
import { getSession } from "@/lib/supabase/server";

export default async function MyRecipePage() {
  const session = await getSession();
  if (!session) redirect("/login?next=%2Fmy-recipe");
  const { recipes, loadFailed } = await readMyRecipes(session);
  return (
    <div className="flex min-h-dvh flex-col justify-between">
      <Newhead />
      <main className="flex-1 py-8">
        <h1 className="px-4 text-center font-poppins text-2xl font-bold text-cw-background sm:text-3xl">
          My Recipe
        </h1>
        <MyRecipeComponent initialRecipes={recipes} loadFailed={loadFailed} />
      </main>
      <Footer />
    </div>
  );
}
