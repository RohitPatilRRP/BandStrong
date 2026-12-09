from typing import List, Optional
from pydantic import BaseModel


class ExerciseMuscleOut(BaseModel):
    muscle_group_id: str
    muscle_name: str
    activation_level: str

    model_config = {"from_attributes": True}


class ExerciseOut(BaseModel):
    id: str
    slug: str
    name: str
    category: str
    difficulty: str
    primary_muscle_group_id: str
    equipment: List[str]
    goal_tags: List[str]
    starting_position: str
    steps: List[str]
    breathing: str
    tempo: str
    recommended_reps: str
    recommended_sets: int
    rest_seconds: int
    common_mistakes: List[str]
    safety_instructions: str
    easier_variation: Optional[str]
    harder_variation: Optional[str]
    related_exercise_slugs: List[str]
    illustration_key: str
    video_url: Optional[str]
    muscle_activations: List[ExerciseMuscleOut] = []
    is_favourite: bool = False

    model_config = {"from_attributes": True}
