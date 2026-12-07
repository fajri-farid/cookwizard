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
    <div className="my-10">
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
      <ul className="space-y-10">
        {initialRecipes.map((recipe) => (
          <li key={recipe.id} className=" bg-cw-secondary w-[872px] m-auto p-5 rounded-xl">
            <div>
              <h2 className="font-poppins font-semibold text-[1.5rem]">{recipe.dishTitle}</h2>
              <p className="font-popiins text-[1.2rem] mt-3">{recipe.desc}</p>
              <p className="mt-5 font-poppins text-[1.3rem] leading-4">Bahan:</p>
              {recipe.ingredients
                .join("\n")
                .split(", ")
                .map((ingredient, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: Ingredients may repeat and stay in their original order.
                  <p className="font-poppins text-[1.2rem] mt-2" key={index}>
                    {ingredient}
                  </p>
                ))}
              {expandedId.includes(recipe.id) && (
                <div>
                  <p className="mt-10 font-poppins text-[1.3rem] leading-4 mb-4">Tahapan:</p>
                  {recipe.recipe.map((step, index) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: Steps stay in their original order.
                    <p className="font-poppins text-[1.2rem] mb-2" key={index}>
                      {step}
                    </p>
                  ))}
                </div>
              )}
              <div className="w-fit flex space-x-10 mt-5 ml-5">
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
