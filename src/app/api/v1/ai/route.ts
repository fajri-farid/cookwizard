import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { getSupabaseEnv } from "@/lib/env";
import { ensureGoogleProfile } from "@/lib/google-profile";
import { ingredientInput, parseGeneratedRecipe } from "@/lib/recipe";
import { recipeSystemPrompt, recipeUserPrompt } from "@/lib/recipe-prompt";
import { getSession } from "@/lib/supabase/server";

export const maxDuration = 35;

function fail(message: string, status: number, retryAfter?: number) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (retryAfter) headers.set("Retry-After", String(retryAfter));
  return NextResponse.json({ error: message }, { status, headers });
}

export async function POST(request: Request) {
  if (!getSupabaseEnv()) return fail("Layanan resep belum siap.", 503);

  const session = await getSession();
  if (!session) return fail("Masuk dengan Google untuk membuat resep.", 401);

  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return fail("Masukkan bahan dalam format yang didukung.", 415);
  }

  // Bound the body before parsing, regardless of the Content-Length header.
  const reader = request.body?.getReader();
  if (!reader) return fail("Masukkan bahan makananmu terlebih dahulu.", 400);
  const decoder = new TextDecoder();
  let body = "";
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) {
        await reader.cancel();
        return fail("Daftar bahan terlalu panjang.", 413);
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } catch {
    return fail("Daftar bahan tidak bisa dibaca.", 400);
  } finally {
    reader.releaseLock();
  }

  let input: unknown;
  try {
    input = JSON.parse(body);
  } catch {
    return fail("Daftar bahan tidak bisa dibaca.", 400);
  }

  const parsed = ingredientInput.safeParse(input);
  if (!parsed.success) return fail("Masukkan bahan makanan dengan 2–1.000 karakter.", 400);

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return fail("Layanan resep belum siap.", 503);

  const profile = await ensureGoogleProfile(session.supabase, session.userId, session.displayName);
  if (profile.error) return fail("Profil belum bisa dimuat. Coba lagi.", 503);
  if (!profile.data?.username) return fail("Isi username sebelum membuat resep.", 403);

  const { data: retryAfter, error } = await session.supabase.rpc("consume_recipe_generation");
  if (error || typeof retryAfter !== "number") {
    console.error("Recipe quota check failed", error?.code);
    return fail("Pembuatan resep sedang tidak tersedia. Coba lagi nanti.", 503);
  }
  if (retryAfter > 0) {
    return fail("Batas pembuatan resep tercapai. Coba lagi pada jam berikutnya.", 429, retryAfter);
  }

  try {
    const gemini = new GoogleGenAI({
      apiKey,
      httpOptions: { timeout: 25_000, retryOptions: { attempts: 1 } },
    });
    const response = await gemini.models.generateContent({
      model: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
      contents: recipeUserPrompt(parsed.data.bahan),
      config: {
        systemInstruction: recipeSystemPrompt,
        responseMimeType: "application/json",
        maxOutputTokens: 4096,
      },
    });

    const recipe = parseGeneratedRecipe(response.text);
    if (!recipe) return fail("Resep belum bisa dibuat. Coba perjelas atau tambahkan bahanmu.", 422);

    return NextResponse.json(
      { data: { id: crypto.randomUUID(), recipe } },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Gemini generation failed", error instanceof Error ? error.name : "UnknownError");
    return fail("Gemini sedang tidak merespons. Coba lagi sebentar.", 502);
  }
}
