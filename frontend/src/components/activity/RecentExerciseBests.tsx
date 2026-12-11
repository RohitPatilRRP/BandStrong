import { Card } from "@/components/ui/Primitives";
import type { WorkoutSession } from "@/types/api";

type ExerciseBest = {
  name: string;
  reps: number;
  resistanceKg: number | null;
};

export function RecentExerciseBests({ sessions }: { sessions: WorkoutSession[] }) {
  const bests = new Map<string, ExerciseBest>();
  for (const session of sessions) {
    if (session.status !== "completed") continue;
    const names = new Map(session.planned_exercises.map((exercise) => [exercise.exercise_id, exercise.exercise_name]));
    for (const set of session.set_logs) {
      const best = bests.get(set.exercise_id) ?? {
        name: names.get(set.exercise_id) ?? set.exercise_id.replace(/^ex-/, "").replace(/-/g, " "),
        reps: 0,
        resistanceKg: null,
      };
      best.reps = Math.max(best.reps, set.reps_completed);
      if (set.resistance_kg_est !== null && set.resistance_kg_est > 0) {
        best.resistanceKg = Math.max(best.resistanceKg ?? 0, set.resistance_kg_est);
      }
      bests.set(set.exercise_id, best);
    }
  }
  if (!bests.size) return null;

  return (
    <Card className="space-y-2">
      <h2 className="font-semibold text-zinc-100">Recent exercise bests</h2>
      <p className="text-xs text-zinc-400">Highest reps and highest estimated resistance per set from completed sessions in your recent history.</p>
      <ul className="grid gap-x-5 sm:grid-cols-2">
        {[...bests.entries()].sort(([, left], [, right]) => left.name.localeCompare(right.name)).map(([id, best]) => (
          <li key={id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-zinc-800 py-2 text-sm">
            <span className="font-medium text-zinc-100">{best.name}</span>
            <span className="flex gap-2 text-xs tabular-nums text-zinc-400">
              <span>{best.reps} reps</span>
              {best.resistanceKg !== null && <span>{best.resistanceKg} kg estimated</span>}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
