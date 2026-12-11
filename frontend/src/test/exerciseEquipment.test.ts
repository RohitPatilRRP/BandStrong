import { expect, it } from "vitest";
import { matchesEquipment, recommendedForProfile, startingResistance } from "@/lib/exerciseEquipment";

const press = {
  slug: "band-chest-press",
  equipment: ["tube_band_handles", "door_anchor"],
  difficulty: "beginner",
  goal_tags: ["muscle_gain"],
};

it("distinguishes kit-compatible exercises, loop bands and dumbbells", () => {
  expect(matchesEquipment(press, "fashnex_tube_kit")).toBe(true);
  expect(matchesEquipment({ ...press, slug: "band-assisted-chin-up-or-inverted-row" }, "fashnex_tube_kit")).toBe(false);
  const loop = { ...press, equipment: ["resistance_loop_band"] };
  expect(matchesEquipment(loop, "resistance_bands")).toBe(true);
  expect(matchesEquipment(loop, "fashnex_tube_kit")).toBe(false);
  expect(matchesEquipment(press, "dumbbells")).toBe(false);
});

it("uses goal and experience to recommend exercises and suggests a light trial load", () => {
  const profile = { experience_level: "beginner", primary_goal: "muscle_gain" };
  expect(recommendedForProfile(press, profile)).toBe(true);
  expect(recommendedForProfile({ ...press, difficulty: "advanced" }, profile)).toBe(false);
  expect(recommendedForProfile(press, { ...profile, primary_goal: "muscle_endurance" })).toBe(false);
  expect(startingResistance("fashnex_tube_kit", profile.experience_level)?.label).toBe("Fashnex Yellow");
  expect(startingResistance("dumbbells", profile.experience_level)?.label).toBe("Light dumbbells");
});
