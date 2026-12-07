"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/lib/form-state";
import { getSession } from "@/lib/supabase/server";

const profileSchema = z.object({
  first_name: z.string().trim().min(1).max(80),
  last_name: z.string().trim().max(80),
  username: z.string().trim().min(1).max(80),
  bio: z.string().trim().max(280),
});

export async function saveProfile(formData: FormData): Promise<NonNullable<FormState>> {
  const profile = profileSchema.safeParse({
    first_name: formData.get("firstName"),
    last_name: formData.get("lastName") ?? "",
    username: formData.get("username"),
    bio: formData.get("deskripsi") ?? "",
  });
  if (!profile.success) return { kind: "error", message: "Periksa nama, username, dan deskripsi." };

  const display_name = [profile.data.first_name, profile.data.last_name].filter(Boolean).join(" ");
  if (display_name.length > 80)
    return { kind: "error", message: "Nama lengkap maksimal 80 karakter." };

  const session = await getSession();
  if (!session)
    return { kind: "error", message: "Sesi berakhir. Masuk kembali untuk mengubah profil." };

  const { error } = await session.supabase
    .from("profiles")
    .upsert({ id: session.userId, display_name, ...profile.data });
  if (error?.code === "23505") return { kind: "error", message: "Username sudah digunakan." };
  if (error) return { kind: "error", message: "Profil belum tersimpan. Coba lagi." };

  revalidatePath("/profile");
  return { kind: "success", message: "Profil tersimpan." };
}
