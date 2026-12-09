import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Primitives";
import type { Exercise, Workout, WorkoutExercise } from "@/types/api";

export const WorkoutBuilderPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [items, setItems] = useState<WorkoutExercise[]>([]);
  const [selectedExId, setSelectedExId] = useState("ex-band-chest-press");
  const [error, setError] = useState<string | null>(null);

  const { data: exercises = [] } = useQuery({
    queryKey: ["exercises-all"],
    queryFn: () => apiRequest<Exercise[]>("/exercises"),
  });

  const { data: existing } = useQuery({
    queryKey: ["workout", id],
    queryFn: () => apiRequest<Workout>(`/workouts/${id}`),
    enabled: isEditing,
  });

  useEffect(() => {
    if (existing) {
      setName(existing.name);
      setDescription(existing.description || "");
      setItems(existing.exercises);
    }
  }, [existing]);

  const addExercise = () => {
    setItems((prev) => [
      ...prev,
      {
        exercise_id: selectedExId,
        order_index: prev.length,
        sets: 3,
        target_reps: "10-12",
        rest_seconds: 60,
        tempo: "2-1-2-0",
        band_resistance: "",
      },
    ]);
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next.map((it, idx) => ({ ...it, order_index: idx })));
  };

  const estimatedMinutes = Math.max(
    5,
    Math.round(items.reduce((acc, it) => acc + it.sets * (40 + it.rest_seconds), 0) / 60)
  );

  const saveWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError("Workout name must be at least 2 characters.");
      return;
    }
    if (items.length === 0) {
      setError("Add at least one exercise.");
      return;
    }
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        is_template: true,
        exercises: items.map((it, idx) => ({ ...it, order_index: idx })),
      };
      if (isEditing) {
        await apiRequest(`/workouts/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      } else {
        await apiRequest("/workouts", { method: "POST", body: JSON.stringify(payload) });
      }
      navigate("/workouts");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save workout");
    }
  };

  const exNameMap = new Map(exercises.map((e) => [e.id, e.name]));

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-100">
            {isEditing ? "Edit Workout" : "Custom Workout Builder"}
          </h1>
          <p className="text-xs text-zinc-400">Estimated duration: ~{estimatedMinutes} min</p>
        </div>
        <Button variant="ghost" onClick={() => navigate("/workouts")}>
          Cancel
        </Button>
      </div>

      <form onSubmit={saveWorkout} className="space-y-4">
        <Card className="space-y-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Workout Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Upper Body Band Hypertrophy"
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 text-sm text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Notes (optional)</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Focus on 2-second eccentrics"
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 text-sm text-zinc-100"
            />
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={selectedExId}
              onChange={(e) => setSelectedExId(e.target.value)}
              className="flex-1 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2.5 text-sm text-zinc-100"
            >
              {exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.primary_muscle_group_id.replace("mg-", "")})
                </option>
              ))}
            </select>
            <Button type="button" onClick={addExercise}>
              <Plus className="h-4 w-4" /> Add Exercise
            </Button>
          </div>

          <div className="space-y-2.5">
            {items.map((item, idx) => (
              <div key={idx} className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-zinc-100">
                    {idx + 1}. {exNameMap.get(item.exercise_id) || item.exercise_id}
                  </span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveItem(idx, -1)} className="p-1.5 text-zinc-400 hover:text-zinc-100">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => moveItem(idx, 1)} className="p-1.5 text-zinc-400 hover:text-zinc-100">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div>
                    <label className="text-zinc-400 block mb-1">Sets</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={item.sets}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, sets: Number(e.target.value) } : p))
                        )
                      }
                      className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-400 block mb-1">Reps</label>
                    <input
                      value={item.target_reps}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, target_reps: e.target.value } : p))
                        )
                      }
                      className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-400 block mb-1">Rest (s)</label>
                    <input
                      type="number"
                      min={10}
                      max={300}
                      value={item.rest_seconds}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, rest_seconds: Number(e.target.value) } : p))
                        )
                      }
                      className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-400 block mb-1">Band / Load</label>
                    <input
                      placeholder="e.g., Red Band"
                      value={item.band_resistance || ""}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, band_resistance: e.target.value } : p))
                        )
                      }
                      className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-zinc-100"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <Button type="submit" size="lg" className="w-full">
          <Save className="h-4 w-4" /> Save Workout
        </Button>
      </form>
    </div>
  );
};
