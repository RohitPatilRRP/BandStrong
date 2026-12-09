import { ARCHETYPES, type ExerciseAnimationSpec } from "./exerciseAnimationsBase";
import { SLUG_OVERRIDES } from "./exerciseAnimationsOverrides";

export * from "./exerciseAnimationsBase";

export function getAnimationSpec(illustrationKey: string, exerciseSlug?: string): ExerciseAnimationSpec {
  if (exerciseSlug && SLUG_OVERRIDES[exerciseSlug]) {
    return SLUG_OVERRIDES[exerciseSlug];
  }
  if (exerciseSlug?.includes("dumbbell")) {
    const base = ARCHETYPES[illustrationKey] || ARCHETYPES["chest-press"];
    return { ...base, equipment: "dumbbell", bandMode: "none" };
  }
  return ARCHETYPES[illustrationKey] || ARCHETYPES["chest-press"];
}
