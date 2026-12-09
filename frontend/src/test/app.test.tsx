import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AnatomicalMuscleMap } from "@/components/anatomy/AnatomicalMuscleMap";
import { ExerciseIllustration } from "@/components/anatomy/ExerciseIllustration";
import { getAnimationSpec } from "@/components/anatomy/exerciseAnimations";
import { AuthPage } from "@/pages/AuthPage";
import { AuthProvider } from "@/context/AuthContext";

describe("BANDSTRONG UI Components", () => {
  it("renders front and back anatomical muscle maps and selects muscles", () => {
    const onSelect = vi.fn();
    render(<AnatomicalMuscleMap selectedSlug={null} onSelectMuscle={onSelect} />);

    // Front view has Chest (left & right pecs)
    const chestBtn = screen.getAllByRole("button", { name: "Select Chest" })[0];
    fireEvent.click(chestBtn);
    expect(onSelect).toHaveBeenCalledWith("chest");

    // Switch to Back view
    fireEvent.click(screen.getByText("Back Anatomy"));
    const glutesBtn = screen.getAllByRole("button", { name: "Select Glutes" })[0];
    fireEvent.click(glutesBtn);
    expect(onSelect).toHaveBeenCalledWith("glutes");
  });

  it("auto-switches anatomy view when selectedSlug changes from capsules", () => {
    const onSelect = vi.fn();
    const { rerender } = render(<AnatomicalMuscleMap selectedSlug={null} onSelectMuscle={onSelect} />);
    expect(screen.getByLabelText("Front anatomical muscle map")).toBeInTheDocument();

    rerender(<AnatomicalMuscleMap selectedSlug="back" onSelectMuscle={onSelect} />);
    expect(screen.getByLabelText("Back anatomical muscle map")).toBeInTheDocument();

    rerender(<AnatomicalMuscleMap selectedSlug="chest" onSelectMuscle={onSelect} />);
    expect(screen.getByLabelText("Front anatomical muscle map")).toBeInTheDocument();
  });

  it("renders animated exercise illustration with interactive controls", () => {
    render(<ExerciseIllustration illustrationKey="chest-press" exerciseSlug="band-chest-press" interactive />);
    expect(screen.getByRole("img", { name: "Exercise illustration: chest-press" })).toBeInTheDocument();
    expect(screen.getByText("Pause")).toBeInTheDocument();
    fireEvent.click(screen.getByText("1× Normal"));
    expect(screen.getByText("0.5× Slow-Mo")).toBeInTheDocument();
  });

  it("validates slug-specific animation specs match exercise biomechanics", () => {
    expect(getAnimationSpec("chest-press", "dumbbell-floor-press").startPose.head.y).toBeGreaterThan(130);
    expect(getAnimationSpec("core-crunch", "lying-leg-raise").endPose.footL.y).toBeLessThan(90);
    expect(getAnimationSpec("forearms", "dumbbell-farmer-carry").view).toBe("front");
    expect(getAnimationSpec("glute-bridge", "lying-band-leg-curl").targetZone).toBe("hamstrings");
    expect(getAnimationSpec("squat", "seated-band-leg-extension").prop).toBe("chair");
    expect(getAnimationSpec("tricep-pushdown", "bench-dip").prop).toBe("chair");
  });

  it("renders AuthPage with Sign In and Create Account toggle", () => {
    render(
      <AuthProvider>
        <AuthPage />
      </AuthProvider>
    );
    expect(screen.getByText("BANDSTRONG")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Create Account"));
    expect(screen.getByPlaceholderText("e.g., Arjun Mehta")).toBeInTheDocument();
  });
});
