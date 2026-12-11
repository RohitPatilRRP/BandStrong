import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calculator, Plus, Search, ShoppingBag, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { localDateKey } from "@/lib/localDate";
import { enqueueSyncOperation } from "@/lib/offlineDb";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import type { DailyNutritionSummary, FoodItem } from "@/types/api";

const MEAL_SLOTS = [
  ["breakfast", "Breakfast"],
  ["mid_morning_snack", "Mid-Morning Snack"],
  ["lunch", "Lunch"],
  ["evening_snack", "Evening Snack"],
  ["dinner", "Dinner"],
  ["before_bed", "Before Bed"],
] as const;

export const NutritionPage: React.FC = () => {
  const queryClient = useQueryClient();
  const today = localDateKey();
  const [selectedDate, setSelectedDate] = useState("");
  const logDate = selectedDate || today;
  const [tab, setTab] = useState<"tracker" | "calculator" | "custom">("tracker");
  const [search, setSearch] = useState("");
  const [dietFilter, setDietFilter] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<string>("breakfast");
  const [servings, setServings] = useState(1);

  // Calculator state
  const [age, setAge] = useState(25);
  const [sex, setSex] = useState("male");
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(62);
  const [activityLevel, setActivityLevel] = useState("moderate");
  const [surplusKcal, setSurplusKcal] = useState(300);
  const [proteinFactor, setProteinFactor] = useState(1.8);
  const [calcMsg, setCalcMsg] = useState<string | null>(null);

  // Custom food state
  const [customName, setCustomName] = useState("");
  const [customKcal, setCustomKcal] = useState(200);
  const [customProt, setCustomProt] = useState(10);
  const [customCarbs, setCustomCarbs] = useState(25);
  const [customFat, setCustomFat] = useState(6);

  const { data: summary } = useQuery({
    queryKey: ["nutrition-logs", logDate],
    queryFn: () => apiRequest<DailyNutritionSummary>(`/nutrition/logs?log_date=${logDate}`),
  });

  const { data: foods = [] } = useQuery({
    queryKey: ["foods", search, dietFilter],
    queryFn: () => {
      const p = new URLSearchParams();
      if (search.trim()) p.set("search", search.trim());
      if (dietFilter) p.set("dietary_type", dietFilter);
      return apiRequest<FoodItem[]>(`/foods?${p.toString()}`);
    },
  });

  const { data: recs } = useQuery({
    queryKey: ["nutrition-recs", logDate, dietFilter],
    queryFn: () =>
      apiRequest<{
        remaining_calories: number;
        remaining_protein_g: number;
        suggestions: Array<{ id: string; name: string; serving: string; calories: number; protein_g: number }>;
      }>(`/nutrition/recommendations?log_date=${logDate}&dietary_preference=${dietFilter || "vegetarian"}`),
  });

  const refreshDailyNutrition = (date?: string) => {
    void queryClient.invalidateQueries({ queryKey: date ? ["nutrition-logs", date] : ["nutrition-logs"] });
    void queryClient.invalidateQueries({ queryKey: date ? ["nutrition-recs", date] : ["nutrition-recs"] });
  };

  const logFood = useMutation({
    mutationFn: async ({ foodId, date }: { foodId: string; date: string }) => {
      const payload = {
        log_date: date,
        meal_slot: selectedSlot,
        food_id: foodId,
        servings,
      };
      try {
        return await apiRequest("/nutrition/logs", { method: "POST", body: JSON.stringify(payload) });
      } catch {
        await enqueueSyncOperation({ operation_type: "log_food", payload });
        return null;
      }
    },
    onSuccess: (_result, { date }) => refreshDailyNutrition(date),
  });

  const deleteLog = useMutation({
    mutationFn: ({ id }: { id: string; date: string }) => apiRequest(`/nutrition/logs/${id}`, { method: "DELETE" }),
    onSuccess: (_result, { date }) => refreshDailyNutrition(date),
  });

  const calculateTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ daily_calories: number; protein_g: number; note: string }>("/nutrition/calculate", {
      method: "POST",
      body: JSON.stringify({
        age,
        sex,
        height_cm: heightCm,
        weight_kg: weightKg,
        activity_level: activityLevel,
        goal: "weight_gain",
        surplus_kcal: surplusKcal,
        protein_g_per_kg: proteinFactor,
        save_target: true,
      }),
    });
    setCalcMsg(`Saved target: ${res.daily_calories} kcal/day · ${res.protein_g}g protein. ${res.note}`);
    refreshDailyNutrition();
  };

  const createCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    await apiRequest("/foods", {
      method: "POST",
      body: JSON.stringify({
        name: customName.trim(),
        serving_unit: "serving",
        serving_quantity: 1,
        calories: customKcal,
        protein_g: customProt,
        carbs_g: customCarbs,
        fat_g: customFat,
        fibre_g: 2,
      }),
    });
    setCustomName("");
    setTab("tracker");
    void queryClient.invalidateQueries({ queryKey: ["foods"] });
  };

  const target = summary?.target;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-100">Indian Nutrition & Weight Gain</h1>
          <p className="text-xs text-zinc-400">IFCT-referenced home foods · Conservative lean surplus</p>
        </div>
        <div className="flex gap-1.5">
          {(
            [
              ["tracker", "Food Log"],
              ["calculator", "Calorie Target"],
              ["custom", "+ Custom Food"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                tab === k ? "bg-emerald-500 text-zinc-950" : "bg-zinc-900 text-zinc-400 border border-zinc-800"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {tab === "tracker" && (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="food-log-date" className="text-sm text-zinc-300">Food log date</label>
          <input
            id="food-log-date"
            type="date"
            max={today}
            value={logDate}
            onChange={(event) => {
              if (event.target.value <= today) setSelectedDate(event.target.value);
            }}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100"
          />
          {logDate !== today && <Button size="sm" variant="secondary" onClick={() => setSelectedDate("")}>Today</Button>}
        </div>
      )}

      {/* Daily Totals Bar */}
      <Card className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
        <div>
          <div className="text-xs text-zinc-400">Calories</div>
          <div className="text-lg font-bold text-amber-400">
            {Math.round(summary?.total_calories ?? 0)}
            {target && <span className="text-xs text-zinc-500 font-normal"> / {Math.round(target.daily_calories)}</span>}
          </div>
        </div>
        <div>
          <div className="text-xs text-zinc-400">Protein</div>
          <div className="text-lg font-bold text-emerald-400">
            {Math.round(summary?.total_protein_g ?? 0)}g
            {target && <span className="text-xs text-zinc-500 font-normal"> / {Math.round(target.protein_g)}g</span>}
          </div>
        </div>
        <div>
          <div className="text-xs text-zinc-400">Carbs</div>
          <div className="text-lg font-bold text-zinc-100">{Math.round(summary?.total_carbs_g ?? 0)}g</div>
        </div>
        <div>
          <div className="text-xs text-zinc-400">Fat</div>
          <div className="text-lg font-bold text-zinc-100">{Math.round(summary?.total_fat_g ?? 0)}g</div>
        </div>
        <div>
          <div className="text-xs text-zinc-400">Fibre</div>
          <div className="text-lg font-bold text-cyan-400">{Math.round(summary?.total_fibre_g ?? 0)}g</div>
        </div>
      </Card>

      {tab === "tracker" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Food Search & Add */}
          <Card className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-3" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search roti, dal, paneer, poha..."
                  className="w-full rounded-xl bg-zinc-900 border border-zinc-800 pl-9 pr-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <select
                value={dietFilter}
                onChange={(e) => setDietFilter(e.target.value)}
                className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-zinc-100"
              >
                <option value="">All Diets</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="non_vegetarian">Non-Vegetarian</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-zinc-400">Add to:</span>
              <select
                value={selectedSlot}
                onChange={(e) => setSelectedSlot(e.target.value)}
                className="rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100"
              >
                {MEAL_SLOTS.map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
              <span className="text-zinc-400">Servings:</span>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="10"
                value={servings}
                onChange={(e) => setServings(Number(e.target.value))}
                className="w-16 rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1.5 text-zinc-100"
              />
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {foods.map((f) => (
                <div
                  key={f.id}
                  className="rounded-xl bg-zinc-900/90 border border-zinc-800 p-3 flex items-center justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-medium text-zinc-100">{f.name}</div>
                    <div className="flex flex-wrap gap-1.5 text-[11px] text-zinc-400">
                      <span>
                        {f.serving_quantity} {f.serving_unit} · {f.calories} kcal · P {f.protein_g}g · C {f.carbs_g}g · F {f.fat_g}g
                      </span>
                    </div>
                    <div className="flex gap-1.5">
                      <Badge tone={f.data_confidence === "verified_ifct" ? "emerald" : "zinc"}>
                        {f.data_confidence.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>
                  <Button size="sm" aria-label={`Log ${f.name}`} onClick={() => logFood.mutate({ foodId: f.id, date: logDate })}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          {/* Meal log and suggestions */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="space-y-3">
              <h3 className="font-semibold text-zinc-100">Meals</h3>
              {summary?.logs?.length ? (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {summary.logs.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-medium text-zinc-100">{l.food_name}</div>
                        <div className="text-zinc-400">
                          {l.meal_slot.replace("_", " ")} · {l.servings}× · {l.calories} kcal · {l.protein_g}g P
                        </div>
                      </div>
                      <button aria-label={`Remove ${l.food_name}`} onClick={() => deleteLog.mutate({ id: l.id, date: logDate })} className="text-zinc-500 hover:text-rose-400 p-1">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-400">No foods logged for this date. Use the add button beside a food to log it.</p>
              )}
            </Card>

            {recs && (
              <Card className="space-y-2.5 border-emerald-500/20">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                  <ShoppingBag className="h-4 w-4" /> Smart Meal Suggestions (Remaining: {Math.round(recs.remaining_calories)} kcal)
                </div>
                <div className="space-y-1.5">
                  {recs.suggestions.slice(0, 4).map((s) => (
                    <div key={s.id} className="flex items-center justify-between text-xs bg-zinc-900 rounded-lg px-2.5 py-2">
                      <span className="text-zinc-200 truncate pr-2">{s.name}</span>
                      <span className="text-emerald-400 shrink-0 tabular-nums">{s.protein_g}g P · {s.calories} kcal</span>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {tab === "calculator" && (
        <Card className="max-w-xl space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-emerald-400" />
            <h2 className="font-semibold text-zinc-100">Calorie & Macro Target Engine (Mifflin-St Jeor Estimate)</h2>
          </div>
          <form onSubmit={calculateTargets} className="space-y-3 text-sm">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Age</label>
                <input type="number" value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Sex</label>
                <select value={sex} onChange={(e) => setSex(e.target.value)} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Height (cm)</label>
                <input type="number" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Weight (kg)</label>
                <input type="number" step="0.5" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Activity Level</label>
                <select value={activityLevel} onChange={(e) => setActivityLevel(e.target.value)} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100">
                  <option value="sedentary">Sedentary</option>
                  <option value="light">Light</option>
                  <option value="moderate">Moderate</option>
                  <option value="active">Active</option>
                  <option value="very_active">Very Active</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Surplus (kcal/day)</label>
                <input type="number" min={150} max={500} step={50} value={surplusKcal} onChange={(e) => setSurplusKcal(Number(e.target.value))} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Protein (g/kg)</label>
                <input type="number" min={1.6} max={2.2} step={0.1} value={proteinFactor} onChange={(e) => setProteinFactor(Number(e.target.value))} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
              </div>
            </div>
            <Button type="submit">Calculate & Save Daily Target</Button>
          </form>
          {calcMsg && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-300">
              {calcMsg}
            </div>
          )}
        </Card>
      )}

      {tab === "custom" && (
        <Card className="max-w-lg space-y-3">
          <h2 className="font-semibold text-zinc-100">Create Custom Food</h2>
          <form onSubmit={createCustomFood} className="space-y-3 text-sm">
            <input
              placeholder="Food name (e.g., Mom's Paneer Paratha)"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1">Calories</label>
                <input type="number" value={customKcal} onChange={(e) => setCustomKcal(Number(e.target.value))} className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Protein (g)</label>
                <input type="number" value={customProt} onChange={(e) => setCustomProt(Number(e.target.value))} className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Carbs (g)</label>
                <input type="number" value={customCarbs} onChange={(e) => setCustomCarbs(Number(e.target.value))} className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Fat (g)</label>
                <input type="number" value={customFat} onChange={(e) => setCustomFat(Number(e.target.value))} className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100" />
              </div>
            </div>
            <Button type="submit">Save Custom Food</Button>
          </form>
        </Card>
      )}
    </div>
  );
};
