import type { TrainingProgramme } from "@/types/api";

type ProgrammeDay = TrainingProgramme["schedule"][number];

export function programmeDaysForWeek(programme: TrainingProgramme, week: number): ProgrammeDay[] {
  return programme.schedule.filter((day) => (day.start_week ?? 1) <= week && week <= (day.end_week ?? programme.duration_weeks));
}

export function planProgrammeDay(day: ProgrammeDay) {
  return day.exercises.map((exercise) => ({
    exercise_id: exercise.exercise_id,
    exercise_name: exercise.name || exercise.slug.replace(/-/g, " "),
    sets: exercise.sets,
    target_reps: exercise.target_reps,
    rest_seconds: exercise.rest_seconds,
    band_resistance: exercise.band_resistance,
  }));
}
