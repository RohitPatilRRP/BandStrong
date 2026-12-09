from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.seed import seed_all_reference_data
from app.modules.analytics.router import router as analytics_router
from app.modules.auth.router import router as auth_router
from app.modules.body_metrics.router import router as body_metrics_router
from app.modules.coach.router import router as coach_router
from app.modules.education.router import router as education_router
from app.modules.exercises.router import router as exercises_router
from app.modules.foods.router import router as foods_router
from app.modules.habits.router import router as habits_router
from app.modules.muscles.router import router as muscles_router
from app.modules.nutrition.router import router as nutrition_router
from app.modules.profiles.router import router as profiles_router
from app.modules.programs.router import router as programs_router
from app.modules.progression.router import router as progression_router
from app.modules.reminders.router import router as reminders_router
from app.modules.sync.router import router as sync_router
from app.modules.users.router import router as users_router
from app.modules.workouts.router import router as workouts_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if engine.url.get_backend_name() == "sqlite" or not inspect(engine).has_table("users"):
        Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_all_reference_data(db)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.APP_NAME,
        version="1.0.0",
        description="BANDSTRONG — Resistance Training, Muscle Building, Nutrition & Weight Gain PWA API",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/v1/health", tags=["health"])
    def health_check():
        return {"status": "ok", "app": settings.APP_NAME, "environment": settings.ENVIRONMENT}

    api_prefix = "/api/v1"
    app.include_router(auth_router, prefix=api_prefix)
    app.include_router(users_router, prefix=api_prefix)
    app.include_router(profiles_router, prefix=api_prefix)
    app.include_router(muscles_router, prefix=api_prefix)
    app.include_router(exercises_router, prefix=api_prefix)
    app.include_router(workouts_router, prefix=api_prefix)
    app.include_router(programs_router, prefix=api_prefix)
    app.include_router(progression_router, prefix=api_prefix)
    app.include_router(body_metrics_router, prefix=api_prefix)
    app.include_router(foods_router, prefix=api_prefix)
    app.include_router(nutrition_router, prefix=api_prefix)
    app.include_router(habits_router, prefix=api_prefix)
    app.include_router(reminders_router, prefix=api_prefix)
    app.include_router(education_router, prefix=api_prefix)
    app.include_router(analytics_router, prefix=api_prefix)
    app.include_router(coach_router, prefix=api_prefix)
    app.include_router(sync_router, prefix=api_prefix)

    return app


app = create_app()
