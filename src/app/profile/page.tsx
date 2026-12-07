import { redirect } from "next/navigation";
import { MyRecipeComponent } from "@/components/myRecipe/getMyRecipeOnly";
import { GetUserData } from "@/components/profile/getUsersData";
import { Footer } from "@/components/sharedUI/Footer";
import { Newhead } from "@/components/sharedUI/Newhead";
import { ensureGoogleProfile, googleAvatarUrls } from "@/lib/google-profile";
import { readMyRecipes } from "@/lib/my-recipes";
import { afterLogin } from "@/lib/navigation";
import type { LegacyProfile } from "@/lib/profile";
import { getSession } from "@/lib/supabase/server";

export default async function page({ searchParams }: PageProps<"/profile">) {
  const session = await getSession();
  if (!session) redirect("/login?next=%2Fprofile");

  const [profileResult, userResult, { recipes, loadFailed }, params] = await Promise.all([
    ensureGoogleProfile(session.supabase, session.userId, session.displayName),
    session.supabase.auth.getUser(),
    readMyRecipes(session),
    searchParams,
  ]);
  const storedProfile = profileResult.data;
  const fullName = storedProfile?.display_name || session.displayName;
  const [firstName = "", ...otherNames] = fullName.split(/\s+/);
  const profile: LegacyProfile = {
    firstName: storedProfile?.first_name ?? firstName,
    lastName: storedProfile?.last_name ?? otherNames.join(" "),
    username: storedProfile?.username ?? "",
    deskripsi: storedProfile?.bio ?? "",
    createdAt: userResult.data.user?.created_at ?? null,
  };

  return (
    <div className="flex min-h-dvh flex-col justify-between">
      <Newhead />
      <main className="flex-1">
        {profileResult.error ? (
          <p role="alert" className="my-10 px-4 text-center font-poppins">
            Profil belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.
          </p>
        ) : (
          <GetUserData
            profile={profile}
            avatarUrls={googleAvatarUrls(userResult.data.user?.user_metadata)}
            continueTo={typeof params.next === "string" ? afterLogin(params.next) : undefined}
          />
        )}
        <MyRecipeComponent initialRecipes={recipes} loadFailed={loadFailed} />
      </main>
      <Footer />
    </div>
  );
}
