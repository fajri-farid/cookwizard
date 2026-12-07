import "server-only";

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) return null;
  return { url, key };
}

export function getAppOrigin() {
  const deployedUrl = process.env.VERCEL_URL;
  const url =
    process.env.APP_ORIGIN?.trim() ||
    (deployedUrl ? `https://${deployedUrl}` : "http://localhost:3000");
  return new URL(url).origin;
}
