# BANDSTRONG

**Build Strength. Gain Muscle. Track Progress.**

BANDSTRONG is an offline-first Progressive Web Application (PWA) for resistance-band, dumbbell, and bodyweight muscle building, progressive overload tracking, Indian nutrition & calorie planning, and healthy weight-gain analytics.

## Key Capabilities
- **11 Muscle Groups & Front/Back Anatomical SVG Maps:** Interactive muscle selection with primary/secondary/stabilising activation, weekly volume targets, and recovery windows.
- **66-Exercise Library:** Resistance loop bands, long bands, tube bands with handles, door anchors, dumbbells, and bodyweight movements with step-by-step instructions, breathing, tempo, common mistakes, variations, and custom SVG illustrations.
- **Personalised Programmes & Builder:** 8 built-in programmes + recovery-aware programme generator + custom workout builder with duration estimation.
- **Guided Workout Player:** Distraction-free execution, custom rest timer, Web Speech API voice guidance, audio cues, IndexedDB session persistence across refreshes, and offline set queueing.
- **Resistance Band Calculator & Double-Progression Engine:** Manufacturer-range tension estimation (with universal colour disclaimer) and explainable overload recommendations.
- **Indian Food Database & Nutrition Engine:** 40 IFCT-referenced / home-cooked Indian foods with source & data confidence metadata, Mifflin-St Jeor BMR/TDEE/conservative surplus calculator, 6 meal slots, meal suggestions, and weekly shopping list.
- **Body Statistics, Habits, Reminders, Knowledge Centre & Personal Coach:** Rolling 7-day/30-day weight averages, 8 circumference measurements, non-destructive habit streaks, Web Push + in-app reminders, 12-category education articles, and deterministic coaching insights.

## Quick Start (Local Development — Without Docker)

### 1. Backend (FastAPI + SQLite/PostgreSQL)
```bash
cd backend
uv venv
uv pip install -e ".[dev]"
.venv/bin/uvicorn app.main:app --reload --port 8000
```
API docs: `http://127.0.0.1:8000/docs`

### 2. Frontend (React + Vite PWA)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`

## Quick Start (Docker Compose — PostgreSQL + Nginx)
```bash
cp .env.example .env
docker compose up --build
```
App is served via Nginx at `http://localhost:8080`.

## Running Automated Tests
```bash
# Backend unit & API integration tests (12 tests)
cd backend && .venv/bin/pytest -v

# Database migration check
cd backend && .venv/bin/alembic upgrade head

# Frontend unit/component tests & production PWA build
cd frontend && npm test && npm run build
```

## Documentation
- [Product Requirements](docs/PRODUCT_REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Data Model](docs/DATA_MODEL.md)
- [API Specification](docs/API_SPECIFICATION.md)
- [UI/UX Specification](docs/UI_UX_SPECIFICATION.md)
- [Test Strategy](docs/TEST_STRATEGY.md)
- [Architecture Decisions](docs/DECISIONS.md)
- [Exercise Animations Technical Guide](docs/EXERCISE_ANIMATIONS.md)
- [User Guide](docs/USER_GUIDE.md)
