const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const spoonacularApiKey = Deno.env.get("SPOONACULAR_API_KEY");
    if (!spoonacularApiKey) {
      return new Response(
        JSON.stringify({ error: "Spoonacular is not configured." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const body = await request.json();

    if (body.action === "search") {
      const query = typeof body.query === "string" ? body.query.trim() : "";
      if (!query || query.length > 120) {
        return new Response(
          JSON.stringify({ error: "A valid search query is required." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      const url = new URL("https://api.spoonacular.com/recipes/complexSearch");
      url.searchParams.set("query", query);
      url.searchParams.set("number", "12");
      url.searchParams.set("addRecipeInformation", "true");
      url.searchParams.set("fillIngredients", "true");
      url.searchParams.set("apiKey", spoonacularApiKey);

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Spoonacular request failed (${response.status})`);
      }

      return new Response(JSON.stringify(await response.json()), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (body.action === "details") {
      const recipeId = Number(body.recipeId);
      if (!Number.isInteger(recipeId) || recipeId <= 0) {
        return new Response(
          JSON.stringify({ error: "A valid recipe ID is required." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      const url = new URL(
        `https://api.spoonacular.com/recipes/${recipeId}/information`,
      );
      url.searchParams.set("includeNutrition", "true");
      url.searchParams.set("apiKey", spoonacularApiKey);

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Spoonacular request failed (${response.status})`);
      }

      const detail = await response.json();
      return new Response(
        JSON.stringify({
          id: detail.id,
          title: detail.title,
          image: detail.image,
          servings: detail.servings,
          readyInMinutes: detail.readyInMinutes,
          sourceUrl: detail.sourceUrl,
          spoonacularSourceUrl: detail.spoonacularSourceUrl,
          summary: detail.summary,
          instructions: detail.instructions,
          analyzedInstructions: detail.analyzedInstructions,
          extendedIngredients: detail.extendedIngredients?.map(
            (ingredient: { id: number; name: string; original: string }) => ({
              id: ingredient.id,
              name: ingredient.name,
              original: ingredient.original,
            }),
          ),
          nutrition: detail.nutrition
            ? {
                calories: detail.nutrition.nutrients?.find(
                  (nutrient: { name: string }) =>
                    nutrient.name === "Calories",
                )?.amount,
              }
            : null,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(JSON.stringify({ error: "Unknown action." }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Request failed.",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
