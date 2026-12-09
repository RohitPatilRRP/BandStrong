from typing import Dict, List, Optional


def make_exercise(
    *,
    slug: str,
    name: str,
    primary_group: str,
    primary_muscle: str,
    secondary_muscles: List[tuple[str, str]],
    stabilising_muscles: List[tuple[str, str]],
    category: str,
    difficulty: str,
    equipment: List[str],
    goal_tags: List[str],
    starting_position: str,
    steps: List[str],
    breathing: str,
    tempo: str = "2-1-2-0",
    recommended_reps: str = "10-12",
    recommended_sets: int = 3,
    rest_seconds: int = 60,
    common_mistakes: List[str],
    safety_instructions: str,
    easier_variation: Optional[str] = None,
    harder_variation: Optional[str] = None,
    related_exercise_slugs: Optional[List[str]] = None,
    illustration_key: Optional[str] = None,
) -> Dict:
    activations = [
        {"muscle_group_id": primary_group, "muscle_name": primary_muscle, "activation_level": "primary"}
    ]
    seen_groups = {primary_group}
    for mg, mname in secondary_muscles:
        if mg not in seen_groups:
            activations.append({"muscle_group_id": mg, "muscle_name": mname, "activation_level": "secondary"})
            seen_groups.add(mg)
    for mg, mname in stabilising_muscles:
        if mg not in seen_groups:
            activations.append({"muscle_group_id": mg, "muscle_name": mname, "activation_level": "stabilising"})
            seen_groups.add(mg)

    return {
        "id": f"ex-{slug}",
        "slug": slug,
        "name": name,
        "category": category,
        "difficulty": difficulty,
        "primary_muscle_group_id": primary_group,
        "equipment": equipment,
        "goal_tags": goal_tags,
        "starting_position": starting_position,
        "steps": steps,
        "breathing": breathing,
        "tempo": tempo,
        "recommended_reps": recommended_reps,
        "recommended_sets": recommended_sets,
        "rest_seconds": rest_seconds,
        "common_mistakes": common_mistakes,
        "safety_instructions": safety_instructions,
        "easier_variation": easier_variation,
        "harder_variation": harder_variation,
        "related_exercise_slugs": related_exercise_slugs or [],
        "illustration_key": illustration_key or primary_group.replace("mg-", ""),
        "video_url": None,
        "activations": activations,
    }
