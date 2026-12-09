from typing import Dict

ACTIVITY_MULTIPLIERS: Dict[str, float] = {
    "sedentary": 1.2,
    "light": 1.375,
    "moderate": 1.55,
    "active": 1.725,
    "very_active": 1.9,
}


def calculate_nutrition_targets(
    *,
    age: int,
    sex: str,
    height_cm: float,
    weight_kg: float,
    activity_level: str,
    goal: str = "weight_gain",
    surplus_kcal: float = 300.0,
    protein_g_per_kg: float = 1.8,
) -> dict:
    """
    Calculate estimated BMR (Mifflin-St Jeor), TDEE, conservative surplus, and macro targets.
    All outputs are explicitly marked as estimates.
    """
    if weight_kg <= 0 or height_cm <= 0 or age <= 0:
        raise ValueError("Age, height, and weight must be positive numbers.")

    # Mifflin-St Jeor BMR
    base_bmr = (10.0 * weight_kg) + (6.25 * height_cm) - (5.0 * age)
    if sex == "male":
        bmr = base_bmr + 5.0
    elif sex == "female":
        bmr = base_bmr - 161.0
    else:
        bmr = base_bmr - 78.0  # midpoint when sex is 'other'

    multiplier = ACTIVITY_MULTIPLIERS.get(activity_level, 1.55)
    tdee = bmr * multiplier

    # Conservative surplus for healthy muscle & weight gain
    if goal in {"weight_gain", "muscle_gain"}:
        applied_surplus = max(150.0, min(500.0, surplus_kcal))
    elif goal == "general_strength":
        applied_surplus = max(0.0, min(300.0, surplus_kcal))
    else:
        applied_surplus = 0.0

    daily_calories = round(tdee + applied_surplus)
    clamped_protein_factor = max(1.6, min(2.2, protein_g_per_kg))
    protein_g = round(weight_kg * clamped_protein_factor, 1)
    fat_g = round((daily_calories * 0.25) / 9.0, 1)
    remaining_kcal = max(0.0, daily_calories - (protein_g * 4.0) - (fat_g * 9.0))
    carbs_g = round(remaining_kcal / 4.0, 1)

    return {
        "estimated_bmr": round(bmr),
        "estimated_tdee": round(tdee),
        "calorie_surplus": round(applied_surplus),
        "daily_calories": daily_calories,
        "protein_g": protein_g,
        "carbs_g": carbs_g,
        "fat_g": fat_g,
        "protein_g_per_kg": clamped_protein_factor,
        "estimation_method": "Mifflin-St Jeor Equation (Estimate)",
        "note": (
            "BMR and TDEE are statistical estimates. Track your 14-day rolling weight average and adjust "
            "daily intake by +/-150 kcal if weight gain is slower than 0.2 kg/week or faster than 0.5 kg/week."
        ),
    }
