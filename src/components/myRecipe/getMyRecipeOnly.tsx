"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { deleteRecipe } from "@/app/actions/recipes";
import type { LegacyRecipe } from "@/lib/my-recipes";
import recipeStyle from "@/styles/compStyles/profile.module.css";

export const MyRecipeComponent = ({
  initialRecipes,
  loadFailed,
}: {
  initialRecipes: LegacyRecipe[];
  loadFailed: boolean;
}) => {
  const [expandedId, setExpandedId] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);

  function toggleShowDetails(id: string) {
    setExpandedId((ids) => (ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]));
  }

  async function handleDelete(id: string) {
    if (deleting) return;
    setDeleting(true);
    try {
      const result = await deleteRecipe(id);
      if (result.kind === "success") toast.success("Resep Berhasil Dihapus!");
      else toast.error(result.message);
    } catch {
      toast.error("Resep belum bisa dihapus. Coba lagi.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="my-8 px-4 sm:my-10 sm:px-6">
      {loadFailed ? (
        <p role="alert" className="mb-5 text-center font-poppins">
          {initialRecipes.length > 0
            ? "Sebagian resep belum bisa dimuat."
            : "Resep belum bisa dimuat."}{" "}
          Muat ulang halaman untuk mencoba lagi.
        </p>
      ) : (
        initialRecipes.length === 0 && (
          <p className="text-center font-poppins">Kamu belum menyimpan resep.</p>
        )
      )}
      <ul className="space-y-8 sm:space-y-10">
        {initialRecipes.map((recipe) => (
          <li
            key={recipe.id}
            className="mx-auto w-full max-w-[872px] rounded-xl bg-cw-secondary p-5 sm:p-6"
          >
            <div>
              <h2 className="break-words font-poppins text-xl font-semibold sm:text-[1.5rem]">
                {recipe.dishTitle}
              </h2>
              <p className="mt-3 break-words font-poppins text-base leading-relaxed sm:text-[1.2rem]">
                {recipe.desc}
              </p>
              <p className="mt-5 font-poppins text-lg font-semibold sm:text-[1.3rem]">Bahan:</p>
              <div className="mt-2 space-y-1.5">
                {recipe.ingredients
                  .flatMap((ingredient) => ingredient.split(", "))
                  .map((ingredient, index) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: Ingredients may repeat and stay in their original order.
                    <p className="break-words font-poppins text-base sm:text-[1.2rem]" key={index}>
                      {ingredient}
                    </p>
                  ))}
              </div>
              {expandedId.includes(recipe.id) && (
                <div>
                  <p className="mt-8 mb-3 font-poppins text-lg font-semibold sm:text-[1.3rem]">
                    Tahapan:
                  </p>
                  <ol className="list-decimal space-y-2 pl-6">
                    {recipe.recipe.map((step, index) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: Steps stay in their original order.
                      <li className="break-words font-poppins text-base leading-relaxed sm:text-[1.2rem]" key={index}>
                        {step.replace(/^\s*\d+[.)]\s+/u, "")}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:gap-6">
                <button
                  type="button"
                  className={recipeStyle.buttonOnDetails}
                  onClick={() => toggleShowDetails(recipe.id)}
                >
                  {expandedId.includes(recipe.id) ? "Sembunyikan Detail" : "Tampilkan Semua"}
                </button>
                {expandedId.includes(recipe.id) && (
                  <button
                    type="button"
                    className={recipeStyle.buttonDelete}
                    disabled={deleting}
                    onClick={() => handleDelete(recipe.id)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};
