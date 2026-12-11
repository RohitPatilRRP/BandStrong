import type { Exercise, UserProfile } from "@/types/api";

export const FASHNEX_KIT = "fashnex_tube_kit";
export const RESISTANCE_BANDS = "resistance_bands";
export const FASHNEX_COLORS = ["Yellow", "Green", "Red", "Blue", "Black"];

const BAND_EQUIPMENT = ["tube_band_handles", "long_resistance_band", "resistance_loop_band"];
const EXPERIENCE = ["beginner", "intermediate", "advanced"];

export function matchesEquipment(exercise: Pick<Exercise, "slug" | "equipment">, equipment: string): boolean {
  if (!equipment) return true;
  if (equipment === FASHNEX_KIT) {
    return exercise.equipment.includes("tube_band_handles") && exercise.slug !== "band-assisted-chin-up-or-inverted-row";
  }
  if (equipment === RESISTANCE_BANDS) return BAND_EQUIPMENT.some((band) => exercise.equipment.includes(band));
  return exercise.equipment.includes(equipment);
}

export function recommendedForProfile(
  exercise: Pick<Exercise, "difficulty" | "goal_tags">,
  profile: Pick<UserProfile, "experience_level" | "primary_goal">,
): boolean {
  const difficulty = EXPERIENCE.indexOf(exercise.difficulty);
  const experience = Math.max(0, EXPERIENCE.indexOf(profile.experience_level));
  return difficulty >= 0 && difficulty <= experience && exercise.goal_tags.includes(profile.primary_goal);
}

export function startingResistance(equipment: string, experience?: string) {
  const repsInReserve = experience === "intermediate" || experience === "advanced" ? "2–3" : "3–4";
  const effort = `Choose a load that leaves about ${repsInReserve} controlled reps in reserve at the end of your target set.`;
  if (equipment === FASHNEX_KIT) return { label: "Fashnex Yellow", instruction: `Try one Yellow tube first. ${effort} If it feels too easy, test the next single tube.` };
  if (equipment === "dumbbells") return { label: "Light dumbbells", instruction: `Try the lightest dumbbell you can control for this movement. ${effort}` };
  if (equipment === RESISTANCE_BANDS || BAND_EQUIPMENT.includes(equipment)) {
    return { label: "Light band", instruction: `Try the lightest compatible band. ${effort}` };
  }
  return undefined;
}
