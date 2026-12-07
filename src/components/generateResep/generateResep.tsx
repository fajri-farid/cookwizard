"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import toast from "react-hot-toast";
import { saveRecipe } from "@/app/actions/recipes";
import { completeProfilePath } from "@/lib/navigation";
import { type GenerationResult, generationResultSchema } from "@/lib/recipe";
import generateRecipeStyle from "@/styles/compStyles/generateRecipe.module.css";

function LoadingIcon() {
  return (
    <span aria-hidden="true" className="size-4 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" />
  );
}

export const GenerateResep = () => {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [submittedBahan, generateRecipe, generating] = useActionState(handleGenerateResep, "");
  const [outcome, setOutcome] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedDraftId, setSavedDraftId] = useState<string | null>(null);
  const busy = generating || saving;
  const draft = !generating && outcome?.status === "recipe" ? outcome.data : null;
  const resep = draft?.recipe;
  const feedback = error
    ? { title: "Resep belum bisa dibuat", message: error }
    : outcome?.status === "clarification"
      ? { title: "Lengkapi daftar bahan", message: outcome.question }
      : outcome?.status === "blocked"
        ? { title: "Resep ini tidak bisa dibuat", message: outcome.message }
        : null;

  async function handleGenerateResep(_previousInput: string, formData: FormData) {
    const bahan = String(formData.get("bahan") ?? "");
    setOutcome(null);
    setError(null);
    setSaveError(null);
    setSavedDraftId(null);
    try {
      const response = await fetch("/api/v1/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bahan }),
        signal: AbortSignal.timeout(40_000),
      });
      if (response.status === 401) {
        toast.error("Sesi berakhir. Masuk kembali untuk membuat resep.");
        router.replace("/login?next=%2Fgenerate-resep");
        return bahan;
      }
      if (response.status === 403) {
        toast("Isi username untuk melanjutkan membuat resep.");
        router.replace(completeProfilePath("/generate-resep"));
        return bahan;
      }
      const result: { error?: unknown } | null = await response.json().catch(() => null);
      if (!response.ok) {
        const retryAfter = Number(response.headers.get("Retry-After"));
        if (response.status === 429 && retryAfter > 0) {
          setError(
            `Batas pembuatan resep tercapai. Coba lagi dalam ${Math.ceil(retryAfter / 60)} menit.`,
          );
        } else {
          setError(typeof result?.error === "string" ? result.error : "Layanan resep sedang bermasalah. Coba lagi sebentar lagi.");
        }
        return bahan;
      }
      const parsed = generationResultSchema.safeParse(result);
      if (parsed.success) setOutcome(parsed.data);
      else setError("Hasil resep tidak bisa ditampilkan. Tekan Buat Resep untuk mencoba lagi.");
    } catch (cause) {
      setError(cause instanceof DOMException && cause.name === "TimeoutError"
        ? "Pembuatan resep terlalu lama. Tekan Buat Resep untuk mencoba lagi."
        : "Koneksi ke layanan resep terputus. Periksa koneksi internet, lalu coba lagi.");
    }
    return bahan;
  }

  async function handleSave() {
    if (!draft || saving) return;
    setSaveError(null);
    setSaving(true);
    try {
      const result = await saveRecipe(draft);
      if (result?.kind === "success") {
        setSavedDraftId(draft.id);
        toast.success("Resep Berhasil Disimpan!");
      } else setSaveError(result?.message ?? "Resep belum tersimpan. Tekan Simpan Resep untuk mencoba lagi.");
    } catch {
      setSaveError("Resep belum tersimpan. Tekan Simpan Resep untuk mencoba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="mb-6 text-center font-poppins text-3xl font-semibold leading-tight text-cw-background sm:mb-10 sm:text-4xl lg:text-[3rem]">
        Buat Resep dari Bahanmu
      </h1>
      <form action={generateRecipe} className="space-y-6 sm:space-y-8">
        <div className="space-y-2">
          <label
            htmlFor="bahan-input"
            className="block font-poppins text-lg sm:text-xl lg:text-[1.5rem]"
          >
            Apa saja bahan yang kamu punya?
          </label>
          <input
            id="bahan-input"
            ref={inputRef}
            name="bahan"
            placeholder="seperti: ayam, telur, tomat"
            defaultValue={submittedBahan}
            aria-describedby="bahan-hint"
            required
            minLength={2}
            maxLength={1000}
            readOnly={busy}
            className={generateRecipeStyle.inputStyle}
          />
          <p id="bahan-hint" className="text-sm">
            Contoh: 2 telur, 1 tomat, tanpa minyak. Kalau ada, tulis jumlah atau pantanganmu.
          </p>
        </div>
        <div className="flex justify-center">
          <button
            type="submit"
            disabled={busy}
            aria-busy={generating}
            className={generateRecipeStyle.buttonStyle}
          >
            {generating && <LoadingIcon />}
            {generating ? "Sedang membuat resep…" : "Buat Resep"}
          </button>
        </div>
      </form>

      <div aria-live="polite" aria-atomic="true">
        {generating ? (
          <p className="text-center text-sm">Kami sedang membuat resep dari bahanmu. Ini bisa memakan waktu beberapa detik.</p>
        ) : feedback && (
          <div className="rounded-lg border border-cw-tertiary p-4">
            <p className="font-semibold">{feedback.title}</p>
            <p className="mt-1 break-words text-sm">{feedback.message}</p>
            {outcome?.status === "clarification" && (
              <p className="mt-1 text-sm">Tambahkan jawabanmu ke daftar bahan, lalu tekan Buat Resep lagi.</p>
            )}
            <button type="button" className="mt-2 text-sm font-semibold underline" onClick={() => inputRef.current?.focus()}>
              Edit daftar bahan
            </button>
          </div>
        )}
      </div>

      {resep && (
        <article className="pt-4">
          <h2 className="mb-4 mt-8 break-words font-poppins text-2xl font-bold text-cw-background sm:text-[2.2rem]">
            {resep.dishTitle}
          </h2>
          <p className="break-words font-poppins text-base leading-relaxed sm:text-[1.2rem] sm:leading-8">
            {resep.desc}
          </p>
          <div>
            <h3 className="mt-6 font-poppins text-xl font-bold sm:text-[1.8rem]">Bahan:</h3>
            <ul className="mt-2 space-y-1.5">
              {resep.ingredients.map((item) => (
                <li
                  key={item}
                  className="break-words font-poppins text-base leading-relaxed sm:text-[1.2rem] sm:leading-8"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mt-6 font-poppins text-xl font-bold sm:text-[1.8rem]">Tahapan:</h3>
            <ol className="mt-2 list-decimal space-y-2 pl-6">
              {resep.recipe.map((item, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: A generated draft has a fixed sequence, including repeated steps.
                <li key={index} className="break-words font-poppins text-base leading-relaxed sm:text-[1.2rem] sm:leading-10">
                  {item}
                </li>
              ))}
            </ol>
          </div>
          <div className="my-10 flex flex-col items-center justify-center gap-4 sm:my-16 sm:flex-row sm:gap-8">
            <button
              type="button"
              onClick={() => {
                setOutcome(null);
                inputRef.current?.focus();
              }}
              disabled={busy}
              className={generateRecipeStyle.buttonDetails}
            >
              Buat Lagi
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={busy}
              aria-busy={saving}
              className={generateRecipeStyle.buttonDetails}
            >
              {saving ? "Sedang menyimpan…" : "Simpan Resep"}
            </button>
          </div>
          <div aria-live="polite" aria-atomic="true">
            {saveError && <p className="break-words text-sm">{saveError}</p>}
            {savedDraftId === draft?.id && (
              <Link href="/my-recipe" className="text-sm font-semibold underline">Lihat di Resep Saya</Link>
            )}
          </div>
        </article>
      )}
    </main>
  );
};
