def _day(day_num: int, title: str, muscle_groups: list[str], exercise_slugs: list[str], sets: int = 3, reps: str = "10-12"):
    return {
        "day_number": day_num,
        "title": title,
        "target_muscle_groups": muscle_groups,
        "exercises": [
            {"exercise_id": f"ex-{slug}", "slug": slug, "sets": sets, "target_reps": reps, "rest_seconds": 60}
            for slug in exercise_slugs
        ],
    }


def _fashnex_schedule():
    sessions = [
        (1, "Full Body A", ["chest", "back", "quadriceps", "core"],
         ["band-chest-press", "seated-band-row", "bulgarian-split-squat", "dead-bug"]),
        (3, "Full Body B", ["shoulders", "back", "hamstrings", "biceps"],
         ["band-overhead-press", "band-lat-pulldown", "sliding-hamstring-curl", "band-bicep-curl"]),
        (5, "Full Body C", ["chest", "back", "quadriceps", "triceps", "calves"],
         ["band-incline-press", "seated-band-row", "bulgarian-split-squat", "band-tricep-pushdown", "single-leg-calf-raise"]),
    ]
    phases = [
        (1, "Build technique", 2, "8-10", "Try one Yellow tube and leave roughly 3–4 controlled reps in reserve."),
        (5, "Add volume", 3, "10-12", "Start with the tube that worked in Month 1. Build reps before increasing resistance."),
        (9, "Progress resistance", 3, "8-12", "Try the next single tube only after reaching 12 controlled reps on every set in two sessions with 2–3 reps in reserve. Return to the lower end of the range after switching."),
    ]
    schedule = []
    for week, phase, sets, reps, guidance in phases:
        for day_number, title, muscles, slugs in sessions:
            day = _day(day_number, title, muscles, slugs, sets=sets, reps=reps)
            day.update(start_week=week, end_week=week + 3, phase_title=phase, progression_note=guidance)
            for exercise in day["exercises"]:
                uses_tube = exercise["slug"].startswith("band-") or exercise["slug"] == "seated-band-row"
                if uses_tube:
                    exercise["band_resistance"] = "Fashnex Yellow" if week == 1 else "Fashnex · last controlled tube"
                else:
                    exercise["band_resistance"] = "Bodyweight"
            schedule.append(day)
    return schedule


