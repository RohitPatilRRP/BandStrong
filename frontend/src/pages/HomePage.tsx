import React from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CheckCircle2,
  Circle,
  Flame,
  Play,
  Sparkles,
  TrendingUp,
  Utensils,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { planProgrammeDay, programmeDaysForWeek } from "@/lib/programmeSchedule";
import { localDateKey } from "@/lib/localDate";
import { useAuth } from "@/context/AuthContext";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import type {
  DailyNutritionSummary,
  HabitItem,
  ProgrammeAssignment,
  ReminderItem,
  UserProfile,
} from "@/types/api";

export const HomePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const today = localDateKey();

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: () => apiRequest<UserProfile>("/profile"),
  });

  const { data: weightSummary } = useQuery({
    queryKey: ["weight-summary"],
    queryFn: () =>
      apiRequest<{
        latest_weight_kg: number | null;
        weekly_average_kg: number | null;
        weekly_trend_kg: number | null;
        target_weight_kg: number | null;
      }>("/body/weight"),
  });

  const { data: activeProg } = useQuery({
    queryKey: ["active-programme"],
    queryFn: () => apiRequest<ProgrammeAssignment | null>("/programs/active"),
  });

  const { data: nutrition } = useQuery({
    queryKey: ["nutrition-logs", today],
    queryFn: () => apiRequest<DailyNutritionSummary>(`/nutrition/logs?log_date=${today}`),
  });

  const { data: habits = [] } = useQuery({
    queryKey: ["habits", today],
    queryFn: () => apiRequest<HabitItem[]>(`/habits?target_date=${today}`),
  });

  const { data: habitStats } = useQuery({
    queryKey: ["habit-stats", today],
    queryFn: () =>
      apiRequest<{ current_streak_days: number; weekly_completion_pct: number }>(
        `/habits/stats?reference_date=${today}`
      ),
  });

  const { data: reminders = [] } = useQuery({
    queryKey: ["reminders"],
    queryFn: () => apiRequest<ReminderItem[]>("/reminders"),
  });

  const { data: coach } = useQuery({
    queryKey: ["coach-insights"],
    queryFn: () => apiRequest<{ insights: Array<{ category: string; priority: string; message: string }> }>("/coach/insights"),
  });

  const toggleHabit = useMutation({
    mutationFn: (habitId: string) =>
      apiRequest(`/habits/${habitId}/toggle`, {
        method: "POST",
        body: JSON.stringify({ completed_date: today }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["habits", today] });
      void queryClient.invalidateQueries({ queryKey: ["habit-stats", today] });
    },
  });

  const startTodayWorkout = async () => {
    const programme = activeProg?.programme;
    const days = programme && activeProg ? programmeDaysForWeek(programme, activeProg.current_week) : [];
    const phased = days.some((day) => day.phase_title);
    const weekday = new Date().getDay() || 7;
    const firstDay = phased ? days.find((day) => day.day_number === weekday) : days[0];
    if (phased && (!firstDay || activeProg?.status === "paused")) {
      navigate("/workouts");
      return;
    }
    const sess = await apiRequest<{ id: string }>("/sessions/start", {
      method: "POST",
      body: JSON.stringify({
        workout_name: firstDay ? `${activeProg?.programme?.name}: ${firstDay.title}` : "Guided Band Full Body",
        planned_exercises: firstDay ? planProgrammeDay(firstDay) : [
          { exercise_id: "ex-band-chest-press", exercise_name: "Standing Resistance Band Chest Press", sets: 3, target_reps: "10-12", rest_seconds: 60 },
          { exercise_id: "ex-seated-band-row", exercise_name: "Seated Resistance Band Row", sets: 3, target_reps: "10-12", rest_seconds: 60 },
          { exercise_id: "ex-band-squat", exercise_name: "Resistance Band Squat", sets: 3, target_reps: "10-12", rest_seconds: 60 },
        ],
      }),
    });
    navigate(`/session/${sess.id}`);
  };

  const currentWeight = weightSummary?.latest_weight_kg ?? profile?.current_weight_kg;
  const targetWeight = weightSummary?.target_weight_kg ?? profile?.target_weight_kg;
  const kcalTarget = nutrition?.target?.daily_calories ?? 0;
  const protTarget = nutrition?.target?.protein_g ?? 0;
  const kcalPct = kcalTarget > 0 ? Math.min(100, Math.round(((nutrition?.total_calories ?? 0) / kcalTarget) * 100)) : 0;
  const protPct = protTarget > 0 ? Math.min(100, Math.round(((nutrition?.total_protein_g ?? 0) / protTarget) * 100)) : 0;
  const nextReminder = reminders.find((r) => r.is_active);

  return (
    <div className="space-y-5">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">Dashboard</p>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-100">
            Welcome back, {user?.full_name?.split(" ")[0] || "Athlete"}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="amber">
            <Flame className="h-3.5 w-3.5" /> {habitStats?.current_streak_days ?? 0}d streak
          </Badge>
          {nextReminder && (
            <Badge tone="cyan">
              <Bell className="h-3.5 w-3.5" /> {nextReminder.time_hhmm} · {nextReminder.title}
            </Badge>
          )}
        </div>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card onClick={() => navigate("/body")} className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Body Weight</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-bold text-zinc-100">
              {currentWeight ? `${currentWeight} kg` : "Not logged"}
            </span>
            {targetWeight && <span className="text-xs text-zinc-400">/ {targetWeight} kg goal</span>}
          </div>
          <p className="text-xs text-zinc-400">
            {weightSummary?.weekly_trend_kg != null
              ? `7-day avg trend: ${weightSummary.weekly_trend_kg >= 0 ? "+" : ""}${weightSummary.weekly_trend_kg} kg`
              : "Log morning weigh-ins to track rolling trend"}
          </p>
        </Card>

        <Card onClick={() => navigate("/nutrition")} className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Calories Today</span>
            <Utensils className="h-4 w-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-bold text-zinc-100">{Math.round(nutrition?.total_calories ?? 0)}</span>
            <span className="text-xs text-zinc-400">/ {kcalTarget || "Set target"} kcal</span>
          </div>
          <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div className="h-full bg-amber-400 rounded-full transition-all" style={{ width: `${kcalPct}%` }} />
          </div>
        </Card>

        <Card onClick={() => navigate("/nutrition")} className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Protein Today</span>
            <Badge tone="emerald">{protPct}%</Badge>
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-bold text-zinc-100">{Math.round(nutrition?.total_protein_g ?? 0)}g</span>
            <span className="text-xs text-zinc-400">/ {protTarget || "Set target"}g</span>
          </div>
          <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${protPct}%` }} />
          </div>
        </Card>
      </div>

      {/* Today's Workout CTA */}
      <Card className="bg-gradient-to-br from-emerald-950/50 via-brand-card to-brand-card border-emerald-500/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Badge tone="emerald">Today's Training</Badge>
            <h2 className="text-lg font-bold text-zinc-100">
              {activeProg?.programme ? activeProg.programme.name : "Guided Resistance Band Full Body"}
            </h2>
            <p className="text-xs text-zinc-400">
              {activeProg?.programme
                ? `Week ${activeProg.current_week} · ${activeProg.programme.days_per_week} days/week · Voice-assisted player ready`
                : "Voice-assisted guided workout with rest timer and set tracking."}
            </p>
          </div>
          <Button onClick={startTodayWorkout} size="lg" className="shrink-0">
            <Play className="h-4 w-4 fill-current" /> Start Workout
          </Button>
        </div>
      </Card>

      {/* Habits & Personal Coach */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-zinc-100">Daily Checklist</h3>
            <button onClick={() => navigate("/habits")} className="text-xs text-emerald-400 hover:underline">
              Manage all
            </button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {habits.slice(0, 6).map((h) => (
              <button
                key={h.id}
                onClick={() => toggleHabit.mutate(h.id)}
                className="w-full flex items-center justify-between rounded-xl bg-zinc-900/80 border border-zinc-800/80 px-3 py-2.5 text-left hover:border-zinc-700 transition-colors"
              >
                <span className="flex items-center gap-2.5 text-sm">
                  {h.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-zinc-500 shrink-0" />
                  )}
                  <span className={h.completed ? "line-through text-zinc-500" : "text-zinc-200"}>{h.name}</span>
                </span>
                {h.target_label && <span className="text-[11px] text-zinc-500">{h.target_label}</span>}
              </button>
            ))}
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-zinc-100 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" /> Personal Coach
            </h3>
            <button onClick={() => navigate("/body")} className="text-xs text-emerald-400 hover:underline">
              View Analytics
            </button>
          </div>
          <div className="space-y-2.5">
            {coach?.insights?.map((ins, i) => (
              <div
                key={i}
                className="rounded-xl bg-zinc-900/80 border border-zinc-800 px-3.5 py-3 text-xs text-zinc-300 leading-relaxed"
              >
                <span className="uppercase text-[10px] font-bold tracking-wider text-emerald-400 block mb-1">
                  {ins.category.replace("_", " ")}
                </span>
                {ins.message}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
