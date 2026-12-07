"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { saveRecipe } from "@/app/actions/recipes";
import { completeProfilePath } from "@/lib/navigation";
import { draftSchema, type RecipeDraft } from "@/lib/recipe";
import generateRecipeStyle from "@/styles/compStyles/generateRecipe.module.css";

export const GenerateResep = () => {
  const router = useRouter();
  const [draft, setDraft] = useState<RecipeDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const resep = draft?.recipe;

  async function handleGenerateResep(formData: FormData) {
    const bahan = formData.get("bahan");
    setBusy(true);
    try {
      const response = await fetch("/api/v1/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bahan }),
      });
      if (response.status === 401) {
        router.replace("/login?next=%2Fgenerate-resep");
        return;
      }
      if (response.status === 403) {
        router.replace(completeProfilePath("/generate-resep"));
        return;
      }
      const result: { data?: unknown; error?: unknown } = await response.json();
      const parsed = draftSchema.safeParse(result.data);
      if (!response.ok || !parsed.success) {
        toast.error(typeof result.error === "string" ? result.error : "Resep belum bisa dibuat.");
        return;
      }
      setDraft(parsed.data);
    } catch {
      toast.error("Gagal membuat resep. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSave() {
    if (!draft) return;
    setBusy(true);
    try {
      const result = await saveRecipe(draft);
      if (result?.kind === "success") toast.success("Resep Berhasil Disimpan!");
      else toast.error(result?.message ?? "Resep belum tersimpan.");
    } catch {
      toast.error("Resep belum tersimpan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="mb-6 text-center font-poppins text-3xl font-semibold leading-tight text-cw-background sm:mb-10 sm:text-4xl lg:text-[3rem]">
        Generate Resep Apapun <br className="hidden sm:inline" />
        Disini!
      </h1>
      <form action={handleGenerateResep} className="space-y-6 sm:space-y-8">
        <div className="space-y-2">
          <label htmlFor="bahan-input" className="block font-poppins text-lg sm:text-xl lg:text-[1.5rem]">
            Masukkan bahan makananmu disini
          </label>
          <input
            id="bahan-input"
            name="bahan"
            placeholder="seperti: ayam, telur, tomat"
            className={generateRecipeStyle.inputStyle}
          />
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
              {resep.ingredients.map((item, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: Ingredients are displayed in their original order and may repeat.
                <li key={index} className="break-words font-poppins text-base leading-relaxed sm:text-[1.2rem] sm:leading-8">
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mt-6 font-poppins text-xl font-bold sm:text-[1.8rem]">Tahapan:</h3>
            <div className="mt-2 space-y-2">
              {resep.recipe.map((item, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: Recipe steps are displayed in their original order.
                <p key={index} className="break-words font-poppins text-base leading-relaxed sm:text-[1.2rem] sm:leading-10">
                  {item}
                </p>
              ))}
            </div>
          </div>
          <div className="my-10 flex flex-col items-center justify-center gap-4 sm:my-16 sm:flex-row sm:gap-8">
            <button
              type="button"
              onClick={() => setDraft(null)}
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
