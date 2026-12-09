# BANDSTRONG — Test Strategy

## 1. Testing Pyramid
- **Backend Unit & Domain Tests (`pytest`):** Pure domain logic (BMR/TDEE/surplus, band resistance, double progression, rolling weight averages, programme recovery constraints, habit streaks, coach rules).
- **Backend API & DB Integration Tests (`pytest` + FastAPI `TestClient`):** Full SQLite/PostgreSQL transactional tests covering auth, user data isolation, workout execution, nutrition logging, offline sync idempotency, data export, and account deletion.
- **Frontend Unit & Component Tests (`vitest` + `@testing-library/react`):** Domain calculators, IndexedDB offline queue, workout player timer/state, anatomical muscle map selection, nutrition food logger.
- **End-to-End Tests (`playwright`):** Critical user journeys on mobile (375px) and desktop (1280px) viewports against live backend + frontend.

## 2. Edge Cases Covered
- Missing profile / zero measurements / zero-calorie foods
- Duplicate workout submissions & duplicate sync operations
- Invalid food serving sizes & invalid resistance data
- Interrupted workout session recovery after refresh
- Offline-to-online transition & sync queue replay
- Strict user data isolation (User A cannot access User B's records)
