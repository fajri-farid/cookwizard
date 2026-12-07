import { MyRecipeComponent } from "@/components/myRecipe/getMyRecipeOnly";
import { GetUserData } from "@/components/profile/getUsersData";
import { Footer } from "@/components/sharedUI/Footer";
import { Newhead } from "@/components/sharedUI/Newhead";
import { redirect } from "next/navigation";
import { readMyRecipes } from "@/lib/my-recipes";
import type { LegacyProfile } from "@/lib/profile";
import { getSession } from "@/lib/supabase/server";

export default async function page() {
  const session = await getSession();
  if (!session) redirect("/login?next=%2Fprofile");

  const [profileResult, userResult, recipes] = await Promise.all([
    session.supabase
      .from("profiles")
      .select("display_name,first_name,last_name,username,bio")
      .eq("id", session.userId)
      .maybeSingle(),
    session.supabase.auth.getUser(),
    readMyRecipes(),
  ]);
  const storedProfile = profileResult.data;
  const fullName = storedProfile?.display_name || session.displayName;
  const [firstName = "", ...otherNames] = fullName.split(/\s+/);
  const profile: LegacyProfile = {
    firstName: storedProfile?.first_name ?? firstName,
    lastName: storedProfile?.last_name ?? otherNames.join(" "),
    username: storedProfile?.username ?? firstName,
    deskripsi: storedProfile?.bio ?? "",
    createdAt: userResult.data.user?.created_at ?? null,
  };

  return (
    <main>
      <div className="flex flex-col h-screen">
        <div className="flex justify-center items-center min-h-screen scbreakpoint:hidden">
          <div>sorry, mobile version is under development👷</div>
        </div>
        <div className="flex flex-col flex-1 justify-between">
          <Newhead />
          <div>
            <GetUserData profile={profile} />
          </div>
          <div>
            <MyRecipeComponent initialRecipes={recipes} />
          </div>
          <Footer />
        </div>
      </div>
    </main>
  );
}
