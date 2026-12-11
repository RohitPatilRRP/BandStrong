import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar } from "recharts";
import { Plus, Ruler, Scale } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { enqueueSyncOperation } from "@/lib/offlineDb";
import { localDateKey } from "@/lib/localDate";
import { StepTracker } from "@/components/activity/StepTracker";
import { useAuth } from "@/context/AuthContext";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";

export const BodyStatsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const today = localDateKey();

  const [weightKg, setWeightKg] = useState(62.5);
  const [chestCm, setChestCm] = useState("");
  const [waistCm, setWaistCm] = useState("");
  const [bicepsCm, setBicepsCm] = useState("");
  const [thighCm, setThighCm] = useState("");

  const { data: weightSummary } = useQuery({
    queryKey: ["weight-summary"],
    queryFn: () =>
      apiRequest<{
        entries: Array<{ id: string; weight_kg: number; recorded_date: string }>;
        bmi: number | null;
        latest_weight_kg: number | null;
        weekly_average_kg: number | null;
        monthly_average_kg: number | null;
        weekly_trend_kg: number | null;
        trend_note: string;
      }>("/body/weight"),
  });

  const { data: measurements = [] } = useQuery({
    queryKey: ["measurements"],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          recorded_date: string;
          chest_cm: number | null;
          waist_cm: number | null;
          biceps_cm: number | null;
          thigh_cm: number | null;
        }>
      >("/body/measurements"),
  });

  const { data: analytics } = useQuery({
    queryKey: ["analytics-summary"],
    queryFn: () =>
      apiRequest<{
        workout_analytics: {
          completed_sessions: number;
          total_duration_minutes: number;
          total_sets_completed: number;
          muscle_group_sets: Array<{ muscle_group: string; sets: number }>;
          undertrained_muscle_groups: string[];
        };
      }>("/analytics/summary?days=7"),
  });

  const addWeight = useMutation({
    mutationFn: async () => {
      const payload = { weight_kg: weightKg, recorded_date: today };
      try {
        return await apiRequest("/body/weight", { method: "POST", body: JSON.stringify(payload) });
      } catch {
        await enqueueSyncOperation({ operation_type: "log_weight", payload });
        return null;
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["weight-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics-summary"] });
    },
  });

  const addMeasurement = useMutation({
    mutationFn: () =>
      apiRequest("/body/measurements", {
        method: "POST",
        body: JSON.stringify({
          recorded_date: today,
          chest_cm: chestCm ? Number(chestCm) : null,
          waist_cm: waistCm ? Number(waistCm) : null,
          biceps_cm: bicepsCm ? Number(bicepsCm) : null,
          thigh_cm: thighCm ? Number(thighCm) : null,
        }),
      }),
    onSuccess: () => {
      setChestCm("");
      setWaistCm("");
      setBicepsCm("");
      setThighCm("");
      void queryClient.invalidateQueries({ queryKey: ["measurements"] });
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-zinc-100">Body Statistics & Analytics</h1>
        <p className="text-xs text-zinc-400">Rolling weight averages, tape measurements, and training volume</p>
      </div>

      {user && <StepTracker userId={user.user_id} today={today} />}

      {/* Weight KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
        <Card>
          <div className="text-xs text-zinc-400">Latest Weigh-In</div>
          <div className="text-xl font-bold text-zinc-100 mt-1">
            {weightSummary?.latest_weight_kg ? `${weightSummary.latest_weight_kg} kg` : "—"}
          </div>
        </Card>
        <Card>
          <div className="text-xs text-zinc-400">7-Day Average</div>
          <div className="text-xl font-bold text-emerald-400 mt-1">
            {weightSummary?.weekly_average_kg ? `${weightSummary.weekly_average_kg} kg` : "—"}
          </div>
        </Card>
        <Card>
          <div className="text-xs text-zinc-400">30-Day Average</div>
          <div className="text-xl font-bold text-zinc-100 mt-1">
            {weightSummary?.monthly_average_kg ? `${weightSummary.monthly_average_kg} kg` : "—"}
          </div>
        </Card>
        <Card>
          <div className="text-xs text-zinc-400">Estimated BMI</div>
          <div className="text-xl font-bold text-amber-400 mt-1">{weightSummary?.bmi ?? "—"}</div>
        </Card>
      </div>

      {weightSummary?.trend_note && (
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 px-4 py-2.5 text-xs text-zinc-300">
          {weightSummary.trend_note}
        </div>
      )}

      {/* Weight Chart + Log Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-8 space-y-3">
          <h2 className="font-semibold text-zinc-100 flex items-center gap-2">
            <Scale className="h-4 w-4 text-emerald-400" /> Weight Trend
          </h2>
          {weightSummary?.entries?.length ? (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightSummary.entries}>
                  <XAxis dataKey="recorded_date" stroke="#71717A" fontSize={11} />
                  <YAxis domain={["auto", "auto"]} stroke="#71717A" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: "#18181B", borderColor: "#27272A", fontSize: 12 }} />
                  <Line type="monotone" dataKey="weight_kg" stroke="#10B981" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="No weight entries yet"
              description="Log your morning weight to start tracking your 7-day and 30-day rolling averages."
            />
          )}
        </Card>

        <Card className="lg:col-span-4 space-y-3">
          <h3 className="font-semibold text-zinc-100">Log Today&apos;s Weight</h3>
          <div className="flex gap-2">
            <input
              type="number"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="flex-1 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-zinc-100 tabular-nums"
            />
            <Button onClick={() => addWeight.mutate()}>
              <Plus className="h-4 w-4" /> Log
            </Button>
          </div>

          <div className="pt-3 border-t border-zinc-800 space-y-2">
            <h3 className="font-semibold text-zinc-100 flex items-center gap-2 text-sm">
              <Ruler className="h-4 w-4 text-cyan-400" /> Tape Measurements (cm)
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <input placeholder="Chest (cm)" type="number" step="0.5" value={chestCm} onChange={(e) => setChestCm(e.target.value)} className="rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-zinc-100" />
              <input placeholder="Waist (cm)" type="number" step="0.5" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} className="rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-zinc-100" />
              <input placeholder="Biceps (cm)" type="number" step="0.5" value={bicepsCm} onChange={(e) => setBicepsCm(e.target.value)} className="rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-zinc-100" />
              <input placeholder="Thigh (cm)" type="number" step="0.5" value={thighCm} onChange={(e) => setThighCm(e.target.value)} className="rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-zinc-100" />
            </div>
            <Button size="sm" variant="secondary" className="w-full" onClick={() => addMeasurement.mutate()}>
              Save Measurements
            </Button>
            {measurements.slice(0, 2).map((m) => (
              <div key={m.id} className="text-[11px] text-zinc-400 bg-zinc-900 rounded-lg px-2.5 py-1.5">
                {m.recorded_date}: Chest {m.chest_cm ?? "—"} · Waist {m.waist_cm ?? "—"} · Biceps {m.biceps_cm ?? "—"}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Muscle Group Volume Distribution */}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-zinc-100">Weekly Sets by Muscle Group</h2>
          <Badge tone="emerald">
            {analytics?.workout_analytics.completed_sessions ?? 0} sessions · {analytics?.workout_analytics.total_sets_completed ?? 0} sets
          </Badge>
        </div>
        {analytics?.workout_analytics.completed_sessions ? (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.workout_analytics.muscle_group_sets}>
                <XAxis dataKey="muscle_group" stroke="#71717A" fontSize={10} />
                <YAxis stroke="#71717A" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: "#18181B", borderColor: "#27272A", fontSize: 12 }} />
                <Bar dataKey="sets" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-xs text-zinc-400">Complete a workout session to see your muscle-group set distribution.</p>
        )}
      </Card>
    </div>
  );
};
