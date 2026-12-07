import { BlockedReason, FinishReason, GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { getSupabaseEnv } from "@/lib/env";
import { ensureGoogleProfile } from "@/lib/google-profile";
import { type GenerationResult, ingredientInput } from "@/lib/recipe";
import { hasUnsafeFood } from "@/lib/recipe-context";
import { blockedRecipe, modelResultJsonSchema, validateModelResult } from "@/lib/recipe-generation";
import { recipeSystemPrompt, recipeUserPrompt } from "@/lib/recipe-prompt";
import { getSession } from "@/lib/supabase/server";

export const maxDuration = 35;

function outcome(result: GenerationResult) {
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}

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

  const { bahan } = parsed.data;
  if (hasUnsafeFood(bahan)) return outcome(blockedRecipe("unsafe_ingredient"));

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
      contents: recipeUserPrompt(bahan),
      config: {
        systemInstruction: recipeSystemPrompt,
        responseMimeType: "application/json",
        responseJsonSchema: modelResultJsonSchema,
        maxOutputTokens: 4096,
      },
    });

    const blockReason = response.promptFeedback?.blockReason;
    const finishReason = response.candidates?.[0]?.finishReason;
    if (
      (blockReason && blockReason !== BlockedReason.BLOCKED_REASON_UNSPECIFIED) ||
      finishReason === FinishReason.SAFETY
    ) {
      return fail("Permintaan ini belum bisa diproses. Tulis bahan makanan yang kamu miliki.", 422);
    }
    if (finishReason !== FinishReason.STOP) {
      return fail("Pembuatan resep belum selesai. Coba lagi.", 502);
    }

    const result = validateModelResult(response.text, bahan);
    if (result.status === "invalid") {
      console.warn("Recipe validation rejected Gemini response", { reason: result.reason });
      const invalidFormat = [
        "empty_response",
        "invalid_json",
        "invalid_response_schema",
        "invalid_step_reference",
        "invalid_formatted_recipe",
      ].includes(result.reason);
      return fail(
        invalidFormat
          ? "Hasil dari asisten resep belum bisa ditampilkan. Tekan Buat Resep untuk mencoba lagi."
          : "Hasil resep belum cocok dengan bahan atau batasanmu. Coba buat lagi atau perjelas daftar bahan.",
        502,
      );
    }
    return outcome(result);
  } catch (error) {
    console.error("Gemini generation failed", error instanceof Error ? error.name : "UnknownError");
    return fail("Gemini sedang tidak merespons. Coba lagi sebentar.", 502);
  }
}
