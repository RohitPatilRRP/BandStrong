# BANDSTRONG — Architecture & Engineering Decisions

## ADR-001: Cross-Dialect SQLAlchemy 2.x Schema
- **Decision:** Use standard SQLAlchemy 2.x types (`String(36)` UUIDs, `JSON`, `DateTime(timezone=True)`) and avoid PostgreSQL-only column types in core models.
- **Rationale:** Enables full PostgreSQL deployment via Docker Compose while allowing zero-dependency local development and fast Pytest integration tests using SQLite when a PostgreSQL daemon is unavailable.

## ADR-002: Deterministic Coaching & Nutrition Calculations
- **Decision:** Implement Mifflin-St Jeor BMR, activity-multiplied TDEE, conservative surplus (250–400 kcal/day), and explainable rule-based coaching without external LLM dependencies.
- **Rationale:** Guarantees offline capability, deterministic testability, zero API cost, and transparent explanations for every recommendation.

## ADR-003: Honest Band Resistance & Nutritional Data Provenance
- **Decision:** Every food item carries `source` and `data_confidence` (`verified_ifct`, `usda_reference`, `standard_estimate`, `user_custom`). Band calculator explicitly states that band colour does not represent a universal resistance value and computes estimates from user-supplied manufacturer ranges.
- **Rationale:** Prevents presenting estimated values as laboratory-verified facts.

## ADR-004: Offline-First IndexedDB + Idempotent Sync Queue
- **Decision:** Store exercise library, active workout sessions, and pending mutations in IndexedDB. Each offline mutation carries a client-generated `client_operation_id` UUID for idempotent `/sync/batch` replay.
- **Rationale:** Ensures zero data loss during gym/home workouts with intermittent connectivity.
