from sqlalchemy.orm import Session

from app.modules.education.models import EducationArticle
from app.modules.education.seed_data import EDUCATION_ARTICLES_SEED
from app.modules.exercises.models import Exercise, ExerciseMuscle
from app.modules.exercises.seed_data import EXERCISES_SEED
from app.modules.foods.models import Food
from app.modules.foods.seed_data import INDIAN_FOODS_SEED
from app.modules.muscles.models import Muscle, MuscleGroup
from app.modules.muscles.seed_data import MUSCLE_GROUPS_SEED
from app.modules.programs.models import TrainingProgramme
from app.modules.programs.seed_data import BUILT_IN_PROGRAMMES
from app.modules.workouts.models import Workout, WorkoutExercise
from app.modules.workouts.seed_data import SAMPLE_WORKOUTS


def seed_muscles_and_exercises(db: Session) -> None:
    if db.query(MuscleGroup).count() == 0:
        for mg in MUSCLE_GROUPS_SEED:
            db.add(MuscleGroup(**mg))
        db.flush()

    if db.query(Muscle).count() == 0:
        muscles_to_add = []
        for mg in MUSCLE_GROUPS_SEED:
            for idx, m_name in enumerate(mg["primary_muscles"]):
                muscles_to_add.append(
                    Muscle(
                        id=f"{mg['id']}-p{idx}",
                        group_id=mg["id"],
                        name=m_name,
                        anatomical_region=f"{mg['body_region']}_primary",
                    )
                )
            for idx, m_name in enumerate(mg["secondary_muscles"]):
                muscles_to_add.append(
                    Muscle(
                        id=f"{mg['id']}-s{idx}",
                        group_id=mg["id"],
                        name=m_name,
                        anatomical_region=f"{mg['body_region']}_secondary",
                    )
                )
        db.add_all(muscles_to_add)
        db.commit()

    if db.query(Exercise).count() == 0:
        pending_activations = []
        for ex_data in EXERCISES_SEED:
            activations = ex_data["activations"]
            fields = {k: v for k, v in ex_data.items() if k != "activations"}
            ex = Exercise(**fields)
            db.add(ex)
            for act in activations:
                pending_activations.append(
                    ExerciseMuscle(
                        exercise_id=ex.id,
                        muscle_group_id=act["muscle_group_id"],
                        muscle_name=act["muscle_name"],
                        activation_level=act["activation_level"],
                    )
                )
        db.flush()
        db.add_all(pending_activations)
        db.commit()


def seed_programmes(db: Session) -> None:
    existing_ids = {programme_id for (programme_id,) in db.query(TrainingProgramme.id).all()}
    missing = [programme for programme in BUILT_IN_PROGRAMMES if programme["id"] not in existing_ids]
    if not missing:
        return
    if db.get_bind().dialect.name == "postgresql":
        from sqlalchemy.dialects.postgresql import insert
    else:
        from sqlalchemy.dialects.sqlite import insert
    db.execute(insert(TrainingProgramme).values(missing).on_conflict_do_nothing(index_elements=["id"]))
    db.commit()


def seed_foods_and_education(db: Session) -> None:
    if db.query(Food).filter(Food.is_custom.is_(False)).count() == 0:
        for food_data in INDIAN_FOODS_SEED:
            db.add(Food(**food_data))
        db.flush()

    if db.query(EducationArticle).count() == 0:
        for art in EDUCATION_ARTICLES_SEED:
            db.add(EducationArticle(**art))
        db.flush()

    db.commit()


def seed_sample_workouts(db: Session) -> None:
    if db.query(Workout).filter(Workout.is_sample.is_(True)).count() == 0:
        w_exercises = []
        for s in SAMPLE_WORKOUTS:
            wid = f"sample-{s['slug']}"
            db.add(
                Workout(
                    id=wid,
                    user_id=None,
                    slug=s["slug"],
                    category=s["category"],
                    name=s["name"],
                    description=s["description"],
                    is_template=True,
                    is_sample=True,
                    estimated_duration_minutes=s["estimated_duration_minutes"],
                )
            )
            for idx, item in enumerate(s["exercises"]):
                w_exercises.append(
                    WorkoutExercise(
                        workout_id=wid,
                        exercise_id=item["exercise_id"],
                        order_index=idx,
                        sets=item["sets"],
                        target_reps=item["target_reps"],
                        rest_seconds=item["rest_seconds"],
                        tempo=item["tempo"],
                        band_resistance=item.get("band_resistance"),
                    )
                )
        db.flush()
        db.add_all(w_exercises)
        db.commit()


def seed_all_reference_data(db: Session) -> None:
    seed_muscles_and_exercises(db)
    seed_programmes(db)
    seed_foods_and_education(db)
    seed_sample_workouts(db)
