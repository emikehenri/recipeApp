import React, { useState } from "react";
import ReactDOM from "react-dom/client";
import {
  Bot,
  Bookmark,
  CookingPot,
  LoaderCircle,
  LogIn,
  LogOut,
  Menu,
  Search,
  UtensilsCrossed,
  X,
} from "lucide-react";
import "./index.css";
import { AuthProvider, useAuth } from "./AuthContext";
import { supabaseMissingConfig } from "./supabase";
import RecipeSearch from "./RecipeSearch";
import SavedRecipes from "./SavedRecipes";
import MealLog from "./MealLog";
import Assistant from "./Assistant";

function AppContent() {
  const [activeSection, setActiveSection] = useState("Discover");
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, authLoading, authError, signInWithGoogle, signOutUser } =
    useAuth();

  const navigation = [
    { label: "Discover", icon: Search },
    { label: "Saved", icon: Bookmark },
    { label: "Meal Log", icon: UtensilsCrossed },
    { label: "Assistant", icon: Bot },
  ];

  const selectSection = (label) => {
    setActiveSection(label);
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-recipe-background text-recipe-text">
      <header className="sticky top-0 z-40 border-b border-recipe-text/5 bg-white/95 backdrop-blur">
        <nav
          className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
          aria-label="Main navigation"
        >
          <button
            type="button"
            className="flex items-center gap-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-recipe-green/30"
            onClick={() => selectSection("Discover")}
            aria-label="Go to Discover"
          >
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-recipe-green text-white shadow-sm">
              <CookingPot aria-hidden="true" size={24} />
            </span>
            <span className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Recipe<span className="text-recipe-green">Realm</span>
            </span>
          </button>

          <div className="hidden items-center gap-1 md:flex">
            {navigation.map(({ label, icon: Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => selectSection(label)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  activeSection === label
                    ? "bg-recipe-green text-white"
                    : "text-recipe-text/70 hover:bg-recipe-green/10 hover:text-recipe-green"
                }`}
                aria-current={activeSection === label ? "page" : undefined}
              >
                <Icon aria-hidden="true" size={18} />
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-xl border border-recipe-text/10 bg-white text-recipe-text md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          >
            {menuOpen ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
          </button>

          <div className="hidden md:block">
            {authLoading ? (
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-recipe-text/10">
              <LoaderCircle className="animate-spin text-recipe-green" size={18} />
            </span>
            ) : user ? (
            <button
              type="button"
              onClick={signOutUser}
              className="flex h-11 items-center gap-2 rounded-xl border border-recipe-text/10 bg-white px-3 text-sm font-semibold hover:border-recipe-green/30"
            >
              {user.user_metadata?.avatar_url ? (
                <img
                  src={user.user_metadata.avatar_url}
                  alt=""
                  className="h-7 w-7 rounded-full"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="grid h-7 w-7 place-items-center rounded-full bg-recipe-green/10">
                  <UtensilsCrossed aria-hidden="true" size={14} />
                </span>
              )}
              <span className="max-w-28 truncate">
                {user.user_metadata?.full_name || user.email || "Account"}
              </span>
              <LogOut aria-hidden="true" size={16} />
            </button>
            ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="flex h-11 items-center gap-2 rounded-xl bg-recipe-green px-4 text-sm font-bold text-white shadow-sm hover:bg-recipe-green/90"
            >
              <LogIn aria-hidden="true" size={18} />
              Sign in
            </button>
            )}
          </div>
        </nav>

        {menuOpen && (
          <div
            id="mobile-navigation"
            className="border-t border-recipe-text/5 bg-white px-4 py-3 md:hidden"
          >
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-2">
              {navigation.map(({ label, icon: Icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => selectSection(label)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold ${
                    activeSection === label
                      ? "bg-recipe-green text-white"
                      : "text-recipe-text/70 hover:bg-recipe-green/10"
                  }`}
                  aria-current={activeSection === label ? "page" : undefined}
                >
                  <Icon aria-hidden="true" size={18} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <section className="rounded-3xl border border-recipe-text/5 bg-white p-6 shadow-sm sm:p-8">
          <p className="mb-2 text-sm font-bold uppercase tracking-[0.18em] text-recipe-green">
            {activeSection}
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {activeSection === "Discover" && "Find something delicious"}
            {activeSection === "Saved" && "Your saved recipes"}
            {activeSection === "Meal Log" && "Track today’s meals"}
            {activeSection === "Assistant" && "Plan meals with AI"}
          </h1>
          <p className="mt-3 max-w-xl text-recipe-text/65">
            {activeSection === "Discover" &&
              "Search Spoonacular recipes and explore meals suited to your next menu."}
            {activeSection === "Saved" &&
              "Sign in to keep your favorite recipe IDs close."}
            {activeSection === "Meal Log" &&
              "Set a daily calorie goal and review meals for each day."}
            {activeSection === "Assistant" &&
              "Get general meal ideas and nutrition guidance from Gemini."}
          </p>

          {activeSection === "Discover" && <RecipeSearch />}
          {activeSection === "Saved" && <SavedRecipes />}
          {activeSection === "Meal Log" && <MealLog />}
          {activeSection === "Assistant" && <Assistant />}

          {supabaseMissingConfig.length > 0 && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Supabase client configuration is missing: {supabaseMissingConfig.join(", ")}.
            </div>
          )}

          {authError && (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {authError}
            </div>
          )}

          {!user && !authLoading && supabaseMissingConfig.length === 0 && (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="mt-6 flex h-12 items-center gap-2 rounded-xl bg-recipe-green px-5 text-sm font-bold text-white shadow-sm hover:bg-recipe-green/90 md:hidden"
            >
              <LogIn aria-hidden="true" size={18} />
              Continue with Google
            </button>
          )}
        </section>
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  </React.StrictMode>,
);
