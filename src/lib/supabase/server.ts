import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "@/lib/database.types";
import { getSupabaseEnv } from "@/lib/env";

export const getSupabase = cache(async () => {
  const env = getSupabaseEnv();
  if (!env) return null;

  const cookieStore = await cookies();
  return createServerClient<Database>(env.url, env.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // The proxy handles refresh when rendering Server Components.
        }
      },
    },
  });
});

export const getSession = cache(async () => {
  const supabase = await getSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub || claims.app_metadata?.provider !== "google") return null;

  const fullName = claims.user_metadata?.full_name;
  return {
    supabase,
    userId: claims.sub,
    displayName: typeof fullName === "string" ? fullName.trim().slice(0, 80) : "",
  };
});
