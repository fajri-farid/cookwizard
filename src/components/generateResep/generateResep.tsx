"use client";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import toast from "react-hot-toast";
import { saveRecipe } from "@/app/actions/recipes";
import { completeProfilePath } from "@/lib/navigation";
import { type GenerationResult, generationResultSchema } from "@/lib/recipe";
import generateRecipeStyle from "@/styles/compStyles/generateRecipe.module.css";

export const GenerateResep = () => {
  const router = useRouter();
  const [submittedBahan, generateRecipe, generating] = useActionState(handleGenerateResep, "");
  const [outcome, setOutcome] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = generating || saving;
  const draft = !generating && outcome?.status === "recipe" ? outcome.data : null;
  const resep = draft?.recipe;

  async function handleGenerateResep(_previousInput: string, formData: FormData) {
    const bahan = String(formData.get("bahan") ?? "");
    setOutcome(null);
    setError(null);
    try {
      const response = await fetch("/api/v1/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bahan }),
      });
      if (response.status === 401) {
        router.replace("/login?next=%2Fgenerate-resep");
        return bahan;
      }
      if (response.status === 403) {
        router.replace(completeProfilePath("/generate-resep"));
        return bahan;
      }
      const result: { error?: unknown } | null = await response.json();
      if (!response.ok) {
        const retryAfter = Number(response.headers.get("Retry-After"));
        if (response.status === 429 && retryAfter > 0) {
          setError(
            `Batas pembuatan resep tercapai. Coba lagi dalam ${Math.ceil(retryAfter / 60)} menit.`,
          );
        } else {
          setError(typeof result?.error === "string" ? result.error : "Resep belum bisa dibuat.");
        }
        return bahan;
      }
      const parsed = generationResultSchema.safeParse(result);
      if (parsed.success) setOutcome(parsed.data);
      else setError("Hasil resep tidak bisa ditampilkan. Coba lagi.");
    } catch {
      setError("Gagal membuat resep. Coba lagi.");
    }
    return bahan;
  }

  async function handleSave() {
    if (!draft) return;
    setSaving(true);
    try {
      const result = await saveRecipe(draft);
      if (result?.kind === "success") toast.success("Resep Berhasil Disimpan!");
      else toast.error(result?.message ?? "Resep belum tersimpan.");
    } catch {
      toast.error("Resep belum tersimpan. Coba lagi.");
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
            Masukkan bahan makananmu disini
          </label>
          <input
            id="bahan-input"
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
            Contoh: 2 telur, 1 tomat, tanpa minyak.
          </p>
        </div>
        <div className="flex justify-center">
          <button
            type="submit"
            disabled={busy}
            aria-busy={busy}
            className={generateRecipeStyle.buttonStyle}
          >
            Buat Resep
          </button>
        </div>
      </form>

      <div aria-live="polite" aria-atomic="true">
        {error ||
          (outcome?.status === "clarification" && outcome.question) ||
          (outcome?.status === "blocked" && outcome.message)}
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
              onClick={() => setOutcome(null)}
              disabled={busy}
              className={generateRecipeStyle.buttonDetails}
            >
              Buat Lagi
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={busy}
              className={generateRecipeStyle.buttonDetails}
            >
              Simpan Resep
            </button>
          </div>
        </article>
      )}
    </main>
  );
};
