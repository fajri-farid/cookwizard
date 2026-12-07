import { type NextRequest, NextResponse } from "next/server";
import { getAppOrigin } from "@/lib/env";
import { ensureGoogleProfile, googleProfileName } from "@/lib/google-profile";
import { afterLogin, completeProfilePath, loginDestinationCookie } from "@/lib/navigation";
import { getSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = afterLogin(request.cookies.get(loginDestinationCookie)?.value);
  const supabase = code ? await getSupabase() : null;
  const origin = getAppOrigin();

  let destination = new URL(next, origin);
  if (code && supabase) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || data.user?.app_metadata.provider !== "google") {
      if (!error) await supabase.auth.signOut({ scope: "local" });
      destination = new URL("/login", origin);
    } else {
      const profile = await ensureGoogleProfile(
        supabase,
        data.user.id,
        googleProfileName(data.user.user_metadata),
      );
      if (profile.error || !profile.data?.username) {
        destination = new URL(completeProfilePath(next), origin);
      }
    }
  } else {
    destination = new URL("/login", origin);
  }

  if (destination.pathname === "/login") {
    destination.searchParams.set("error", "oauth");
    destination.searchParams.set("next", next);
  }

  const response = NextResponse.redirect(destination, {
    headers: { "Cache-Control": "private, no-store" },
  });
  response.cookies.set(loginDestinationCookie, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: destination.protocol === "https:",
    path: "/auth/callback",
    maxAge: 0,
  });
  return response;
}
