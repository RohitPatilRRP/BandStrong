import os
from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

from app.core.config import get_settings, normalize_postgres_url
from app.core.database import Base

# Import all models so Alembic metadata includes every table
from app.modules.users.models import User  # noqa: F401
from app.modules.profiles.models import UserProfile, UserSettings  # noqa: F401
from app.modules.muscles.models import MuscleGroup, Muscle  # noqa: F401
from app.modules.exercises.models import Exercise, ExerciseMuscle, FavouriteExercise  # noqa: F401
from app.modules.workouts.models import Workout, WorkoutExercise, WorkoutSession, WorkoutSetLog  # noqa: F401
from app.modules.programs.models import TrainingProgramme, ProgrammeAssignment  # noqa: F401
from app.modules.progression.models import ResistanceBand, ProgressionRecommendation  # noqa: F401
from app.modules.body_metrics.models import BodyWeightEntry, BodyMeasurement, ProgressPhoto  # noqa: F401
from app.modules.foods.models import Food  # noqa: F401
from app.modules.nutrition.models import NutritionTarget, DailyNutritionLog, MealPlan  # noqa: F401
from app.modules.habits.models import Habit, HabitCompletion  # noqa: F401
from app.modules.reminders.models import Reminder, NotificationPreference  # noqa: F401
from app.modules.education.models import EducationArticle  # noqa: F401
from app.modules.sync.models import SyncOperation  # noqa: F401

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Prefer direct (unpooled) Neon connection for schema migrations
migration_url = os.getenv("DATABASE_URL_UNPOOLED")
config.set_main_option(
    "sqlalchemy.url",
    normalize_postgres_url(migration_url) if migration_url else get_settings().DATABASE_URL,
)
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(url=url, target_metadata=target_metadata, literal_binds=True, dialect_opts={"paramstyle": "named"})
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
