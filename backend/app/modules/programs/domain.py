from typing import Dict, List
from sqlalchemy.orm import Session

from app.modules.exercises.models import Exercise


SPLIT_TEMPLATES: Dict[int, List[tuple[str, List[str]]]] = {
    2: [
        ("Full Body A", ["chest", "back", "quadriceps", "core"]),
        ("Full Body B", ["shoulders", "hamstrings", "glutes", "biceps", "triceps"]),
    ],
    3: [
        ("Full Body Push Emphasis", ["chest", "shoulders", "quadriceps", "triceps", "core"]),
        ("Full Body Pull Emphasis", ["back", "hamstrings", "biceps", "forearms", "calves"]),
        ("Full Body Lower & Glutes", ["quadriceps", "glutes", "chest", "back", "core"]),
    ],
    4: [
        ("Upper Push & Quads", ["chest", "shoulders", "triceps", "quadriceps"]),
        ("Lower Posterior & Pull", ["back", "hamstrings", "glutes", "biceps", "calves"]),
        ("Upper Volume & Core", ["chest", "back", "shoulders", "forearms", "core"]),
        ("Lower Hypertrophy", ["quadriceps", "hamstrings", "glutes", "calves"]),
    ],
    5: [
        ("Chest & Triceps", ["chest", "triceps", "core"]),
        ("Back & Biceps", ["back", "biceps", "forearms"]),
        ("Legs (Quads & Calves)", ["quadriceps", "calves", "core"]),
        ("Shoulders & Arms", ["shoulders", "biceps", "triceps"]),
        ("Posterior Chain & Glutes", ["hamstrings", "glutes", "back"]),
    ],
}


def generate_personalised_schedule(
    db: Session,
    *,
    goal: str,
    experience_level: str,
    available_equipment: List[str],
    days_per_week: int,
    session_minutes: int,
    target_muscles: List[str] | None = None,
) -> List[Dict]:
    """
    Generate a recovery-aware personalised training schedule.
    Guarantees consecutive training days do not share the same primary muscle group
    when days_per_week >= 4, and filters exercises by user equipment and experience.
    """
    all_exercises = db.query(Exercise).all()
    eq_set = set(available_equipment or ["bodyweight"])
    eq_set.add("bodyweight")

    allowed_difficulties = {"beginner"}
    if experience_level in {"intermediate", "advanced"}:
        allowed_difficulties.add("intermediate")
    if experience_level == "advanced":
        allowed_difficulties.add("advanced")

    # Filter compatible exercises
    compatible = [
        ex
        for ex in all_exercises
        if (set(ex.equipment) & eq_set) and ex.difficulty in allowed_difficulties
    ]
    if not compatible:
        compatible = [ex for ex in all_exercises if "bodyweight" in ex.equipment]

    clamped_days = max(2, min(5, days_per_week))
    template = SPLIT_TEMPLATES[clamped_days]
    max_exercises_per_day = max(3, min(6, session_minutes // 9))
    base_sets = 3 if experience_level == "beginner" else 4
    rep_range = "8-10" if goal == "general_strength" else ("12-15" if goal == "muscle_endurance" else "10-12")

    schedule: List[Dict] = []
    prev_primary_groups: set[str] = set()

    for idx, (day_title, day_muscles) in enumerate(template):
        prioritized = list(day_muscles)
        if target_muscles:
            for tm in target_muscles:
                if tm not in prioritized and f"mg-{tm}" not in prev_primary_groups:
                    prioritized.append(tm)

        chosen_exercises = []
        used_ids = set()
        today_primary_groups: set[str] = set()

        # Pass 1: pick 1 exercise per muscle group, avoiding consecutive-day primary overlap on 4-5 day splits
        for mg_slug in prioritized:
            if len(chosen_exercises) >= max_exercises_per_day:
                break
            mg_id = mg_slug if mg_slug.startswith("mg-") else f"mg-{mg_slug}"
            if clamped_days >= 4 and mg_id in prev_primary_groups:
                continue
            candidates = [
                ex
                for ex in compatible
                if ex.primary_muscle_group_id == mg_id and ex.id not in used_ids
            ]
            if candidates:
                # Prefer goal match
                candidates.sort(key=lambda e: (goal in e.goal_tags, e.category == "compound"), reverse=True)
                pick = candidates[0]
                used_ids.add(pick.id)
                today_primary_groups.add(mg_id)
                chosen_exercises.append(
                    {
                        "exercise_id": pick.id,
                        "slug": pick.slug,
                        "name": pick.name,
                        "primary_muscle_group_id": pick.primary_muscle_group_id,
                        "sets": base_sets,
                        "target_reps": rep_range,
                        "rest_seconds": 75 if goal == "general_strength" else 60,
                    }
                )

        prev_primary_groups = today_primary_groups
        day_number = idx + 1 if clamped_days >= 4 else (idx * 2 + 1)
        schedule.append(
            {
                "day_number": day_number,
                "title": day_title,
                "target_muscle_groups": [g.replace("mg-", "") for g in today_primary_groups],
                "exercises": chosen_exercises,
            }
        )

    return schedule
