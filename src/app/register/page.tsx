import { redirect } from "next/navigation";
import { GoogleAuth } from "@/components/auth/google-auth";
import { getSession } from "@/lib/supabase/server";

export default async function RegisterPage() {
  if (await getSession()) redirect("/");
  return <GoogleAuth register next="/" />;
}