BUILT_IN_PROGRAMMES = [
    {
        "id": "prog-fashnex-12-week",
        "slug": "fashnex-12-week",
        "name": "Fashnex 12-Week Full Body",
        "description": "Three sessions a week with the Fashnex 100 lb tube kit, door anchor and bodyweight. Use a stable chair, a towel on a smooth floor and a stable step for the bodyweight exercises.",
        "goal": "muscle_gain",
        "experience_level": "beginner",
        "duration_weeks": 12,
        "days_per_week": 3,
        "session_minutes": 35,
        "equipment_required": ["fashnex_tube_kit", "door_anchor", "bodyweight"],
        "is_built_in": True,
        "schedule": _fashnex_schedule(),
    },
    {
        "id": "prog-beginner-full-body",
        "slug": "beginner-full-body",
        "name": "Beginner Full Body",
        "description": "3-day foundational full-body band & bodyweight programme with 48h recovery between sessions.",
        "goal": "muscle_gain",
        "experience_level": "beginner",
        "duration_weeks": 8,
        "days_per_week": 3,
        "session_minutes": 40,
        "equipment_required": ["long_resistance_band", "resistance_loop_band", "bodyweight"],
        "is_built_in": True,
        "schedule": [
            _day(1, "Full Body A", ["chest", "back", "quadriceps", "core"], ["band-chest-press", "seated-band-row", "band-squat", "plank"]),
            _day(3, "Full Body B", ["shoulders", "hamstrings", "glutes", "biceps"], ["band-overhead-press", "band-rdl", "banded-glute-bridge", "band-bicep-curl"]),
            _day(5, "Full Body C", ["chest", "back", "quadriceps", "triceps", "calves"], ["push-up", "band-lat-pulldown", "band-split-squat", "band-tricep-pushdown", "standing-band-calf-raise"]),
        ],
    },
    {
        "id": "prog-four-day-muscle",
        "slug": "four-day-muscle-building",
        "name": "Four-Day Muscle Building",
        "description": "Balanced 4-day split targeting hypertrophy across all 11 muscle groups.",
        "goal": "weight_gain",
        "experience_level": "intermediate",
        "duration_weeks": 8,
        "days_per_week": 4,
        "session_minutes": 50,
        "equipment_required": ["long_resistance_band", "resistance_loop_band", "door_anchor"],
        "is_built_in": True,
        "schedule": [
            _day(1, "Upper Push & Arms", ["chest", "shoulders", "triceps"], ["band-chest-press", "band-incline-press", "band-overhead-press", "band-lateral-raise", "band-tricep-pushdown"], sets=4),
            _day(2, "Lower & Core", ["quadriceps", "hamstrings", "glutes", "calves", "core"], ["band-squat", "band-rdl", "banded-glute-bridge", "standing-band-calf-raise", "band-pallof-press"], sets=4),
            _day(4, "Upper Pull & Forearms", ["back", "biceps", "forearms", "shoulders"], ["band-lat-pulldown", "seated-band-row", "band-face-pull", "band-bicep-curl", "band-reverse-curl"], sets=4),
            _day(5, "Full Body Hypertrophy", ["chest", "back", "quadriceps", "glutes"], ["banded-push-up", "band-pull-apart", "bulgarian-split-squat", "band-hip-thrust"], sets=3),
        ],
    },
    {
        "id": "prog-five-day-hypertrophy",
        "slug": "five-day-hypertrophy",
        "name": "Five-Day Hypertrophy",
        "description": "High-volume 5-day body-part emphasis split for intermediate & advanced lifters.",
        "goal": "muscle_gain",
        "experience_level": "advanced",
        "duration_weeks": 12,
        "days_per_week": 5,
        "session_minutes": 55,
        "equipment_required": ["long_resistance_band", "tube_band_handles", "door_anchor", "dumbbells"],
        "is_built_in": True,
        "schedule": [
            _day(1, "Chest & Triceps", ["chest", "triceps"], ["band-chest-press", "band-incline-press", "band-fly", "band-tricep-pushdown", "band-overhead-tricep-extension"], sets=4),
            _day(2, "Back & Biceps", ["back", "biceps", "forearms"], ["band-lat-pulldown", "seated-band-row", "band-straight-arm-pulldown", "band-bicep-curl", "band-hammer-curl"], sets=4),
            _day(3, "Legs & Calves", ["quadriceps", "hamstrings", "glutes", "calves"], ["band-squat", "bulgarian-split-squat", "band-rdl", "lying-band-leg-curl", "standing-band-calf-raise"], sets=4),
            _day(4, "Shoulders & Core", ["shoulders", "core"], ["band-overhead-press", "band-lateral-raise", "band-face-pull", "band-pallof-press", "band-kneeling-crunch"], sets=4),
            _day(5, "Weak-Point & Arms Pump", ["biceps", "triceps", "glutes", "calves"], ["dumbbell-bicep-curl", "dumbbell-overhead-tricep-extension", "band-hip-thrust", "single-leg-calf-raise"], sets=3),
        ],
    },
    {
        "id": "prog-upper-lower",
        "slug": "upper-lower-split",
        "name": "Upper/Lower Split",
        "description": "Classic 4-day Upper/Lower split hitting every muscle group twice per week.",
        "goal": "general_strength",
        "experience_level": "intermediate",
        "duration_weeks": 8,
        "days_per_week": 4,
        "session_minutes": 45,
        "equipment_required": ["long_resistance_band", "resistance_loop_band", "door_anchor"],
        "is_built_in": True,
        "schedule": [
            _day(1, "Upper A", ["chest", "back", "shoulders", "biceps", "triceps"], ["band-chest-press", "seated-band-row", "band-overhead-press", "band-bicep-curl", "band-tricep-pushdown"]),
            _day(2, "Lower A", ["quadriceps", "hamstrings", "glutes", "calves", "core"], ["band-squat", "band-rdl", "banded-glute-bridge", "standing-band-calf-raise", "plank"]),
            _day(4, "Upper B", ["chest", "back", "shoulders", "forearms"], ["band-incline-press", "band-lat-pulldown", "band-lateral-raise", "band-face-pull", "band-reverse-curl"]),
            _day(5, "Lower B", ["quadriceps", "hamstrings", "glutes", "calves", "core"], ["bulgarian-split-squat", "band-pull-through", "band-lateral-walk", "seated-band-calf-raise", "dead-bug"]),
        ],
    },
    {
        "id": "prog-push-pull-legs",
        "slug": "push-pull-legs",
        "name": "Push/Pull/Legs",
        "description": "3-to-6 day Push/Pull/Legs rotation grouping synergistic movement patterns.",
        "goal": "muscle_gain",
        "experience_level": "intermediate",
        "duration_weeks": 8,
        "days_per_week": 3,
        "session_minutes": 45,
        "equipment_required": ["long_resistance_band", "door_anchor"],
        "is_built_in": True,
        "schedule": [
            _day(1, "Push (Chest, Shoulders, Triceps)", ["chest", "shoulders", "triceps"], ["band-chest-press", "band-incline-press", "band-overhead-press", "band-lateral-raise", "band-tricep-pushdown"]),
            _day(3, "Pull (Back, Rear Delts, Biceps)", ["back", "shoulders", "biceps", "forearms"], ["band-lat-pulldown", "seated-band-row", "band-face-pull", "band-bicep-curl", "band-reverse-curl"]),
            _day(5, "Legs & Core", ["quadriceps", "hamstrings", "glutes", "calves", "core"], ["band-squat", "band-rdl", "banded-glute-bridge", "standing-band-calf-raise", "band-pallof-press"]),
        ],
    },
    {
        "id": "prog-band-only",
        "slug": "resistance-band-only",
        "name": "Resistance Band Only",
        "description": "100% resistance band training requiring zero dumbbells or gym machines.",
        "goal": "weight_gain",
        "experience_level": "beginner",
        "duration_weeks": 8,
        "days_per_week": 4,
        "session_minutes": 40,
        "equipment_required": ["long_resistance_band", "resistance_loop_band"],
        "is_built_in": True,
        "schedule": [
            _day(1, "Band Upper Push", ["chest", "shoulders", "triceps"], ["banded-push-up", "band-overhead-press", "band-lateral-raise", "band-overhead-tricep-extension"]),
            _day(2, "Band Lower A", ["quadriceps", "hamstrings", "glutes", "calves"], ["band-squat", "band-rdl", "banded-glute-bridge", "standing-band-calf-raise"]),
            _day(4, "Band Upper Pull", ["back", "biceps", "forearms"], ["seated-band-row", "band-pull-apart", "band-bicep-curl", "band-hammer-curl", "band-wrist-curl"]),
            _day(5, "Band Lower B & Core", ["quadriceps", "glutes", "core"], ["band-split-squat", "band-lateral-walk", "band-russian-twist", "band-tibialis-raise"]),
        ],
    },
    {
        "id": "prog-db-band-hybrid",
        "slug": "dumbbell-and-band-hybrid",
        "name": "Dumbbell & Band Hybrid",
        "description": "Combines dumbbell mechanical tension with resistance band accommodating resistance.",
        "goal": "muscle_gain",
        "experience_level": "intermediate",
        "duration_weeks": 8,
        "days_per_week": 4,
        "session_minutes": 50,
        "equipment_required": ["dumbbells", "long_resistance_band", "resistance_loop_band"],
        "is_built_in": True,
        "schedule": [
            _day(1, "Hybrid Upper A", ["chest", "back", "shoulders"], ["dumbbell-floor-press", "bent-over-dumbbell-row", "dumbbell-shoulder-press", "band-pull-apart"]),
            _day(2, "Hybrid Lower A", ["quadriceps", "hamstrings", "calves"], ["dumbbell-goblet-squat", "dumbbell-rdl", "banded-glute-bridge", "dumbbell-calf-raise"]),
            _day(4, "Hybrid Upper B", ["chest", "back", "biceps", "triceps", "forearms"], ["band-chest-press", "seated-band-row", "dumbbell-bicep-curl", "dumbbell-overhead-tricep-extension", "dumbbell-farmer-carry"]),
            _day(5, "Hybrid Lower B & Core", ["quadriceps", "hamstrings", "glutes", "core"], ["bulgarian-split-squat", "dumbbell-lunges", "band-hip-thrust", "dead-bug"]),
        ],
    },
    {
        "id": "prog-minimal-equipment",
        "slug": "full-body-minimal-equipment",
        "name": "Full Body Minimal Equipment",
        "description": "Designed for travel or minimal home setups using only bodyweight and a loop band.",
        "goal": "full_body_fitness",
        "experience_level": "beginner",
        "duration_weeks": 4,
        "days_per_week": 3,
        "session_minutes": 30,
        "equipment_required": ["bodyweight", "resistance_loop_band"],
        "is_built_in": True,
        "schedule": [
            _day(1, "Minimal Full Body A", ["chest", "glutes", "quadriceps", "core"], ["push-up", "banded-glute-bridge", "bulgarian-split-squat", "plank"]),
            _day(3, "Minimal Full Body B", ["back", "triceps", "calves", "core"], ["band-pull-apart", "bench-dip", "single-leg-calf-raise", "dead-bug"]),
            _day(5, "Minimal Full Body C", ["chest", "glutes", "hamstrings", "core"], ["close-grip-push-up", "band-lateral-walk", "sliding-hamstring-curl", "lying-leg-raise"]),
        ],
    },
]
