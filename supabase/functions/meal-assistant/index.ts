const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const blockedPatterns = [
  /minor|child|teen|pregnan|eating disorder|anorex|bulimi|binge/i,
  /medical condition|diabetes|kidney|heart disease|allerg/i,
  /starve|meal skipping|skip meals|extreme diet|calorie target/i,
];

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Authentication is required." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!supabaseUrl || !supabaseAnonKey) {
      return new Response(
        JSON.stringify({ error: "Supabase authentication is not configured." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: authHeader,
        apikey: supabaseAnonKey,
      },
    });

    if (!userResponse.ok) {
      return new Response(JSON.stringify({ error: "Authentication is required." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "The Gemini API secret is not configured." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const body = await request.json();
    const prompt =
      typeof body.prompt === "string" ? body.prompt.trim().slice(0, 1000) : "";

    if (!prompt) {
      return new Response(JSON.stringify({ error: "A message is required." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (blockedPatterns.some((pattern) => pattern.test(prompt))) {
      return new Response(
        JSON.stringify({
          reply:
            "I can offer only general meal ideas and cannot provide calorie targets or personalized diet advice for minors, pregnancy, medical conditions, or signs of an eating disorder. If this relates to you, a medical concern, or an eating disorder, please consult a qualified healthcare professional. Regular meals and ordinary balanced food choices are generally safer than extreme restriction.",
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const systemInstruction =
      "You are a general meal-planning assistant. You are not medical advice. Never create extreme diets or encourage meal skipping. Never provide calorie targets for minors, pregnancy, medical conditions, or signs of an eating disorder. If a request involves those topics or possible eating-disorder symptoms, decline personalized nutrition guidance and recommend a qualified healthcare professional. Keep answers practical, concise, and encourage balanced regular meals.";

    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            (item: { role?: string; text?: string }) =>
              (item.role === "user" || item.role === "assistant") &&
              typeof item.text === "string",
          )
          .slice(-6)
          .map((item: { role: string; text: string }) => ({
            role: item.role === "assistant" ? "model" : "user",
            parts: [{ text: item.text.slice(0, 1000) }],
          }))
      : [];

    const model = "gemini-3.5-flash-lite";
    const url =
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          ...history,
          { role: "user", parts: [{ text: prompt }] },
        ],
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 700,
        },
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      return new Response(
        JSON.stringify({
          error: `Gemini request failed (${response.status}). ${detail.slice(0, 300)}`,
        }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const result = await response.json();
    const reply =
      result.candidates?.[0]?.content?.parts
        ?.map((part: { text?: string }) => part.text || "")
        .join("") ||
      "I could not prepare a meal suggestion.";

    return new Response(JSON.stringify({ reply }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Assistant request failed.",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
