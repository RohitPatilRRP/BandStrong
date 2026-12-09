# BANDSTRONG — API Specification

Base URL: `/api/v1`  
Auth: Bearer JWT (`Authorization: Bearer <access_token>`), refresh via `POST /auth/refresh`.

## Endpoints Summary
- **Auth & Users:** `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `GET /users/me`, `GET /users/me/export`, `DELETE /users/me`
- **Profile & Settings:** `GET/PUT /profile`, `GET/PUT /settings`, `GET /equipment`, `PUT /profile/equipment`
- **Muscles & Exercises:** `GET /muscles/groups`, `GET /muscles/groups/{id}`, `GET /exercises`, `GET /exercises/{id}`, `POST/DELETE /exercises/{id}/favourite`
- **Workouts & Sessions:** `GET/POST /workouts`, `GET/PUT/DELETE /workouts/{id}`, `POST /workouts/{id}/duplicate`, `POST /sessions/start`, `GET /sessions/{id}`, `POST /sessions/{id}/log-set`, `POST /sessions/{id}/complete`, `POST /sessions/{id}/cancel`, `GET /sessions/history`
- **Programmes:** `GET /programs`, `POST /programs/generate`, `POST /programs/{id}/assign`, `POST /programs/assignments/{id}/status`, `GET /programs/active`
- **Bands & Progression:** `GET/POST/DELETE /bands`, `POST /bands/calculate`, `GET /progression/recommendations`, `POST /progression/recommendations/{id}/respond`
- **Body Metrics:** `GET/POST /body/weight`, `DELETE /body/weight/{id}`, `GET/POST /body/measurements`, `DELETE /body/measurements/{id}`, `GET/POST/DELETE /body/photos`
- **Foods & Nutrition:** `GET/POST /foods`, `GET /foods/{id}`, `GET/PUT /nutrition/targets`, `POST /nutrition/calculate`, `GET/POST /nutrition/logs`, `DELETE /nutrition/logs/{id}`, `GET/POST /nutrition/meal-plans`, `GET /nutrition/meal-plans/{id}/shopping-list`
- **Habits & Reminders:** `GET/POST /habits`, `POST /habits/{id}/toggle`, `GET /habits/stats`, `GET/POST/PUT/DELETE /reminders`, `POST /reminders/{id}/snooze`, `GET/PUT /reminders/preferences`
- **Education, Analytics & Coach:** `GET /education/articles`, `GET /education/articles/{slug}`, `GET /analytics/summary`, `GET /coach/insights`
- **Offline Sync:** `POST /sync/batch`
- **Health:** `GET /health`
