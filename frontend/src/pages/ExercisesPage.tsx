import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, Play, Search, X } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { FASHNEX_COLORS, FASHNEX_KIT, RESISTANCE_BANDS, matchesEquipment, recommendedForProfile, startingResistance } from "@/lib/exerciseEquipment";
import { cacheItems, getCachedItems } from "@/lib/offlineDb";
import { AnatomicalMuscleMap } from "@/components/anatomy/AnatomicalMuscleMap";
import { ExerciseIllustration } from "@/components/anatomy/ExerciseIllustration";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import type { Exercise, MuscleGroupSummary, UserProfile } from "@/types/api";

export const ExercisesPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [equipmentFilter, setEquipmentFilter] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("");
  const [favouritesOnly, setFavouritesOnly] = useState(false);
  const [recommendedOnly, setRecommendedOnly] = useState(false);
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: () => apiRequest<UserProfile>("/profile"),
  });

  const { data: muscleGroups = [] } = useQuery({
    queryKey: ["muscle-groups"],
    queryFn: async () => {
      try {
        const res = await apiRequest<MuscleGroupSummary[]>("/muscles/groups");
        void cacheItems("muscleGroups", res as unknown as Array<Record<string, unknown>>);
        return res;
      } catch {
        return getCachedItems<MuscleGroupSummary>("muscleGroups");
      }
    },
  });

  const { data: catalog = [] } = useQuery({
    queryKey: ["exercises", selectedMuscle, search, equipmentFilter, difficultyFilter, favouritesOnly],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedMuscle) params.set("muscle_group", selectedMuscle);
      if (search.trim()) params.set("search", search.trim());
      if (equipmentFilter && equipmentFilter !== FASHNEX_KIT && equipmentFilter !== RESISTANCE_BANDS) {
        params.set("equipment", equipmentFilter);
      }
      if (difficultyFilter) params.set("difficulty", difficultyFilter);
      if (favouritesOnly) params.set("favourites_only", "true");
      try {
        const res = await apiRequest<Exercise[]>(`/exercises?${params.toString()}`);
        if (!selectedMuscle && !search && !equipmentFilter && !difficultyFilter && !favouritesOnly) {
          void cacheItems("exercises", res as unknown as Array<Record<string, unknown>>);
        }
        return res;
      } catch {
        const cached = await getCachedItems<Exercise>("exercises");
        return cached.filter((e) => {
          if (selectedMuscle && e.primary_muscle_group_id !== `mg-${selectedMuscle}`) return false;
          if (search && !e.name.toLowerCase().includes(search.toLowerCase())) return false;
          if (difficultyFilter && e.difficulty !== difficultyFilter) return false;
          if (favouritesOnly && !e.is_favourite) return false;
          return true;
        });
      }
    },
  });

  const isRecommended = (exercise: Exercise) => Boolean(profile &&
    recommendedForProfile(exercise, profile) &&
    (equipmentFilter || profile.available_equipment.some((equipment) => matchesEquipment(exercise, equipment))));
  const exercises = catalog.filter((exercise) =>
    matchesEquipment(exercise, equipmentFilter) && (!recommendedOnly || isRecommended(exercise)));

  const resistanceFor = (exercise: Exercise) => {
    const equipment = equipmentFilter || (
      profile?.available_equipment.includes(FASHNEX_KIT) && matchesEquipment(exercise, FASHNEX_KIT) ? FASHNEX_KIT :
      exercise.equipment.includes("dumbbells") ? "dumbbells" :
      matchesEquipment(exercise, RESISTANCE_BANDS) ? RESISTANCE_BANDS : ""
    );
    return startingResistance(equipment, profile?.experience_level);
  };

  const toggleFav = useMutation({
    mutationFn: async (ex: Exercise) => {
      if (ex.is_favourite) {
        return apiRequest(`/exercises/${ex.id}/favourite`, { method: "DELETE" });
      }
      return apiRequest(`/exercises/${ex.id}/favourite`, { method: "POST" });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["exercises"] });
    },
  });

  useEffect(() => {
    if (activeExercise) {
      const updated = exercises.find((e) => e.id === activeExercise.id);
      if (updated) setActiveExercise(updated);
    }
  }, [exercises, activeExercise]);

  const selectedGroup = muscleGroups.find((g) => g.slug === selectedMuscle);

  const startSingleExercise = async (ex: Exercise) => {
    const sess = await apiRequest<{ id: string }>("/sessions/start", {
      method: "POST",
      body: JSON.stringify({
        workout_name: ex.name,
        planned_exercises: [
          {
            exercise_id: ex.id,
            exercise_name: ex.name,
            sets: ex.recommended_sets,
            target_reps: ex.recommended_reps,
            rest_seconds: ex.rest_seconds,
            tempo: ex.tempo,
          band_resistance: resistanceFor(ex)?.label,
          },
        ],
      }),
    });
    navigate(`/session/${sess.id}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-100">Exercise Library & Anatomy</h1>
          <p className="text-xs text-zinc-400">11 muscle groups · {exercises.length} exercises shown</p>
        </div>
        {selectedMuscle && (
          <Button variant="secondary" size="sm" onClick={() => setSelectedMuscle(null)}>
            Clear muscle filter ({selectedGroup?.name})
          </Button>
        )}
      </div>

      {/* Anatomical Muscle Map + Muscle Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-5 flex flex-col items-center">
          <AnatomicalMuscleMap
            selectedSlug={selectedMuscle}
            onSelectMuscle={(slug) => setSelectedMuscle((prev) => (prev === slug ? null : slug))}
          />
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {muscleGroups.map((g) => (
              <button
                key={g.id}
                onClick={() => setSelectedMuscle((prev) => (prev === g.slug ? null : g.slug))}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                  selectedMuscle === g.slug
                    ? "bg-emerald-500 text-zinc-950 border-emerald-400 font-semibold"
                    : "bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700"
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-7 space-y-3">
          {selectedGroup ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-zinc-100">{selectedGroup.name}</h2>
                <Badge tone="emerald">{selectedGroup.exercise_count} exercises</Badge>
              </div>
              <p className="text-xs text-zinc-300">{selectedGroup.description}</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-zinc-900 p-2.5 border border-zinc-800">
                  <span className="text-zinc-400 block">Weekly Frequency</span>
                  <span className="font-semibold text-zinc-100">{selectedGroup.recommended_weekly_frequency}</span>
                </div>
                <div className="rounded-xl bg-zinc-900 p-2.5 border border-zinc-800">
                  <span className="text-zinc-400 block">Weekly Volume</span>
                  <span className="font-semibold text-zinc-100">{selectedGroup.recommended_weekly_sets}</span>
                </div>
              </div>
              <div className="text-xs space-y-1">
                <div>
                  <span className="text-zinc-400">Primary muscles: </span>
                  <span className="text-zinc-200">{selectedGroup.primary_muscles.join(", ")}</span>
                </div>
                <div>
                  <span className="text-zinc-400">Secondary muscles: </span>
                  <span className="text-zinc-300">{selectedGroup.secondary_muscles.join(", ")}</span>
                </div>
                <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/20 p-2.5 text-cyan-200 mt-2">
                  Recovery ({selectedGroup.recovery_hours}h): {selectedGroup.recovery_info}
                </div>
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col justify-center space-y-2 text-sm text-zinc-400">
              <p className="font-semibold text-zinc-200">Tap any muscle on the Front or Back Anatomy map</p>
              <p className="text-xs">
                Inspect primary & secondary muscles, weekly volume targets, recovery windows, and filter the 66-exercise library instantly.
              </p>
            </div>
          )}
        </Card>
      </div>

      {/* Search & Filters */}
      <Card className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exercises..."
            className="w-full rounded-xl bg-zinc-900 border border-zinc-800 pl-9 pr-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
        </div>
        <select
          aria-label="Exercise equipment"
          value={equipmentFilter}
          onChange={(e) => setEquipmentFilter(e.target.value)}
          className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-zinc-100"
        >
          <option value="">All Equipment</option>
          <option value={RESISTANCE_BANDS}>Resistance Bands</option>
          <option value={FASHNEX_KIT}>Fashnex 100 lb Tube Kit</option>
          <option value="resistance_loop_band">Loop Band</option>
          <option value="long_resistance_band">Long Band</option>
          <option value="tube_band_handles">Tube Band w/ Handles</option>
          <option value="door_anchor">Door Anchor</option>
          <option value="dumbbells">Dumbbells</option>
          <option value="bodyweight">Bodyweight</option>
        </select>
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-zinc-100"
        >
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
        <Button
          variant={favouritesOnly ? "primary" : "secondary"}
          size="sm"
          onClick={() => setFavouritesOnly((v) => !v)}
        >
          <Heart className="h-4 w-4" /> Favourites
        </Button>
        <Button
          variant={recommendedOnly ? "primary" : "secondary"}
          size="sm"
          aria-pressed={recommendedOnly}
          onClick={() => setRecommendedOnly((value) => !value)}
          disabled={!profile}
        >
          For My Profile
        </Button>
      </Card>

      {equipmentFilter === FASHNEX_KIT && (
        <Card className="space-y-1 text-sm">
          <h2 className="font-semibold text-zinc-100">Fashnex 100 lb Tube Kit</h2>
          <p className="text-zinc-400">Lightest to heaviest · {FASHNEX_COLORS.join(" → ")}</p>
          <p className="text-zinc-400">The 100 lb rating is for the set. Follow the markings and setup instructions supplied with your tubes.</p>
        </Card>
      )}

      {exercises.length === 0 && <p className="text-sm text-zinc-400">No exercises match these filters.</p>}

      {/* Exercise Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {exercises.map((ex) => (
          <Card key={ex.id} onClick={() => setActiveExercise(ex)} className="flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <ExerciseIllustration illustrationKey={ex.illustration_key} exerciseSlug={ex.slug} className="w-full h-32" />
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-sm text-zinc-100 leading-snug">{ex.name}</h3>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFav.mutate(ex);
                  }}
                  aria-label="Toggle favourite"
                  className="text-zinc-400 hover:text-rose-400 p-1"
                >
                  <Heart className={`h-4 w-4 ${ex.is_favourite ? "fill-rose-500 text-rose-500" : ""}`} />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="emerald">{ex.primary_muscle_group_id.replace("mg-", "")}</Badge>
                <Badge tone="zinc">{ex.difficulty}</Badge>
                <Badge tone="amber">{ex.recommended_sets}×{ex.recommended_reps}</Badge>
                {isRecommended(ex) && <Badge tone="cyan">Profile match</Badge>}
                {equipmentFilter && resistanceFor(ex) && <Badge tone="zinc">{resistanceFor(ex)?.label}</Badge>}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Exercise Detail Modal */}
      {activeExercise && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-brand-surface border border-brand-border rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-zinc-100">{activeExercise.name}</h2>
                <p className="text-xs text-zinc-400 capitalize mt-0.5">
                  {activeExercise.category} · {activeExercise.difficulty} · Tempo {activeExercise.tempo}
                </p>
              </div>
              <button onClick={() => setActiveExercise(null)} className="p-2 rounded-xl bg-zinc-900 text-zinc-400 hover:text-zinc-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <ExerciseIllustration illustrationKey={activeExercise.illustration_key} exerciseSlug={activeExercise.slug} className="w-full h-48" interactive />

            {resistanceFor(activeExercise) && (
              <div className="space-y-1 text-sm">
                <h3 className="font-semibold text-zinc-100">Starting resistance</h3>
                <p className="text-zinc-400">{resistanceFor(activeExercise)?.instruction}</p>
                {activeExercise.equipment.includes("door_anchor") && equipmentFilter === FASHNEX_KIT && (
                  <p className="text-zinc-400">This setup uses the kit’s door anchor. Follow the kit instructions and check the anchor before applying tension.</p>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Muscle Activation</h4>
              <div className="flex flex-wrap gap-1.5">
                {activeExercise.muscle_activations.map((m, idx) => (
                  <Badge
                    key={idx}
                    tone={m.activation_level === "primary" ? "emerald" : m.activation_level === "secondary" ? "amber" : "cyan"}
                  >
                    {m.activation_level}: {m.muscle_name}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 text-xs space-y-1">
              <div className="font-semibold text-zinc-200">Starting Position</div>
              <p className="text-zinc-400">{activeExercise.starting_position}</p>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Step-by-Step Execution</h4>
              <ol className="space-y-1.5 text-xs text-zinc-300 list-decimal list-inside">
                {activeExercise.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3">
                <div className="font-semibold text-emerald-400 mb-1">Breathing & Prescription</div>
                <p className="text-zinc-300">{activeExercise.breathing}</p>
                <p className="text-zinc-400 mt-1">
                  {activeExercise.recommended_sets} sets × {activeExercise.recommended_reps} · Rest {activeExercise.rest_seconds}s
                </p>
              </div>
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3">
                <div className="font-semibold text-rose-400 mb-1">Common Mistakes & Safety</div>
                <ul className="list-disc list-inside text-zinc-300 space-y-0.5">
                  {activeExercise.common_mistakes.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
                <p className="text-zinc-400 mt-1">{activeExercise.safety_instructions}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800">
              <div className="text-xs text-zinc-400">
                {activeExercise.easier_variation && <span>Easier: {activeExercise.easier_variation} · </span>}
                {activeExercise.harder_variation && <span>Harder: {activeExercise.harder_variation}</span>}
              </div>
              <Button onClick={() => startSingleExercise(activeExercise)}>
                <Play className="h-4 w-4 fill-current" /> Start Exercise
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
