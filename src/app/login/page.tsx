import { redirect } from "next/navigation";
import { GoogleAuth } from "@/components/auth/google-auth";
import { afterLogin } from "@/lib/navigation";
import { getSession } from "@/lib/supabase/server";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  const next = afterLogin(params.next ?? "/");
  if (session) redirect(next);
  return <GoogleAuth next={next} error={params.error} />;
}
