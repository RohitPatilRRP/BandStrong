from typing import Dict, List
from pydantic import BaseModel


class MuscleGroupSummaryOut(BaseModel):
    id: str
    slug: str
    name: str
    body_region: str
    svg_view: str
    primary_muscles: List[str]
    secondary_muscles: List[str]
    recommended_weekly_frequency: str
    recommended_weekly_sets: str
    recovery_hours: int
    recovery_info: str
    description: str
    exercise_count: int = 0
    available_equipment: List[str] = []
    difficulty_distribution: Dict[str, int] = {}

    model_config = {"from_attributes": True}
