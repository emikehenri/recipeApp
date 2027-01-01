import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  LoaderCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { supabase } from "./supabase";
import { useAuth } from "./AuthContext";

const todayKey = () => new Date().toISOString().slice(0, 10);

export default function MealLog() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [goal, setGoal] = useState("");
  const [savedGoal, setSavedGoal] = useState(null);
  const [meals, setMeals] = useState([]);
  const [mealName, setMealName] = useState("");
  const [calories, setCalories] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      setMeals([]);
      setSavedGoal(null);
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      setError("");

      const [{ data: goalRow, error: goalError }, { data: rows, error: mealError }] =
        await Promise.all([
          supabase
            .from("daily_calorie_goals")
            .select("calories")
            .eq("user_id", user.id)
            .maybeSingle(),
          supabase
            .from("meal_entries")
            .select("id,name,calories,meal_date")
            .eq("user_id", user.id)
            .eq("meal_date", selectedDate)
            .order("created_at", { ascending: true }),
        ]);

      if (goalError) setError(goalError.message);
      if (mealError) setError(mealError.message);

      if (goalRow) {
        setSavedGoal(goalRow.calories);
        setGoal(String(goalRow.calories));
      }
      setMeals(rows || []);
      setLoading(false);
    };

    load();
  }, [user, selectedDate]);

  const totalCalories = useMemo(
    () => meals.reduce((total, meal) => total + Number(meal.calories), 0),
    [meals],
  );

  const progress = savedGoal
    ? Math.min((totalCalories / savedGoal) * 100, 100)
    : 0;

  const saveGoal = async (event) => {
    event.preventDefault();
    const value = Number(goal);

    if (!Number.isInteger(value) || value < 1 || value > 10000) {
      setError("Enter a daily calorie goal between 1 and 10,000.");
      return;
    }

    setSaving(true);
    setError("");
    const { error: saveError } = await supabase
      .from("daily_calorie_goals")
      .upsert(
        { user_id: user.id, calories: value, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );

    if (saveError) {
      setError(saveError.message);
    } else {
      setSavedGoal(value);
    }
    setSaving(false);
  };

  const addMeal = async (event) => {
    event.preventDefault();
    const value = Number(calories);
    const name = mealName.trim();

    if (!name) {
      setError("Enter a meal name.");
      return;
    }
    if (!Number.isFinite(value) || value < 0 || value > 10000) {
      setError("Enter calories between 0 and 10,000.");
      return;
    }

    setSaving(true);
    setError("");
    const { data, error: addError } = await supabase
      .from("meal_entries")
      .insert({
        user_id: user.id,
        meal_date: selectedDate,
        name,
        calories: value,
      })
      .select("id,name,calories,meal_date")
      .single();

    if (addError) {
      setError(addError.message);
    } else {
      setMeals((current) => [...current, data]);
      setMealName("");
      setCalories("");
    }
    setSaving(false);
  };

  const removeMeal = async (mealId) => {
    setError("");
    const { error: removeError } = await supabase
      .from("meal_entries")
      .delete()
      .eq("id", mealId)
      .eq("user_id", user.id);

    if (removeError) {
      setError(removeError.message);
    } else {
      setMeals((current) => current.filter((meal) => meal.id !== mealId));
    }
  };

  if (!user) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-recipe-text/15 py-12 text-center">
        <CalendarDays className="mx-auto text-recipe-green/50" size={28} />
        <p className="mt-3 font-bold">Sign in to track meals</p>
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

      <div className="grid gap-5 lg:grid-cols-[1fr_240px]">
        <label className="block">
          <span className="mb-2 block text-sm font-bold">Log date</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
            className="h-12 w-full rounded-xl border border-recipe-text/10 bg-recipe-background/40 px-4 outline-none focus:border-recipe-green/50"
          />
        </label>

        <form onSubmit={saveGoal} className="block">
          <label className="mb-2 block text-sm font-bold">Daily calorie goal</label>
          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              max="10000"
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
              placeholder="2000"
              className="h-12 min-w-0 flex-1 rounded-xl border border-recipe-text/10 bg-recipe-background/40 px-4 outline-none focus:border-recipe-green/50"
            />
            <button
              type="submit"
              disabled={saving}
              className="h-12 rounded-xl bg-recipe-green px-4 text-sm font-bold text-white"
            >
              Save
            </button>
          </div>
        </form>
      </div>

      <div className="mt-6 rounded-2xl bg-recipe-green p-5 text-white">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-white/70">Calories today</p>
            <p className="mt-1 text-3xl font-extrabold">{totalCalories}</p>
          </div>
          <p className="text-sm font-bold text-white/80">
            {savedGoal ? `of ${savedGoal}` : "No goal set"}
          </p>
        </div>
        {savedGoal && (
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      <form onSubmit={addMeal} className="mt-6 grid gap-3 sm:grid-cols-[1fr_180px_auto]">
        <input
          value={mealName}
          onChange={(event) => setMealName(event.target.value)}
          placeholder="Meal name"
          className="h-12 rounded-xl border border-recipe-text/10 bg-white px-4 outline-none focus:border-recipe-green/50"
        />
        <input
          type="number"
          min="0"
          max="10000"
          value={calories}
          onChange={(event) => setCalories(event.target.value)}
          placeholder="Calories"
          className="h-12 rounded-xl border border-recipe-text/10 bg-white px-4 outline-none focus:border-recipe-green/50"
        />
        <button
          type="submit"
          disabled={saving}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-recipe-green px-5 text-sm font-bold text-white"
        >
          <Plus size={18} />
          Add meal
        </button>
      </form>

      {loading ? (
        <div className="py-12 text-center">
          <LoaderCircle className="mx-auto animate-spin text-recipe-green" size={28} />
        </div>
      ) : meals.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-recipe-text/15 py-10 text-center">
          <p className="font-bold">No meals logged</p>
          <p className="mt-1 text-sm text-recipe-text/55">
            Add the first meal for this date.
          </p>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-recipe-text/5 rounded-2xl border border-recipe-text/5 bg-white">
          {meals.map((meal) => (
            <div
              key={meal.id}
              className="flex items-center justify-between gap-4 px-4 py-4"
            >
              <div>
                <p className="font-bold">{meal.name}</p>
                <p className="mt-1 text-sm text-recipe-text/55">
                  {meal.calories} calories
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeMeal(meal.id)}
                className="grid h-10 w-10 place-items-center rounded-xl text-recipe-text/50 hover:bg-red-50 hover:text-red-700"
                aria-label={`Remove ${meal.name}`}
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
