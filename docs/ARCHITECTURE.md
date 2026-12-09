# BANDSTRONG — System Architecture

## 1. Architectural Style
Modular Monolith with strict separation of concerns:
- **Frontend (`frontend/`):** React 18+, TypeScript (strict), Vite, Tailwind CSS, TanStack Query, React Hook Form + Zod, Recharts, Lucide icons, Vite PWA (Workbox) + IndexedDB (`idb`).
- **Backend (`backend/`):** Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic, PostgreSQL (with SQLite compatibility for local/CI testing without a live Postgres daemon).
- **Infrastructure:** Docker, Docker Compose, Nginx reverse proxy.

## 2. Backend Module Layout (`backend/app/modules/`)
- `auth/` — Registration, login, JWT access/refresh tokens, password hashing (PBKDF2/bcrypt via passlib/hashlib).
- `users/` — Account management, data export, soft/hard deletion.
- `profiles/` — User biometrics, equipment, training preferences, settings.
- `muscles/` — 11 muscle groups, anatomical muscles, volume/frequency/recovery metadata.
- `exercises/` — 60+ exercises, instructions, media/illustrations, favourites, search/filter.
- `workouts/` — Custom workout templates, exercises, sets, guided workout sessions & set logs.
- `programs/` — 8 built-in programmes, constraint-based generator, assignments, pause/resume/restart.
- `progression/` — Resistance band profiles/calculator, exercise performance history, double-progression engine.
- `body_metrics/` — Body weight entries, rolling averages, circumference measurements, progress photos.
- `foods/` — Indian food catalogue (IFCT-referenced + custom foods), sources, confidence levels.
- `nutrition/` — BMR/TDEE/surplus calculator, nutrition targets, daily logs, meals, recipes, meal plans, shopping list.
- `habits/` — Habit definitions, daily completions, streak & consistency calculations.
- `reminders/` — Reminder schedules, notification preferences, Web Push subscriptions, snooze/dismiss.
- `education/` — 12-category knowledge centre articles & learning paths.
- `analytics/` — Weekly/monthly training, nutrition, and body trend aggregations.
- `coach/` — Deterministic explainable coaching rules (extensible provider interface).
- `sync/` — Offline sync queue ingestion with idempotency keys and conflict resolution.

## 3. Layering Within Each Module
- `router.py` (Presentation / HTTP)
- `schemas.py` (Pydantic contracts)
- `service.py` (Application orchestration)
- `domain.py` (Pure domain logic, calculators, rules)
- `models.py` (SQLAlchemy 2.x ORM)
