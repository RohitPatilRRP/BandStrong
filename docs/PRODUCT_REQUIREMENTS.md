# BANDSTRONG — Product Requirements Document

**Tagline:** Build Strength. Gain Muscle. Track Progress.  
**Target Market:** India (default units: kg, cm, kcal; default cuisine: Indian; default currency: INR where relevant).

## 1. Core Vision
BANDSTRONG is an offline-first Progressive Web Application (PWA) for building muscle and gaining healthy body weight at home using resistance bands (loop, long, tube with handles, door anchors), dumbbells, and bodyweight exercises.

## 2. Functional Modules
1. **Authentication & Profile:** Registration, JWT auth (access + refresh), user profile, equipment inventory, training preferences, data export, account deletion.
2. **Muscle Groups & Exercise Library:** All 11 muscle groups (Chest, Back, Shoulders, Biceps, Triceps, Forearms, Core/Abs, Glutes, Quadriceps, Hamstrings, Calves) with front/back anatomical SVG maps, primary/secondary/stabilising activation, and 60+ seeded exercises with step-by-step instructions, breathing, tempo, common mistakes, variations, and custom SVG illustrations.
3. **Personalised Programmes:** 8 built-in programmes + constraint-based generator respecting weekly frequency, recovery windows (no back-to-back hard sessions on same primary muscle), equipment, and experience level.
4. **Custom Workout Builder:** Create/edit/duplicate/schedule workouts, configure sets/reps/rest/tempo/band resistance/notes, calculate estimated duration.
5. **Guided Workout Player:** Distraction-free execution, custom rest timer, audio cues, Web Speech API voice guidance (rate/voice/toggle), local session persistence across refreshes, set-level logging.
6. **Resistance Band Calculator:** Single/combined band calculation, stretch %, manufacturer profiles, explicit disclaimer that band colour is not a universal resistance standard.
7. **Progressive Overload Engine:** Configurable double-progression recommendations (reps -> sets -> resistance -> harder variation -> deload/recovery) with explainable reasoning and accept/reject/modify actions.
8. **Body Statistics:** Weight and 8 circumference measurements, BMI, 7-day/30-day rolling averages (never treating a single daily reading as tissue gain), target tracking, optional private progress photos with consent.
9. **Weight Gain & Nutrition Engine:** Mifflin-St Jeor BMR, TDEE, conservative surplus (250–400 kcal/day), configurable protein (1.6–2.2 g/kg/day), IFCT-referenced Indian food database with source & confidence metadata, meal planner (6 slots), recipe builder, ingredient substitution, weekly shopping list.
10. **Daily Habits & Reminders:** Customisable daily checklist, non-destructive historical streaks, configurable reminders with Web Push + in-app fallback and honest iOS/browser limitation disclosure.
11. **Fitness Knowledge Centre & Personal Coach:** 12 educational categories with beginner learning paths; deterministic, explainable coaching rules analysing training volume, weight trend, nutrition adherence, and recovery.
12. **Analytics & Offline PWA:** Derived-only charts with honest empty states, IndexedDB persistence, offline workout/habit/meal logging, and background/online sync queue.
