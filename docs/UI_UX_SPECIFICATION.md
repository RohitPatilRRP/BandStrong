# BANDSTRONG — UI/UX Specification

## 1. Visual System
- **Theme:** Premium dark mode (`#09090B` background, `#111114` elevated surface, `#18181B` card surface, `#27272A` borders).
- **Accents:** Electric Emerald (`#10B981`) for primary actions, active states, and muscle/protein progress; Amber (`#F59E0B`) for calorie/energy & streaks; Cyan (`#06B6D4`) for hydration/recovery; Rose (`#F43F5E`) for warnings/primary muscle highlight.
- **Typography:** Inter / system sans-serif with tabular numerals (`tabular-nums`) for timers, weights, reps, and macros.
- **Layout:** Mobile-first (tested down to 320px width) with fixed bottom navigation on mobile (`Home`, `Workouts`, `Exercises`, `Nutrition`, `Profile`) and responsive sidebar on desktop (`lg:` breakpoint).

## 2. Primary Screens
1. **Home Dashboard:** Greeting, current vs target weight + rolling average trend, today's workout + Start CTA, calorie & protein progress rings, daily habit checklist, weekly streak, upcoming reminder, Personal Coach insights.
2. **Workouts:** Active programme card, weekly schedule, custom workouts list, Workout Builder (`/workouts/new`, `/workouts/:id/edit`), Band Calculator (`/bands`), Programmes (`/programs`), Guided Workout Player (`/session/:id`).
3. **Exercises:** Interactive Front/Back Anatomical SVG Muscle Map (11 clickable muscle groups), search & filter bar (muscle, equipment, difficulty, goal), favourites filter, Exercise Detail modal/page with custom SVG illustration, muscle activation breakdown, numbered steps, mistakes, and variations.
4. **Nutrition:** Daily calorie & macro progress, 6 meal slots, Indian food search with source & confidence badges, custom food creator, meal planner, weekly shopping list, BMR/TDEE/surplus calculator.
5. **Profile & More:** Biometrics, equipment selector, body statistics & weight charts (`/body`), habits & reminders (`/habits`, `/reminders`), analytics (`/analytics`), knowledge centre (`/education`), settings, data export, account deletion.
