"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAppOrigin } from "@/lib/env";
import { afterLogin, loginDestinationCookie } from "@/lib/navigation";
import { getSupabase } from "@/lib/supabase/server";

export async function signInWithGoogle(formData: FormData) {
  const next = afterLogin(formData.get("next"));
  const supabase = await getSupabase();
  if (!supabase) redirect(`/login?error=configuration&next=${encodeURIComponent(next)}`);

  const callback = new URL("/auth/callback", getAppOrigin());
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callback.toString() },
  });

  if (error || !data.url) redirect(`/login?error=oauth&next=${encodeURIComponent(next)}`);

  const cookieStore = await cookies();
  cookieStore.set(loginDestinationCookie, next, {
    httpOnly: true,
    sameSite: "lax",
    secure: callback.protocol === "https:",
    path: "/auth/callback",
    maxAge: 600,
  });
  redirect(data.url);
}

export async function signOut() {
  const supabase = await getSupabase();
  const result = await supabase?.auth.signOut({ scope: "local" });
  if (result?.error) redirect("/profile?logout=failed");
  redirect("/");
}
