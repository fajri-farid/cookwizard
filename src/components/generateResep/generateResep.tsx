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
    <main className="max-w-3xl m-auto py-10 space-y-4">
      <h1 className="font-semibold font-poppins text-[3rem] text-cw-background text-center mb-10">
        Generate Resep Apapun <br />
        Disini!
      </h1>
      <p className="font-poppins text-[1.5rem]">Masukkan bahan makananmu disini</p>
      <form action={handleGenerateResep} className="space-y-10 h-auto">
        <input
          name="bahan"
          placeholder="seperti: ayam, telur, tomat"
          className={generateRecipeStyle.inputStyle}
        />
        <div className="w-fit m-auto">
          <button type="submit" disabled={busy} className={generateRecipeStyle.buttonStyle}>
            Buat Resep
          </button>
        </div>
      </form>

      {resep && (
        <div>
          <h1 className="font-bold font-poppins text-[2.2rem] text-cw-background mb-4 mt-10">
            {resep.dishTitle}
          </h1>
          <p className="font-poppins text-[1.2rem] leading-8 text-justify">{resep.desc}</p>
          <div>
            <h3 className="font-poppins text-[1.8rem] font-bold mt-5">Bahan:</h3>
            {resep.ingredients.map((item, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: Ingredients are displayed in their original order and may repeat.
              <div key={index} className="font-poppins text-[1.2rem] leading-8">
                {item}
              </div>
            ))}
          </div>
          <div>
            <h3 className="font-poppins text-[1.8rem] font-bold mt-5">Tahapan:</h3>
            {resep.recipe.map((item, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: Recipe steps are displayed in their original order.
              <div key={index} className="font-poppins text-[1.2rem] leading-10 text-justify">
                {item}
              </div>
            ))}
          </div>
          <div className="w-fit m-auto space-x-10 my-20 flex">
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
        </div>
      )}
    </main>
  );
};
