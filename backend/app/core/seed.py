from sqlalchemy.orm import Session

from app.modules.education.models import EducationArticle
from app.modules.education.seed_data import EDUCATION_ARTICLES_SEED
from app.modules.exercises.models import Exercise, ExerciseMuscle
from app.modules.exercises.seed_data import EXERCISES_SEED
from app.modules.foods.models import Food
from app.modules.foods.seed_data import INDIAN_FOODS_SEED
from app.modules.muscles.models import MuscleGroup
from app.modules.muscles.seed_data import MUSCLE_GROUPS_SEED
from app.modules.programs.models import TrainingProgramme
from app.modules.programs.seed_data import BUILT_IN_PROGRAMMES


def seed_muscles_and_exercises(db: Session) -> None:
    if db.query(MuscleGroup).count() == 0:
        for mg in MUSCLE_GROUPS_SEED:
            db.add(MuscleGroup(**mg))
        db.flush()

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
    if db.query(TrainingProgramme).filter(TrainingProgramme.is_built_in.is_(True)).count() == 0:
        for prog_data in BUILT_IN_PROGRAMMES:
            db.add(TrainingProgramme(**prog_data))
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


def seed_all_reference_data(db: Session) -> None:
    seed_muscles_and_exercises(db)
    seed_programmes(db)
    seed_foods_and_education(db)
