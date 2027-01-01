import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Clock,
  ExternalLink,
  LoaderCircle,
  Search,
  Bookmark,
  BookmarkCheck,
  Users,
  X,
} from "lucide-react";
import { supabase } from "./supabase";
import { useAuth } from "./AuthContext";

function stripHtml(value = "") {
  return value.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
}

async function getFunctionError(error) {
  if (error?.name === "FunctionsFetchError" || error?.context?.status === 404) {
    return "EDGE_FUNCTION_NOT_FOUND";
  }

  if (error?.context && typeof error.context.json === "function") {
    try {
      const body = await error.context.json();
      if (body?.error) return body.error;
    } catch {
      // Keep the fallback message below.
    }
  }

  return error?.message || "Unable to complete the recipe request.";
}

export default function RecipeSearch() {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [savedIds, setSavedIds] = useState(new Set());
  const [savedBusyIds, setSavedBusyIds] = useState(new Set());

  useEffect(() => {
    if (!supabase || !user) {
      setSavedIds(new Set());
      return;
    }

    supabase
      .from("saved_recipes")
      .select("recipe_id")
      .eq("user_id", user.id)
      .then(({ data, error }) => {
        if (!error) {
          setSavedIds(new Set((data || []).map((row) => row.recipe_id)));
        }
      });
  }, [user]);

  const toggleSaved = async (recipeId) => {
    if (!user) {
      setError("Sign in to save recipes.");
      return;
    }

    setSavedBusyIds((current) => new Set(current).add(recipeId));

    if (savedIds.has(recipeId)) {
      const { error: removeError } = await supabase
        .from("saved_recipes")
        .delete()
        .eq("user_id", user.id)
        .eq("recipe_id", recipeId);

      if (!removeError) {
        setSavedIds((current) => {
          const next = new Set(current);
          next.delete(recipeId);
          return next;
        });
      } else {
        setError(removeError.message);
      }
    } else {
      const { error: insertError } = await supabase
        .from("saved_recipes")
        .insert({ user_id: user.id, recipe_id: recipeId });

      if (!insertError) {
        setSavedIds((current) => new Set(current).add(recipeId));
      } else {
        setError(insertError.message);
      }
    }

    setSavedBusyIds((current) => {
      const next = new Set(current);
      next.delete(recipeId);
      return next;
    });
  };

  const search = async (event) => {
    event.preventDefault();

    const trimmedQuery = query.trim();
    if (!trimmedQuery) return;
    if (!supabase) {
      setError("Supabase is not configured.");
      setSearched(true);
      return;
    }

    setLoading(true);
    setError("");
    setSearched(true);
    setRecipes([]);

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke("recipe-search", {
          body: { action: "search", query: trimmedQuery },
        });
      if (functionError) throw functionError;
      setRecipes(Array.isArray(data?.results) ? data.results : []);
    } catch (searchError) {
      const message = await getFunctionError(searchError);
      if (message === "EDGE_FUNCTION_NOT_FOUND") {
        setError(
          "Cannot connect to the Edge Function. Deploy `recipe-search` in Supabase, then set the server-side `SPOONACULAR_API_KEY` secret.",
        );
      } else if (message.includes("non-2xx")) {
        setError(
          "Recipe search is unavailable. Check that the Edge Function is deployed and its Spoonacular secret is set.",
        );
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const openRecipe = async (recipeId) => {
    if (!supabase) {
      setDetailError("Supabase is not configured.");
      return;
    }

    setDetailLoading(true);
    setDetailError("");
    setSelectedRecipe({ id: recipeId });

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke("recipe-search", {
          body: { action: "details", recipeId },
        });
      if (functionError) throw functionError;
      setSelectedRecipe(data);
    } catch (detailRequestError) {
      setDetailError(await getFunctionError(detailRequestError));
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="mt-7">
      <form onSubmit={search} className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search recipes</span>
          <Search
            aria-hidden="true"
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-recipe-text/40"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search chicken, pasta, soup..."
            className="h-12 w-full rounded-xl border border-recipe-text/10 bg-recipe-background/40 pl-12 pr-4 text-sm outline-none transition placeholder:text-recipe-text/35 focus:border-recipe-green/50 focus:ring-4 focus:ring-recipe-green/10"
          />
        </label>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="h-12 rounded-xl bg-recipe-green px-6 text-sm font-bold text-white shadow-sm transition hover:bg-recipe-green/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <LoaderCircle className="animate-spin" size={18} />
              Searching
            </span>
          ) : (
            "Search"
          )}
        </button>
      </form>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 shrink-0" size={18} />
          {error}
        </div>
      )}

      {!loading && !error && searched && recipes.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-recipe-text/15 py-12 text-center">
          <Search className="mx-auto text-recipe-green/50" size={28} />
          <p className="mt-3 font-bold">No recipes found</p>
          <p className="mt-1 text-sm text-recipe-text/55">
            Try a broader ingredient or dish name.
          </p>
        </div>
      )}

      {recipes.length > 0 && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe) => (
            <article
              key={recipe.id}
              className="overflow-hidden rounded-2xl border border-recipe-text/5 bg-recipe-background/30"
            >
              {recipe.image ? (
                <img
                  src={recipe.image}
                  alt=""
                  className="h-44 w-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="grid h-44 place-items-center bg-recipe-green/5">
                  <Search className="text-recipe-green/40" size={28} />
                </div>
              )}
              <div className="p-5">
                <h2 className="line-clamp-2 min-h-12 text-lg font-extrabold">
                  {recipe.title}
                </h2>
                <div className="mt-4 flex gap-4 text-xs font-semibold text-recipe-text/55">
                  {recipe.readyInMinutes != null && (
                    <span className="flex items-center gap-1.5">
                      <Clock size={14} />
                      {recipe.readyInMinutes} min
                    </span>
                  )}
                  {recipe.servings != null && (
                    <span className="flex items-center gap-1.5">
                      <Users size={14} />
                      {recipe.servings}
                    </span>
                  )}
                </div>
                <div className="mt-5 grid grid-cols-[1fr_auto] gap-2">
                  <button
                    type="button"
                    onClick={() => openRecipe(recipe.id)}
                    className="h-10 rounded-xl border border-recipe-green/20 text-sm font-bold text-recipe-green transition hover:bg-recipe-green hover:text-white"
                  >
                    View recipe
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSaved(recipe.id)}
                    disabled={savedBusyIds.has(recipe.id)}
                    className={`grid h-10 w-10 place-items-center rounded-xl border transition ${
                      savedIds.has(recipe.id)
                        ? "border-recipe-green bg-recipe-green text-white"
                        : "border-recipe-green/20 text-recipe-green hover:bg-recipe-green/10"
                    }`}
                    aria-label={
                      savedIds.has(recipe.id)
                        ? "Unsave recipe"
                        : "Save recipe"
                    }
                  >
                    {savedIds.has(recipe.id) ? (
                      <BookmarkCheck size={18} />
                    ) : (
                      <Bookmark size={18} />
                    )}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedRecipe && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-recipe-text/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Recipe details"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedRecipe(null);
          }}
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-2xl font-extrabold">
                {selectedRecipe.title || "Loading recipe"}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedRecipe(null)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-recipe-text/10"
                aria-label="Close recipe"
              >
                <X size={20} />
              </button>
            </div>

            {detailLoading && (
              <div className="py-12 text-center">
                <LoaderCircle
                  className="mx-auto animate-spin text-recipe-green"
                  size={28}
                />
                <p className="mt-3 text-sm text-recipe-text/55">Loading recipe...</p>
              </div>
            )}

            {detailError && (
              <div className="mt-5 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                <AlertCircle className="shrink-0" size={18} />
                {detailError}
              </div>
            )}

            {!detailLoading && selectedRecipe.summary && (
              <>
                <p className="mt-5 text-sm leading-7 text-recipe-text/65">
                  {stripHtml(selectedRecipe.summary).slice(0, 500)}
                </p>
                {selectedRecipe.extendedIngredients?.length > 0 && (
                  <div className="mt-6">
                    <h3 className="font-extrabold">Ingredients</h3>
                    <ul className="mt-3 grid gap-2 text-sm text-recipe-text/70 sm:grid-cols-2">
                      {selectedRecipe.extendedIngredients.map((ingredient) => (
                        <li
                          key={`${ingredient.id}-${ingredient.original}`}
                          className="rounded-xl bg-recipe-background px-3 py-2"
                        >
                          {ingredient.original || ingredient.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {(selectedRecipe.spoonacularSourceUrl ||
                  selectedRecipe.sourceUrl) && (
                  <a
                    href={
                      selectedRecipe.spoonacularSourceUrl ||
                      selectedRecipe.sourceUrl
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-recipe-green px-4 text-sm font-bold text-white"
                  >
                    View on Spoonacular
                    <ExternalLink size={16} />
                  </a>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
