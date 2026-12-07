import "server-only";

import type { getSupabase } from "@/lib/supabase/server";

const profileFields = "display_name,first_name,last_name,username,bio";
type Supabase = NonNullable<Awaited<ReturnType<typeof getSupabase>>>;

export async function ensureGoogleProfile(supabase: Supabase, userId: string, googleName: string) {
  const read = () => supabase.from("profiles").select(profileFields).eq("id", userId).maybeSingle();
  const existing = await read();
  if (existing.error || existing.data) return existing;

  const displayName = Array.from(googleName.trim()).slice(0, 80).join("") || "Pengguna Google";
  const [firstName, ...lastNames] = displayName.split(/\s+/);
  const username =
    googleName
      .normalize("NFKD")
      .replace(/\p{Mark}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 80)
      .replace(/^-+|-+$/g, "") || null;

  const insert = (candidate: string | null) =>
    supabase.from("profiles").upsert(
      {
        id: userId,
        display_name: displayName,
        first_name: firstName,
        last_name: lastNames.join(" "),
        username: candidate,
      },
      { onConflict: "id", ignoreDuplicates: true },
    );

  const result = await insert(username);
  if (result.error?.code === "23505" && username) {
    const retry = await insert(null);
    if (retry.error) return { data: null, error: retry.error };
  } else if (result.error) {
    return { data: null, error: result.error };
  }
  return read();
}

export function googleProfileName(metadata: { [key: string]: unknown } | undefined) {
  for (const value of [metadata?.full_name, metadata?.name]) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

export function googleAvatarUrls(metadata: { [key: string]: unknown } | undefined) {
  for (const value of [metadata?.avatar_url, metadata?.picture]) {
    if (typeof value !== "string") continue;
    try {
      const url = new URL(value);
      if (
        url.protocol === "https:" &&
        /^lh\d+\.googleusercontent\.com$/.test(url.hostname) &&
        !url.username &&
        !url.password &&
        !url.port
      ) {
        const original = url.href;
        const path = url.pathname.replace(/=[swh]\d+(?:-[a-z0-9]+)*$/i, "");
        if (path.slice(path.lastIndexOf("/") + 1).includes("=")) return [original];
        url.pathname = `${path}=s400-c`;
        return url.href === original ? [original] : [url.href, original];
      }
    } catch {
      // A missing or invalid provider image falls back to the CookWizard avatar.
    }
  }
  return [];
}
