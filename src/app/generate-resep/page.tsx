import { redirect } from "next/navigation";
import { GenerateResep } from "@/components/generateResep/generateResep";
import { Footer } from "@/components/sharedUI/Footer";
import { Newhead } from "@/components/sharedUI/Newhead";
import { ensureGoogleProfile } from "@/lib/google-profile";
import { completeProfilePath } from "@/lib/navigation";
import { getSession } from "@/lib/supabase/server";

export default async function page() {
  const session = await getSession();
  if (!session) redirect("/login?next=%2Fgenerate-resep");
  const profile = await ensureGoogleProfile(session.supabase, session.userId, session.displayName);
  if (profile.error || !profile.data?.username) redirect(completeProfilePath("/generate-resep"));

  return (
    <div className="flex min-h-dvh flex-col justify-between">
      <Newhead />
      <GenerateResep />
      <Footer />
    </div>
  );
}
