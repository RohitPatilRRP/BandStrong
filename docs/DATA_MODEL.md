# BANDSTRONG — Data Model

All persisted timestamps use UTC (`DateTime(timezone=True)`). Primary keys use UUID strings (`String(36)`) for cross-dialect compatibility (PostgreSQL & SQLite) and offline client-generated IDs.

## Core Entities
1. **Identity & Profile:** `users`, `user_profiles`, `user_goals`, `user_settings`, `equipment`, `user_equipment`
2. **Muscle & Exercise:** `muscle_groups` (11), `muscles`, `exercises` (60+), `exercise_muscles` (many-to-many with `activation_level`: primary | secondary | stabilising), `exercise_instructions`, `exercise_media`, `favourite_exercises`
3. **Workouts & Programmes:** `workouts`, `workout_exercises`, `workout_sets`, `training_programmes`, `programme_weeks`, `programme_workouts`, `programme_assignments`, `workout_sessions`, `workout_session_exercises`, `workout_set_logs`
4. **Progression & Bands:** `resistance_bands`, `exercise_performances`, `progression_recommendations`
5. **Body Metrics:** `body_weight_entries`, `body_measurements`, `progress_photos`
6. **Nutrition & Indian Foods:** `food_sources`, `foods`, `food_nutrients`, `nutrition_targets`, `daily_nutrition_logs`, `meals`, `meal_items`, `recipes`, `meal_plans`, `meal_plan_items`
7. **Habits & Reminders:** `habits`, `habit_completions`, `reminders`, `notification_preferences`
8. **Education & Sync:** `education_articles`, `sync_operations`

## Constraints & Integrity
- Foreign keys with `ON DELETE CASCADE` for user-owned records.
- Unique constraints on `(user_id, email)`, `(exercise_id, muscle_id)`, `(habit_id, completed_date)`, `(user_id, client_operation_id)` for idempotent offline sync.
- Check constraints on positive weights, calories, sets, reps, and valid enums.
- All user-owned queries filter strictly by `current_user.id`.
