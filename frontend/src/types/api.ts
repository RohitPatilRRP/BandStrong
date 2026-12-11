export interface UserProfile {
  id: string;
  user_id: string;
  age: number | null;
  sex: string | null;
  height_cm: number | null;
  current_weight_kg: number | null;
  target_weight_kg: number | null;
  primary_goal: string;
  experience_level: string;
  activity_level: string;
  training_days_per_week: number;
  preferred_session_minutes: number;
  dietary_preference: string;
  food_allergies: string[];
  food_restrictions: string[];
  available_equipment: string[];
}

export interface UserSettings {
  id: string;
  user_id: string;
  unit_weight: string;
  unit_length: string;
  timezone: string;
  voice_guidance_enabled: boolean;
  voice_rate: number;
  voice_name: string | null;
  sound_effects_enabled: boolean;
  sound_volume: number;
  default_rest_seconds: number;
}

export interface MuscleGroupSummary {
  id: string;
  slug: string;
  name: string;
  body_region: string;
  svg_view: string;
  primary_muscles: string[];
  secondary_muscles: string[];
  recommended_weekly_frequency: string;
  recommended_weekly_sets: string;
  recovery_hours: number;
  recovery_info: string;
  description: string;
  exercise_count: number;
  available_equipment: string[];
  difficulty_distribution: Record<string, number>;
}

export interface ExerciseMuscleActivation {
  muscle_group_id: string;
  muscle_name: string;
  activation_level: "primary" | "secondary" | "stabilising";
}

export interface Exercise {
  id: string;
  slug: string;
  name: string;
  category: string;
  difficulty: string;
  primary_muscle_group_id: string;
  equipment: string[];
  goal_tags: string[];
  starting_position: string;
  steps: string[];
  breathing: string;
  tempo: string;
  recommended_reps: string;
  recommended_sets: number;
  rest_seconds: number;
  common_mistakes: string[];
  safety_instructions: string;
  easier_variation: string | null;
  harder_variation: string | null;
  related_exercise_slugs: string[];
  illustration_key: string;
  video_url: string | null;
  muscle_activations: ExerciseMuscleActivation[];
  is_favourite: boolean;
}

export interface WorkoutExercise {
  id?: string;
  exercise_id: string;
  order_index: number;
  sets: number;
  target_reps: string;
  rest_seconds: number;
  tempo: string;
  band_resistance?: string | null;
  notes?: string | null;
}

export interface Workout {
  id: string;
  name: string;
  description: string | null;
  is_template: boolean;
  scheduled_day: string | null;
  estimated_duration_minutes: number;
  exercises: WorkoutExercise[];
}

export interface PlannedExercise {
  exercise_id: string;
  exercise_name: string;
  sets: number;
  target_reps: string;
  rest_seconds: number;
  tempo?: string;
  band_resistance?: string | null;
}

export interface WorkoutSetLog {
  id: string;
  session_id: string;
  exercise_id: string;
  client_set_id: string;
  set_number: number;
  reps_completed: number;
  resistance_label: string | null;
  resistance_kg_est: number | null;
  rpe: number | null;
  logged_at: string;
}

export interface WorkoutSession {
  id: string;
  workout_id: string | null;
  workout_name: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  duration_seconds: number;
  planned_exercises: PlannedExercise[];
  set_logs: WorkoutSetLog[];
}

export interface TrainingProgramme {
  id: string;
  slug: string;
  name: string;
  description: string;
  goal: string;
  experience_level: string;
  duration_weeks: number;
  days_per_week: number;
  session_minutes: number;
  equipment_required: string[];
  schedule: Array<{
    day_number: number;
    title: string;
    start_week?: number;
    end_week?: number;
    phase_title?: string;
    progression_note?: string;
    target_muscle_groups: string[];
    exercises: Array<{
      exercise_id: string;
      slug: string;
      name?: string;
      sets: number;
      target_reps: string;
      rest_seconds: number;
      band_resistance?: string;
    }>;
  }>;
  is_built_in: boolean;
}

export interface ProgrammeAssignment {
  id: string;
  programme_id: string;
  status: string;
  current_week: number;
  completed_workouts_count: number;
  total_planned_workouts: number;
  programme: TrainingProgramme | null;
}

export interface FoodItem {
  id: string;
  name: string;
  category: string;
  region: string;
  dietary_type: string;
  serving_unit: string;
  serving_quantity: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number;
  source: string;
  data_confidence: string;
  is_custom: boolean;
}

export interface NutritionTarget {
  id: string;
  estimated_bmr: number;
  estimated_tdee: number;
  calorie_surplus: number;
  daily_calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  protein_g_per_kg: number;
  estimation_method: string;
}

export interface DailyNutritionSummary {
  log_date: string;
  total_calories: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
  total_fibre_g: number;
  target: NutritionTarget | null;
  logs: Array<{
    id: string;
    log_date: string;
    meal_slot: string;
    food_id: string | null;
    food_name: string;
    servings: number;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    fibre_g: number;
  }>;
}

export interface HabitItem {
  id: string;
  name: string;
  category: string;
  target_label: string | null;
  completed: boolean;
  value_note?: string | null;
}

export interface ReminderItem {
  id: string;
  reminder_type: string;
  title: string;
  time_hhmm: string;
  repeat_frequency: string;
  is_active: boolean;
  snoozed_until: string | null;
  last_completed_at: string | null;
}

export interface EducationArticle {
  id: string;
  slug: string;
  category: string;
  title: string;
  description: string;
  difficulty: string;
  reading_time_minutes: number;
  is_beginner_path: boolean;
  content_markdown: string;
  references: string[];
  related_exercise_slugs: string[];
}
