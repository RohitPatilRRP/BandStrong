import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calculator, Check, Copy, Pause, Play, Plus, RotateCcw, Sparkles, Trash2, TrendingUp, X } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { RecentExerciseBests } from "@/components/activity/RecentExerciseBests";
import { planProgrammeDay, programmeDaysForWeek } from "@/lib/programmeSchedule";
import type { ProgrammeAssignment, TrainingProgramme, Workout, WorkoutSession } from "@/types/api";

const SESSION_STATUS_LABELS: Record<string, string> = {
  completed: "Completed",
  cancelled: "Cancelled",
  in_progress: "In progress",
};

export const WorkoutsPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"workouts" | "history" | "programmes" | "progression" | "calculator">("workouts");

  // Generator state
  const [genGoal, setGenGoal] = useState("weight_gain");
  const [genLevel, setGenLevel] = useState("beginner");
  const [genDays, setGenDays] = useState(4);
  const [genMinutes, setGenMinutes] = useState(45);

  // Band Calculator state
  const [bandName, setBandName] = useState("Medium Red Loop Band");
  const [minKg, setMinKg] = useState(7);
  const [maxKg, setMaxKg] = useState(16);
  const [stretchPct, setStretchPct] = useState(100);
  const [calcResult, setCalcResult] = useState<{
    estimated_total_kg: number;
    disclaimer: string;
    per_band: Array<{ name: string; estimated_kg: number; stretched_length_cm: number }>;
  } | null>(null);

  const { data: workouts = [] } = useQuery({
    queryKey: ["workouts"],
    queryFn: () => apiRequest<Workout[]>("/workouts"),
  });

  const sessionHistory = useQuery({
    queryKey: ["session-history"],
    queryFn: () => apiRequest<WorkoutSession[]>("/sessions/history"),
    enabled: tab === "history",
    staleTime: 0,
  });

  const { data: sampleWorkouts = [] } = useQuery({
    queryKey: ["sample-workouts"],
    queryFn: () =>
      apiRequest<
        Array<{
          slug: string;
          name: string;
          category: string;
          description: string;
          estimated_duration_minutes: number;
          exercises: Array<{
            exercise_id: string;
            exercise_name: string;
            sets: number;
            target_reps: string;
            rest_seconds: number;
            band_resistance?: string;
          }>;
        }>
      >("/workouts/samples"),
  });

  const cloneSample = useMutation({
    mutationFn: (slug: string) => apiRequest<Workout>(`/workouts/samples/${slug}/clone`, { method: "POST" }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["workouts"] }),
  });

  const { data: programmes = [] } = useQuery({
    queryKey: ["programmes"],
    queryFn: () => apiRequest<TrainingProgramme[]>("/programs"),
  });

  const { data: activeAssignment } = useQuery({
    queryKey: ["active-programme"],
    queryFn: () => apiRequest<ProgrammeAssignment | null>("/programs/active"),
  });

  const { data: recommendations = [] } = useQuery({
    queryKey: ["progression-recommendations"],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          exercise_name: string;
          recommendation_type: string;
          suggested_change: string;
          reason: string;
          status: string;
        }>
      >("/progression/recommendations"),
  });

  const duplicateWorkout = useMutation({
    mutationFn: (id: string) => apiRequest(`/workouts/${id}/duplicate`, { method: "POST" }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["workouts"] }),
  });

  const deleteWorkout = useMutation({
    mutationFn: (id: string) => apiRequest(`/workouts/${id}`, { method: "DELETE" }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["workouts"] }),
  });

  const generateProg = useMutation({
    mutationFn: () =>
      apiRequest<TrainingProgramme>("/programs/generate", {
        method: "POST",
        body: JSON.stringify({
          goal: genGoal,
          experience_level: genLevel,
          days_per_week: genDays,
          session_minutes: genMinutes,
          available_equipment: ["long_resistance_band", "resistance_loop_band", "bodyweight"],
        }),
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["programmes"] }),
  });

  const assignProg = useMutation({
    mutationFn: (id: string) => apiRequest(`/programs/${id}/assign`, { method: "POST" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["active-programme"] });
      setTab("workouts");
    },
  });

  const updateAssignmentStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/programs/assignments/${id}/status`, {
        method: "POST",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["active-programme"] }),
  });

  const updateTrainingWeek = useMutation({
    mutationFn: ({ id, week }: { id: string; week: number }) =>
      apiRequest<ProgrammeAssignment>(`/programs/assignments/${id}/week`, {
        method: "PUT",
        body: JSON.stringify({ week }),
      }),
    onSuccess: (assignment) => queryClient.setQueryData(["active-programme"], assignment),
  });
  const activeProgramme = activeAssignment?.programme;
  const currentWeekDays = activeProgramme && activeAssignment
    ? programmeDaysForWeek(activeProgramme, activeAssignment.current_week)
    : [];
  const currentPhase = currentWeekDays[0];

  const respondRec = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/progression/recommendations/${id}/respond`, {
        method: "POST",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["progression-recommendations"] }),
  });

  const startWorkout = async (workoutId: string) => {
    const sess = await apiRequest<{ id: string }>("/sessions/start", {
      method: "POST",
      body: JSON.stringify({ workout_id: workoutId }),
    });
    navigate(`/session/${sess.id}`);
  };

  const calculateBand = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{
      estimated_total_kg: number;
      disclaimer: string;
      per_band: Array<{ name: string; estimated_kg: number; stretched_length_cm: number }>;
    }>("/bands/calculate", {
      method: "POST",
      body: JSON.stringify({
        bands: [{ name: bandName, min_resistance_kg: minKg, max_resistance_kg: maxKg, initial_length_cm: 104 }],
        stretch_percentage: stretchPct,
      }),
    });
    setCalcResult(res);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-100">Workouts & Programmes</h1>
          <p className="text-xs text-zinc-400">Custom builder, built-in programmes, overload & band calculator</p>
        </div>
        <Button onClick={() => navigate("/workouts/new")}>
          <Plus className="h-4 w-4" /> New Workout
        </Button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ["workouts", "My Workouts"],
            ["history", "History"],
            ["programmes", "Programmes"],
            ["progression", "Overload"],
            ["calculator", "Band Calculator"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === key ? "bg-emerald-500 text-zinc-950" : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "history" && sessionHistory.data && <RecentExerciseBests sessions={sessionHistory.data} />}

      {tab === "history" && (
        <Card className="space-y-3">
          <h2 className="font-semibold text-zinc-100">Recent Sessions</h2>
          {sessionHistory.isPending && <p role="status" className="text-sm text-zinc-400">Loading workout history…</p>}
          {sessionHistory.isError && (
            <div className="flex flex-wrap items-center gap-2">
              <p role="alert" className="text-sm text-zinc-300">Couldn’t load workout history.</p>
              <Button size="sm" variant="secondary" onClick={() => void sessionHistory.refetch()}>Retry</Button>
            </div>
          )}
          {sessionHistory.isSuccess && sessionHistory.data.length === 0 && (
            <p className="text-sm text-zinc-400">Your logged workout sessions will appear here.</p>
          )}
          {Boolean(sessionHistory.data?.length) && (
            <ul className="divide-y divide-zinc-800">
              {sessionHistory.data?.map((session) => (
                <li key={session.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0 space-y-1">
                    <p className="break-words text-sm font-medium text-zinc-100">{session.workout_name}</p>
                    <p className="text-xs text-zinc-400">
                      <time dateTime={session.started_at}>{new Date(session.started_at).toLocaleDateString()}</time>
                      {" · "}{session.set_logs.length} {session.set_logs.length === 1 ? "set" : "sets"}
                      {session.duration_seconds > 0 && (
                        <>{" · "}{session.duration_seconds < 60 ? "<1" : Math.floor(session.duration_seconds / 60)} min</>
                      )}
                    </p>
                  </div>
                  <Badge tone={session.status === "completed" ? "emerald" : "zinc"}>
                    {SESSION_STATUS_LABELS[session.status] ?? session.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {tab === "workouts" && (
        <div className="space-y-4">
          {activeAssignment?.programme && (
            <Card className="border-emerald-500/30 bg-emerald-950/20 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Badge tone="emerald">Active Programme ({activeAssignment.status})</Badge>
                  <h2 className="text-base font-bold text-zinc-100 mt-1">{activeAssignment.programme.name}</h2>
                  <p className="text-xs text-zinc-400">
                    Week {activeAssignment.current_week} of {activeAssignment.programme.duration_weeks}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      updateAssignmentStatus.mutate({
                        id: activeAssignment.id,
                        status: activeAssignment.status === "paused" ? "active" : "paused",
                      })
                    }
                  >
                    <Pause className="h-3.5 w-3.5" /> {activeAssignment.status === "paused" ? "Resume" : "Pause"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => updateAssignmentStatus.mutate({ id: activeAssignment.id, status: "restart" })}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Restart
                  </Button>
                </div>
              </div>
              {currentPhase?.phase_title && (
                <div className="space-y-2">
                  <label className="flex flex-wrap items-center gap-2 text-sm text-zinc-200">
                    Training week
                    <select
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1.5"
                      value={activeAssignment.current_week}
                      disabled={updateTrainingWeek.isPending}
                      onChange={(event) => updateTrainingWeek.mutate({ id: activeAssignment.id, week: Number(event.target.value) })}
                    >
                      {Array.from({ length: activeAssignment.programme.duration_weeks }, (_, index) => index + 1).map((week) => (
                        <option key={week} value={week}>Week {week}</option>
                      ))}
                    </select>
                  </label>
                  {updateTrainingWeek.isError && <p role="alert" className="text-sm text-rose-400">Couldn’t save the training week. Try again.</p>}
                  <p className="text-sm font-medium text-zinc-100">Month {Math.ceil(activeAssignment.current_week / 4)} · {currentPhase.phase_title}</p>
                  <p className="text-xs text-zinc-300">{currentPhase.progression_note}</p>
                  <p className="text-xs text-zinc-400">Train Monday, Wednesday and Friday or leave a rest day between sessions. Advance the training week when you’re ready.</p>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {currentWeekDays.map((day) => (
                  <div key={day.day_number} className="rounded-xl bg-zinc-900/90 border border-zinc-800 p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-zinc-100">Day {day.day_number}: {day.title}</div>
                      <div className="text-[11px] text-zinc-400">
                        {day.exercises.length} exercises
                        {day.phase_title && day.exercises[0] && ` · ${day.exercises[0].sets} sets · ${day.exercises[0].target_reps} reps`}
                      </div>
                      {day.phase_title && (
                        <details className="mt-1 text-xs text-zinc-300">
                          <summary className="cursor-pointer">Exercises</summary>
                          <ul className="mt-1 space-y-1">
                            {planProgrammeDay(day).map((move) => (
                              <li key={move.exercise_id}>{move.exercise_name} · {move.band_resistance}</li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </div>
                    <Button
                      size="sm"
                      aria-label={`Start ${day.title}`}
                      disabled={Boolean(day.phase_title && activeAssignment.status === "paused")}
                      onClick={async () => {
                        const sess = await apiRequest<{ id: string }>("/sessions/start", {
                          method: "POST",
                          body: JSON.stringify({
                            workout_name: `${activeAssignment.programme?.name} — ${day.title}`,
                            planned_exercises: planProgrammeDay(day),
                          }),
                        });
                        navigate(`/session/${sess.id}`);
                      }}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {workouts.length === 0 ? (
            <EmptyState
              title="No custom workouts yet"
              description="Create your own resistance band or dumbbell workout template, or start a programme day above."
              action={<Button onClick={() => navigate("/workouts/new")}>Create First Workout</Button>}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {workouts.map((w) => (
                <Card key={w.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-zinc-100">{w.name}</h3>
                      <p className="text-xs text-zinc-400">
                        {w.exercises.length} exercises · ~{w.estimated_duration_minutes} min
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => duplicateWorkout.mutate(w.id)} title="Duplicate">
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (window.confirm(`Remove "${w.name}" from My Workouts?`)) {
                            deleteWorkout.mutate(w.id);
                          }
                        }}
                        title="Remove workout"
                        aria-label={`Remove ${w.name}`}
                        className="text-zinc-400 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => navigate(`/workouts/${w.id}/edit`)}>
                        Edit
                      </Button>
                      <Button size="sm" onClick={() => startWorkout(w.id)}>
                        <Play className="h-3.5 w-3.5 fill-current" /> Start
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Popular Sample Workouts */}
          <div className="space-y-3 pt-2">
            <div>
              <h2 className="text-base font-bold text-zinc-100">Popular Sample Workouts</h2>
              <p className="text-xs text-zinc-400">Ready-to-start routines — launch immediately or save to customize</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sampleWorkouts.map((s) => (
                <Card key={s.slug} className="flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="cyan">{s.category}</Badge>
                      <span className="text-[11px] text-zinc-400">
                        {s.exercises.length} exercises · ~{s.estimated_duration_minutes} min
                      </span>
                    </div>
                    <h3 className="font-semibold text-zinc-100">{s.name}</h3>
                    <p className="text-xs text-zinc-400">{s.description}</p>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800/80">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => cloneSample.mutate(s.slug)}
                      disabled={cloneSample.isPending}
                    >
                      <Copy className="h-3.5 w-3.5" /> Save to My Workouts
                    </Button>
                    <Button
                      size="sm"
                      onClick={async () => {
                        const sess = await apiRequest<{ id: string }>("/sessions/start", {
                          method: "POST",
                          body: JSON.stringify({
                            workout_name: s.name,
                            planned_exercises: s.exercises.map((e) => ({
                              exercise_id: e.exercise_id,
                              exercise_name: e.exercise_name,
                              sets: e.sets,
                              target_reps: e.target_reps,
                              rest_seconds: e.rest_seconds,
                              band_resistance: e.band_resistance,
                            })),
                          }),
                        });
                        navigate(`/session/${sess.id}`);
                      }}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" /> Start
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "programmes" && (
        <div className="space-y-4">
          <Card className="space-y-3 border-amber-500/20">
            <h2 className="font-semibold text-zinc-100 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" /> Personalised Programme Generator
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <select value={genGoal} onChange={(e) => setGenGoal(e.target.value)} className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100">
                <option value="weight_gain">Weight Gain</option>
                <option value="muscle_gain">Muscle Gain</option>
                <option value="general_strength">General Strength</option>
                <option value="muscle_endurance">Endurance</option>
              </select>
              <select value={genLevel} onChange={(e) => setGenLevel(e.target.value)} className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100">
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
              <select value={genDays} onChange={(e) => setGenDays(Number(e.target.value))} className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100">
                <option value={3}>3 days / week</option>
                <option value={4}>4 days / week</option>
                <option value={5}>5 days / week</option>
              </select>
              <select value={genMinutes} onChange={(e) => setGenMinutes(Number(e.target.value))} className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100">
                <option value={30}>30 min / session</option>
                <option value={45}>45 min / session</option>
                <option value={60}>60 min / session</option>
              </select>
            </div>
            <Button onClick={() => generateProg.mutate()} disabled={generateProg.isPending}>
              {generateProg.isPending ? "Generating..." : "Generate Recovery-Aware Programme"}
            </Button>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {programmes.map((p) => (
              <Card key={p.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-zinc-100">{p.name}</h3>
                      <Badge tone={p.is_built_in ? "zinc" : "emerald"}>{p.is_built_in ? "Built-in" : "Custom"}</Badge>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">{p.description}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="amber">{p.days_per_week}d/week</Badge>
                  <Badge tone="cyan">{p.duration_weeks} weeks</Badge>
                  <Badge tone="zinc">{p.experience_level}</Badge>
                </div>
                <Button size="sm" onClick={() => assignProg.mutate(p.id)}>
                  Activate Programme
                </Button>
                {p.schedule.some((day) => day.phase_title) && (
                  <ol className="space-y-2 text-xs text-zinc-300">
                    {p.schedule.filter((day) => day.day_number === 1 && day.phase_title).map((day) => (
                      <li key={day.start_week}>
                        <strong>Weeks {day.start_week}–{day.end_week} · {day.phase_title}</strong>
                        <p>{day.progression_note}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === "progression" && (
        <div className="space-y-3">
          {recommendations.length === 0 ? (
            <EmptyState
              icon={<TrendingUp className="h-8 w-8" />}
              title="No progression recommendations yet"
              description="Complete at least one guided workout session to receive double-progression overload insights."
            />
          ) : (
            recommendations.map((rec) => (
              <Card key={rec.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-zinc-100">{rec.exercise_name}</h3>
                  <Badge tone={rec.status === "accepted" ? "emerald" : rec.status === "rejected" ? "rose" : "amber"}>
                    {rec.status}
                  </Badge>
                </div>
                <p className="text-sm text-emerald-300 font-medium">{rec.suggested_change}</p>
                <p className="text-xs text-zinc-400">{rec.reason}</p>
                {rec.status === "pending" && (
                  <div className="flex gap-2 pt-1">
                    <Button size="sm" onClick={() => respondRec.mutate({ id: rec.id, status: "accepted" })}>
                      <Check className="h-3.5 w-3.5" /> Accept
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => respondRec.mutate({ id: rec.id, status: "rejected" })}>
                      <X className="h-3.5 w-3.5" /> Dismiss
                    </Button>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      )}

      {tab === "calculator" && (
        <Card className="space-y-4 max-w-xl">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-emerald-400" />
            <h2 className="font-semibold text-zinc-100">Resistance Band Tension Calculator</h2>
          </div>
          <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
            Note: Band colour does not represent a universal resistance standard. Enter your manufacturer&apos;s printed min–max kg range.
          </p>
          <form onSubmit={calculateBand} className="space-y-3 text-sm">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Band Label</label>
              <input value={bandName} onChange={(e) => setBandName(e.target.value)} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Min (kg)</label>
                <input type="number" step="0.5" value={minKg} onChange={(e) => setMinKg(Number(e.target.value))} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Max (kg)</label>
                <input type="number" step="0.5" value={maxKg} onChange={(e) => setMaxKg(Number(e.target.value))} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Stretch (%)</label>
                <input type="number" min="0" max="250" value={stretchPct} onChange={(e) => setStretchPct(Number(e.target.value))} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
              </div>
            </div>
            <Button type="submit">Calculate Estimated Resistance</Button>
          </form>
          {calcResult && (
            <div className="rounded-xl bg-zinc-900 border border-emerald-500/30 p-4 space-y-1">
              <div className="text-xs text-zinc-400">Estimated Resistance at {stretchPct}% Stretch</div>
              <div className="text-2xl font-bold text-emerald-400 tabular-nums">{calcResult.estimated_total_kg} kg</div>
              <p className="text-[11px] text-zinc-500">{calcResult.disclaimer}</p>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};
