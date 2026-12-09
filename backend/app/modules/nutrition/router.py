from collections import defaultdict
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.foods.models import Food
from app.modules.nutrition.domain import calculate_nutrition_targets
from app.modules.nutrition.models import DailyNutritionLog, MealPlan, NutritionTarget
from app.modules.nutrition.schemas import (
    DailyNutritionSummaryOut,
    MealPlanCreate,
    MealPlanOut,
    NutritionCalculateRequest,
    NutritionLogCreate,
    NutritionLogOut,
    NutritionTargetOut,
)
from app.modules.users.models import User

router = APIRouter(prefix="/nutrition", tags=["nutrition"])


@router.get("/targets", response_model=Optional[NutritionTargetOut])
def get_targets(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Optional[NutritionTarget]:
    return db.query(NutritionTarget).filter(NutritionTarget.user_id == current_user.id).first()


@router.post("/calculate")
def calculate_and_optionally_save(
    payload: NutritionCalculateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        calc = calculate_nutrition_targets(
            age=payload.age,
            sex=payload.sex,
            height_cm=payload.height_cm,
            weight_kg=payload.weight_kg,
            activity_level=payload.activity_level,
            goal=payload.goal,
            surplus_kcal=payload.surplus_kcal,
            protein_g_per_kg=payload.protein_g_per_kg,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    if payload.save_target:
        existing = db.query(NutritionTarget).filter(NutritionTarget.user_id == current_user.id).first()
        fields = {k: v for k, v in calc.items() if k != "note"}
        if existing:
            for k, v in fields.items():
                setattr(existing, k, v)
        else:
            db.add(NutritionTarget(user_id=current_user.id, **fields))
        db.commit()

    return calc


@router.get("/logs", response_model=DailyNutritionSummaryOut)
def get_daily_logs(
    log_date: date = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DailyNutritionSummaryOut:
    logs = (
        db.query(DailyNutritionLog)
        .filter(DailyNutritionLog.user_id == current_user.id, DailyNutritionLog.log_date == log_date)
        .order_by(DailyNutritionLog.created_at.asc())
        .all()
    )
    target = db.query(NutritionTarget).filter(NutritionTarget.user_id == current_user.id).first()
    return DailyNutritionSummaryOut(
        log_date=log_date,
        total_calories=round(sum(l.calories for l in logs), 1),
        total_protein_g=round(sum(l.protein_g for l in logs), 1),
        total_carbs_g=round(sum(l.carbs_g for l in logs), 1),
        total_fat_g=round(sum(l.fat_g for l in logs), 1),
        total_fibre_g=round(sum(l.fibre_g for l in logs), 1),
        target=NutritionTargetOut.model_validate(target) if target else None,
        logs=[NutritionLogOut.model_validate(l) for l in logs],
    )


@router.post("/logs", response_model=NutritionLogOut, status_code=status.HTTP_201_CREATED)
def add_nutrition_log(
    payload: NutritionLogCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DailyNutritionLog:
    food = (
        db.query(Food)
        .filter(Food.id == payload.food_id, (Food.is_custom.is_(False)) | (Food.user_id == current_user.id))
        .first()
    )
    if food is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Food not found.")

    log = DailyNutritionLog(
        user_id=current_user.id,
        log_date=payload.log_date,
        meal_slot=payload.meal_slot,
        food_id=food.id,
        food_name=food.name,
        servings=payload.servings,
        calories=round(food.calories * payload.servings, 1),
        protein_g=round(food.protein_g * payload.servings, 1),
        carbs_g=round(food.carbs_g * payload.servings, 1),
        fat_g=round(food.fat_g * payload.servings, 1),
        fibre_g=round(food.fibre_g * payload.servings, 1),
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


@router.delete("/logs/{log_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_nutrition_log(
    log_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    log = (
        db.query(DailyNutritionLog)
        .filter(DailyNutritionLog.id == log_id, DailyNutritionLog.user_id == current_user.id)
        .first()
    )
    if log is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Nutrition log not found.")
    db.delete(log)
    db.commit()


@router.get("/recommendations")
def recommend_foods_for_remaining(
    log_date: date = Query(...),
    dietary_preference: str = Query(default="vegetarian"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    target = db.query(NutritionTarget).filter(NutritionTarget.user_id == current_user.id).first()
    logs = (
        db.query(DailyNutritionLog)
        .filter(DailyNutritionLog.user_id == current_user.id, DailyNutritionLog.log_date == log_date)
        .all()
    )
    consumed_kcal = sum(l.calories for l in logs)
    consumed_protein = sum(l.protein_g for l in logs)

    rem_kcal = max(0.0, (target.daily_calories if target else 2400.0) - consumed_kcal)
    rem_protein = max(0.0, (target.protein_g if target else 120.0) - consumed_protein)

    food_q = db.query(Food).filter(Food.is_custom.is_(False))
    if dietary_preference == "vegetarian":
        food_q = food_q.filter(Food.dietary_type == "vegetarian")
    elif dietary_preference == "eggetarian":
        food_q = food_q.filter(Food.dietary_type.in_(["vegetarian", "eggetarian"]))

    foods = food_q.all()
    # Rank by protein density if protein remaining, else calorie density
    if rem_protein > 20:
        foods.sort(key=lambda f: f.protein_g, reverse=True)
    else:
        foods.sort(key=lambda f: f.calories, reverse=True)

    return {
        "remaining_calories": round(rem_kcal, 1),
        "remaining_protein_g": round(rem_protein, 1),
        "suggestions": [
            {
                "id": f.id,
                "name": f.name,
                "serving": f"{f.serving_quantity} {f.serving_unit}",
                "calories": f.calories,
                "protein_g": f.protein_g,
            }
            for f in foods[:6]
        ],
    }


@router.get("/meal-plans", response_model=List[MealPlanOut])
def list_meal_plans(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[MealPlan]:
    return (
        db.query(MealPlan)
        .filter(MealPlan.user_id == current_user.id)
        .order_by(MealPlan.created_at.desc())
        .all()
    )


@router.post("/meal-plans", response_model=MealPlanOut, status_code=status.HTTP_201_CREATED)
def create_meal_plan(
    payload: MealPlanCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MealPlan:
    food_ids = {item.food_id for item in payload.items}
    foods = {f.id: f for f in db.query(Food).filter(Food.id.in_(food_ids)).all()}
    if len(foods) != len(food_ids):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="One or more food IDs not found.")

    enriched_items = []
    for item in payload.items:
        f = foods[item.food_id]
        enriched_items.append(
            {
                "day_index": item.day_index,
                "meal_slot": item.meal_slot,
                "food_id": f.id,
                "food_name": f.name,
                "serving_unit": f.serving_unit,
                "serving_quantity": f.serving_quantity,
                "servings": item.servings,
                "calories": round(f.calories * item.servings, 1),
                "protein_g": round(f.protein_g * item.servings, 1),
            }
        )

    plan = MealPlan(
        user_id=current_user.id,
        name=payload.name.strip(),
        dietary_preference=payload.dietary_preference,
        days_count=payload.days_count,
        items=enriched_items,
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan


@router.get("/meal-plans/{plan_id}/shopping-list")
def get_shopping_list(
    plan_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    plan = db.query(MealPlan).filter(MealPlan.id == plan_id, MealPlan.user_id == current_user.id).first()
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meal plan not found.")

    aggregated: dict[str, dict] = defaultdict(lambda: {"servings": 0.0, "food_name": "", "serving_unit": "", "serving_quantity": 1.0})
    for item in plan.items:
        fid = item["food_id"]
        aggregated[fid]["food_name"] = item["food_name"]
        aggregated[fid]["serving_unit"] = item.get("serving_unit", "serving")
        aggregated[fid]["serving_quantity"] = item.get("serving_quantity", 1.0)
        aggregated[fid]["servings"] += float(item.get("servings", 1.0))

    return {
        "meal_plan_id": plan.id,
        "meal_plan_name": plan.name,
        "items": [
            {
                "food_id": fid,
                "food_name": data["food_name"],
                "total_quantity": round(data["servings"] * data["serving_quantity"], 1),
                "unit": data["serving_unit"],
            }
            for fid, data in aggregated.items()
        ],
    }
