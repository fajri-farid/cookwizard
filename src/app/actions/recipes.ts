"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/lib/form-state";
import { ensureGoogleProfile } from "@/lib/google-profile";
import { draftSchema } from "@/lib/recipe";
import { getSession } from "@/lib/supabase/server";

export async function saveRecipe(draft: unknown): Promise<FormState> {
  const parsed = draftSchema.safeParse(draft);
  if (!parsed.success)
    return { kind: "error", message: "Resep ini tidak bisa disimpan. Coba buat ulang." };

  const session = await getSession();
  if (!session)
    return { kind: "error", message: "Sesi berakhir. Masuk kembali untuk menyimpan resep." };

  const { id, recipe } = parsed.data;
  const { supabase, userId } = session;
  const profile = await ensureGoogleProfile(supabase, userId, session.displayName);
  if (profile.error) return { kind: "error", message: "Profil belum bisa dimuat. Coba lagi." };
  if (!profile.data?.username)
    return { kind: "error", message: "Isi username sebelum menyimpan resep." };

  const { error } = await supabase.from("recipes").insert({
    id,
    title: recipe.dishTitle,
    description: recipe.desc,
    ingredients: recipe.ingredients,
    steps: recipe.recipe,
  });

  if (error?.code === "23505") {
    const { data } = await supabase
      .from("recipes")
      .select("id")
      .eq("id", id)
      .eq("author_id", userId)
      .maybeSingle();
    if (!data) return { kind: "error", message: "Resep belum tersimpan. Coba lagi." };
  } else if (error) {
    return { kind: "error", message: "Resep belum tersimpan. Coba lagi." };
  }

  revalidatePath("/my-recipe");
  revalidatePath("/profile");
  return { kind: "success", message: "Resep tersimpan." };
}

export async function deleteRecipe(id: string): Promise<NonNullable<FormState>> {
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return { kind: "error", message: "Resep ini tidak bisa dihapus." };

  const session = await getSession();
  if (!session)
    return { kind: "error", message: "Sesi berakhir. Masuk kembali untuk menghapus resep." };

  const { data, error } = await session.supabase
    .from("recipes")
    .delete()
    .eq("id", parsed.data)
    .eq("author_id", session.userId)
    .select("id")
    .maybeSingle();
  if (error || !data) return { kind: "error", message: "Resep ini tidak bisa dihapus." };

  revalidatePath("/my-recipe");
  revalidatePath("/profile");
  return { kind: "success", message: "Resep dihapus." };
}
