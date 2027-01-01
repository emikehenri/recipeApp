import React, { useEffect, useState } from "react";
import { AlertCircle, Bookmark, ExternalLink, LoaderCircle } from "lucide-react";
import { supabase } from "./supabase";
import { useAuth } from "./AuthContext";

export default function SavedRecipes() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      setRecipes([]);
      setLoading(false);
      return;
    }

    const loadSaved = async () => {
      setLoading(true);
      setError("");

      const { data: rows, error: loadError } = await supabase
        .from("saved_recipes")
        .select("recipe_id")
        .eq("user_id", user.id)
        .order("saved_at", { ascending: false });

      if (loadError) {
        setError(loadError.message);
        setLoading(false);
        return;
      }

      const details = await Promise.all(
        (rows || []).map(async (row) => {
          const { data, error: functionError } =
            await supabase.functions.invoke("recipe-search", {
              body: { action: "details", recipeId: row.recipe_id },
            });
          return functionError ? null : data;
        }),
      );

      setRecipes(details.filter(Boolean));
      setLoading(false);
    };

    loadSaved();
  }, [user]);

  const unsave = async (recipeId) => {
    const { error: removeError } = await supabase
      .from("saved_recipes")
      .delete()
      .eq("user_id", user.id)
      .eq("recipe_id", recipeId);

    if (removeError) {
      setError(removeError.message);
      return;
    }

    setRecipes((current) => current.filter((recipe) => recipe.id !== recipeId));
  };

  if (!user) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-recipe-text/15 py-12 text-center">
        <Bookmark className="mx-auto text-recipe-green/50" size={28} />
        <p className="mt-3 font-bold">Sign in to see saved recipes</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mt-8 py-12 text-center">
        <LoaderCircle className="mx-auto animate-spin text-recipe-green" size={28} />
        <p className="mt-3 text-sm text-recipe-text/55">Loading saved recipes...</p>
      </div>
    );
  }

  return (
    <div className="mt-7">
      {error && (
        <div className="mb-5 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="shrink-0" size={18} />
          {error}
        </div>
      )}

      {recipes.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-recipe-text/15 py-12 text-center">
          <Bookmark className="mx-auto text-recipe-green/50" size={28} />
          <p className="mt-3 font-bold">No saved recipes yet</p>
          <p className="mt-1 text-sm text-recipe-text/55">
            Save a recipe from Discover.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe) => (
            <article
              key={recipe.id}
              className="overflow-hidden rounded-2xl border border-recipe-text/5 bg-recipe-background/30"
            >
              {recipe.image && (
                <img
                  src={recipe.image}
                  alt=""
                  className="h-44 w-full object-cover"
                  loading="lazy"
                />
              )}
              <div className="p-5">
                <h2 className="line-clamp-2 min-h-12 text-lg font-extrabold">
                  {recipe.title}
                </h2>
                <div className="mt-5 grid grid-cols-[1fr_auto] gap-2">
                  {recipe.spoonacularSourceUrl || recipe.sourceUrl ? (
                    <a
                      href={recipe.spoonacularSourceUrl || recipe.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-10 items-center justify-center gap-2 rounded-xl border border-recipe-green/20 text-sm font-bold text-recipe-green"
                    >
                      View
                      <ExternalLink size={15} />
                    </a>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => unsave(recipe.id)}
                    className="h-10 rounded-xl bg-recipe-green px-3 text-sm font-bold text-white"
                  >
                    Unsave
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
