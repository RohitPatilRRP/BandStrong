import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCircle2, Circle, Clock, Flame, Plus, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { enqueueSyncOperation } from "@/lib/offlineDb";
import { localDateKey } from "@/lib/localDate";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import type { HabitItem, ReminderItem } from "@/types/api";

export const HabitsRemindersPage: React.FC = () => {
  const queryClient = useQueryClient();
  const today = localDateKey();

  const [newHabitName, setNewHabitName] = useState("");
  const [remTitle, setRemTitle] = useState("");
  const [remType, setRemType] = useState("workout");
  const [remTime, setRemTime] = useState("18:00");

  const { data: habits = [] } = useQuery({
    queryKey: ["habits", today],
    queryFn: () => apiRequest<HabitItem[]>(`/habits?target_date=${today}`),
  });

  const { data: stats } = useQuery({
    queryKey: ["habit-stats", today],
    queryFn: () =>
      apiRequest<{
        current_streak_days: number;
        weekly_completion_pct: number;
        monthly_consistency_pct: number;
      }>(`/habits/stats?reference_date=${today}`),
  });

  const { data: reminders = [] } = useQuery({
    queryKey: ["reminders"],
    queryFn: () => apiRequest<ReminderItem[]>("/reminders"),
  });

  const { data: prefs } = useQuery({
    queryKey: ["reminder-prefs"],
    queryFn: () => apiRequest<{ platform_note: string; web_push_enabled: boolean }>("/reminders/preferences"),
  });

  const toggleHabit = useMutation({
    mutationFn: async (habitId: string) => {
      const payload = { habit_id: habitId, completed_date: today };
      try {
        return await apiRequest(`/habits/${habitId}/toggle`, {
          method: "POST",
          body: JSON.stringify({ completed_date: today }),
        });
      } catch {
        await enqueueSyncOperation({ operation_type: "toggle_habit", payload });
        return null;
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["habits", today] });
      void queryClient.invalidateQueries({ queryKey: ["habit-stats", today] });
    },
  });

  const createHabit = useMutation({
    mutationFn: () =>
      apiRequest("/habits", {
        method: "POST",
        body: JSON.stringify({ name: newHabitName.trim(), category: "custom" }),
      }),
    onSuccess: () => {
      setNewHabitName("");
      void queryClient.invalidateQueries({ queryKey: ["habits", today] });
    },
  });

  const createReminder = useMutation({
    mutationFn: () =>
      apiRequest("/reminders", {
        method: "POST",
        body: JSON.stringify({
          reminder_type: remType,
          title: remTitle.trim(),
          time_hhmm: remTime,
          repeat_frequency: "daily",
        }),
      }),
    onSuccess: () => {
      setRemTitle("");
      void queryClient.invalidateQueries({ queryKey: ["reminders"] });
    },
  });

  const snoozeReminder = useMutation({
    mutationFn: (id: string) => apiRequest(`/reminders/${id}/snooze?minutes=30`, { method: "POST" }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["reminders"] }),
  });

  const deleteReminder = useMutation({
    mutationFn: (id: string) => apiRequest(`/reminders/${id}`, { method: "DELETE" }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["reminders"] }),
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-zinc-100">Daily Habits & Reminders</h1>
        <p className="text-xs text-zinc-400">Non-destructive historical streaks · Local & Web Push reminders</p>
      </div>

      {/* Consistency KPIs */}
      <div className="grid grid-cols-3 gap-3 tabular-nums">
        <Card>
          <div className="text-xs text-zinc-400">Current Streak</div>
          <div className="text-xl font-bold text-amber-400 flex items-center gap-1.5 mt-1">
            <Flame className="h-5 w-5" /> {stats?.current_streak_days ?? 0}d
          </div>
        </Card>
        <Card>
          <div className="text-xs text-zinc-400">7-Day Consistency</div>
          <div className="text-xl font-bold text-emerald-400 mt-1">{stats?.weekly_completion_pct ?? 0}%</div>
        </Card>
        <Card>
          <div className="text-xs text-zinc-400">30-Day Consistency</div>
          <div className="text-xl font-bold text-zinc-100 mt-1">{stats?.monthly_consistency_pct ?? 0}%</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Habits */}
        <Card className="space-y-3">
          <h2 className="font-semibold text-zinc-100">Today&apos;s Checklist ({today})</h2>
          <div className="flex gap-2">
            <input
              placeholder="Add custom habit..."
              value={newHabitName}
              onChange={(e) => setNewHabitName(e.target.value)}
              className="flex-1 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-zinc-100"
            />
            <Button size="sm" onClick={() => newHabitName.trim() && createHabit.mutate()}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {habits.map((h) => (
              <button
                key={h.id}
                onClick={() => toggleHabit.mutate(h.id)}
                className="w-full flex items-center justify-between rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2.5 text-left hover:border-zinc-700"
              >
                <span className="flex items-center gap-2.5 text-sm">
                  {h.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-zinc-500 shrink-0" />
                  )}
                  <span className={h.completed ? "line-through text-zinc-500" : "text-zinc-200"}>{h.name}</span>
                </span>
                {h.target_label && <Badge tone="zinc">{h.target_label}</Badge>}
              </button>
            ))}
          </div>
        </Card>

        {/* Reminders */}
        <Card className="space-y-3">
          <h2 className="font-semibold text-zinc-100 flex items-center gap-2">
            <Bell className="h-4 w-4 text-cyan-400" /> Reminders
          </h2>
          {prefs?.platform_note && (
            <p className="text-[11px] text-zinc-400 bg-zinc-900 border border-zinc-800 rounded-xl p-2.5">
              {prefs.platform_note}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <input
              placeholder="Reminder title"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100"
            />
            <select value={remType} onChange={(e) => setRemType(e.target.value)} className="rounded-xl bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-zinc-100">
              <option value="workout">Workout</option>
              <option value="meal">Meal</option>
              <option value="hydration">Hydration</option>
              <option value="weight">Weigh-in</option>
              <option value="sleep">Sleep</option>
              <option value="recovery">Recovery</option>
            </select>
            <div className="flex gap-1.5">
              <input type="time" value={remTime} onChange={(e) => setRemTime(e.target.value)} className="flex-1 rounded-xl bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-zinc-100" />
              <Button size="sm" onClick={() => remTitle.trim() && createReminder.mutate()}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            {reminders.map((r) => (
              <div key={r.id} className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-medium text-zinc-100">{r.title}</div>
                  <div className="text-zinc-400">
                    {r.time_hhmm} · {r.reminder_type} · {r.repeat_frequency}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => snoozeReminder.mutate(r.id)} title="Snooze 30m">
                    <Clock className="h-3.5 w-3.5" />
                  </Button>
                  <button onClick={() => deleteReminder.mutate(r.id)} className="p-1.5 text-zinc-500 hover:text-rose-400">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
