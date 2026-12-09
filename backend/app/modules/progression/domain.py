from dataclasses import dataclass
from typing import List, Optional


BAND_COLOUR_DISCLAIMER = (
    "Band colour does not represent a universal resistance standard. "
    "Estimates are derived strictly from the manufacturer resistance range you supplied."
)


@dataclass
class BandSpec:
    name: str
    min_kg: float
    max_kg: float
    initial_length_cm: float = 104.0


def calculate_band_resistance(bands: List[BandSpec], stretch_percentage: float) -> dict:
    """
    Estimate resistance in kg for one or more combined bands at a given stretch percentage.
    0% stretch = slack (0 kg). 50%–150% interpolates linearly between min_kg and max_kg;
    beyond 150% scales moderately up to 1.25x max_kg (capped at 250% stretch).
    """
    if not bands:
        raise ValueError("At least one band must be selected.")
    if stretch_percentage < 0 or stretch_percentage > 250:
        raise ValueError("Stretch percentage must be between 0% and 250%.")

    per_band = []
    total_min = 0.0
    total_max = 0.0
    total_est = 0.0

    for b in bands:
        if b.min_kg < 0 or b.max_kg <= 0 or b.min_kg > b.max_kg:
            raise ValueError(f"Invalid resistance range for band '{b.name}'.")

        if stretch_percentage == 0:
            est = 0.0
        elif stretch_percentage <= 150:
            ratio = stretch_percentage / 150.0
            est = b.min_kg + (b.max_kg - b.min_kg) * ratio
        else:
            extra_ratio = (stretch_percentage - 150.0) / 100.0
            est = b.max_kg * (1.0 + 0.25 * extra_ratio)

        est_rounded = round(est, 2)
        stretched_len = round(b.initial_length_cm * (1.0 + stretch_percentage / 100.0), 1)
        per_band.append(
            {
                "name": b.name,
                "estimated_kg": est_rounded,
                "stretched_length_cm": stretched_len,
            }
        )
        total_min += b.min_kg
        total_max += b.max_kg
        total_est += est

    return {
        "stretch_percentage": stretch_percentage,
        "estimated_total_kg": round(total_est, 2),
        "combined_range_min_kg": round(total_min, 2),
        "combined_range_max_kg": round(total_max, 2),
        "per_band": per_band,
        "disclaimer": BAND_COLOUR_DISCLAIMER,
    }


@dataclass
class SessionExerciseSummary:
    reps_per_set: List[int]
    resistance_kg_est: Optional[float]
    avg_rpe: Optional[float]


def evaluate_double_progression(
    exercise_name: str,
    sessions: List[SessionExerciseSummary],
    target_max_reps: int = 12,
    target_min_reps: int = 8,
) -> Optional[dict]:
    """
    Deterministic double-progression engine.
    Requires at least 2 logged sessions before recommending a load jump,
    never blindly increasing resistance after every single workout.
    """
    if not sessions:
        return None

    latest = sessions[0]
    if not latest.reps_per_set:
        return None

    latest_avg_reps = sum(latest.reps_per_set) / len(latest.reps_per_set)

    # Check for fatigue/deterioration across 2+ sessions
    if len(sessions) >= 2:
        prev = sessions[1]
        prev_avg_reps = sum(prev.reps_per_set) / len(prev.reps_per_set) if prev.reps_per_set else 0
        if (latest.avg_rpe and latest.avg_rpe >= 9.5) or (latest_avg_reps < target_min_reps and latest_avg_reps < prev_avg_reps):
            return {
                "recommendation_type": "recovery",
                "suggested_change": f"Maintain current resistance on {exercise_name} or take a lighter recovery set (RPE 7).",
                "reason": (
                    f"Recent average reps ({latest_avg_reps:.1f}) dropped or perceived exertion was near maximal "
                    f"(RPE {latest.avg_rpe or 'N/A'}). Prioritise recovery before adding load."
                ),
            }

    # Check if top of rep range was achieved consistently for 2+ sessions
    if len(sessions) >= 2:
        last_two_hit_top = all(
            s.reps_per_set and min(s.reps_per_set) >= target_max_reps and (s.avg_rpe is None or s.avg_rpe <= 8.5)
            for s in sessions[:2]
        )
        if last_two_hit_top:
            return {
                "recommendation_type": "increase_resistance",
                "suggested_change": f"Increase band tension / load by ~10% on {exercise_name} and reset to {target_min_reps} reps.",
                "reason": (
                    f"You completed at least {target_max_reps} reps on all sets across your last 2 sessions "
                    "with manageable exertion, satisfying double-progression criteria."
                ),
            }

    # If user hit top reps once, advise consolidating before jumping
    if min(latest.reps_per_set) >= target_max_reps:
        return {
            "recommendation_type": "increase_sets",
            "suggested_change": f"Repeat this resistance for 1 more session (or add 1 set) on {exercise_name} to confirm readiness.",
            "reason": (
                f"You reached {target_max_reps}+ reps in your latest session. Confirm consistency for one more "
                "session before increasing resistance."
            ),
        }

    # Otherwise, aim to add 1-2 reps
    return {
        "recommendation_type": "increase_reps",
        "suggested_change": f"Aim for +1 rep per set on {exercise_name} (current avg: {latest_avg_reps:.1f} reps).",
        "reason": (
            f"Current average ({latest_avg_reps:.1f} reps) is within your {target_min_reps}-{target_max_reps} "
            "rep window. Build reps before increasing resistance."
        ),
    }
