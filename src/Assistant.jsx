import React, { useState } from "react";
import { AlertCircle, Bot, LoaderCircle, Send } from "lucide-react";
import { supabase } from "./supabase";
import { useAuth } from "./AuthContext";

const safetyNotice =
  "For general meal ideas only. This is not medical advice. It does not provide diet targets for minors, pregnancy, medical conditions, or eating-disorder concerns.";

export default function Assistant() {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sendMessage = async (event) => {
    event.preventDefault();
    const prompt = message.trim();
    if (!prompt) return;

    if (!user) {
      setError("Sign in to use the meal assistant.");
      return;
    }

    setLoading(true);
    setError("");
    setMessages((current) => [...current, { role: "user", text: prompt }]);
    setMessage("");

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke("meal-assistant", {
          body: {
            prompt,
            history: messages.slice(-6),
          },
        });

      if (functionError) throw functionError;
      setMessages((current) => [
        ...current,
        { role: "assistant", text: data?.reply || "I could not prepare a response." },
      ]);
    } catch (assistantError) {
      setError(
        assistantError?.message ||
          "The meal assistant is unavailable. Check that the Edge Function is deployed.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-recipe-text/15 py-12 text-center">
        <Bot className="mx-auto text-recipe-green/50" size={28} />
        <p className="mt-3 font-bold">Sign in to use the meal assistant</p>
        <p className="mx-auto mt-2 max-w-lg text-sm text-recipe-text/55">
          {safetyNotice}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-7">
      <div className="mb-5 rounded-2xl border border-recipe-green/10 bg-recipe-green/5 p-4 text-sm text-recipe-text/65">
        {safetyNotice}
      </div>

      {error && (
        <div className="mb-5 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="shrink-0" size={18} />
          {error}
        </div>
      )}

      <div className="min-h-72 rounded-2xl border border-recipe-text/5 bg-recipe-background/30 p-4">
        {messages.length === 0 ? (
          <div className="grid min-h-64 place-items-center text-center">
            <div>
              <Bot className="mx-auto text-recipe-green/50" size={30} />
              <p className="mt-3 font-bold">What would you like to plan?</p>
              <p className="mt-1 text-sm text-recipe-text/55">
                Try “Give me a balanced vegetarian lunch idea.”
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((item, index) => (
              <div
                key={`${item.role}-${index}`}
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                  item.role === "user"
                    ? "ml-auto bg-recipe-green text-white"
                    : "bg-white text-recipe-text"
                }`}
              >
                {item.text}
              </div>
            ))}
            {loading && (
              <div className="flex max-w-[85%] items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm text-recipe-text/55">
                <LoaderCircle className="animate-spin text-recipe-green" size={18} />
                Thinking...
              </div>
            )}
          </div>
        )}
      </div>

      <form onSubmit={sendMessage} className="mt-4 flex gap-3">
        <input
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Ask for a general meal idea..."
          className="h-12 min-w-0 flex-1 rounded-xl border border-recipe-text/10 bg-white px-4 text-sm outline-none focus:border-recipe-green/50"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !message.trim()}
          className="grid h-12 w-12 place-items-center rounded-xl bg-recipe-green text-white disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send message"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
