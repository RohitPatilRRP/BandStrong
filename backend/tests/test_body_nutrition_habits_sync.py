from datetime import date, timedelta
from fastapi.testclient import TestClient
from tests.conftest import register_and_login


def test_body_weight_rolling_averages_and_measurements(client: TestClient):
    auth = register_and_login(client, email="body@example.com")
    headers = auth["headers"]
    client.put("/api/v1/profile", headers=headers, json={"height_cm": 175.0, "target_weight_kg": 70.0})

    today = date.today()
    # Log 14 days of weights (first 7 days ~60.0kg, last 7 days ~60.5kg)
    for i in range(14):
        d = today - timedelta(days=13 - i)
        w = 60.0 if i < 7 else 60.5
        resp = client.post(
            "/api/v1/body/weight",
            headers=headers,
            json={"weight_kg": w, "recorded_date": str(d)},
        )
        assert resp.status_code == 201

    summary = client.get("/api/v1/body/weight", headers=headers).json()
    assert summary["weekly_average_kg"] == 60.5
    assert summary["previous_weekly_average_kg"] == 60.0
    assert summary["weekly_trend_kg"] == 0.5
    assert summary["bmi"] == 19.8

    # Measurements
    m_resp = client.post(
        "/api/v1/body/measurements",
        headers=headers,
        json={"recorded_date": str(today), "chest_cm": 94.5, "biceps_cm": 33.0},
    )
    assert m_resp.status_code == 201

    # Zero measurements rejected
    bad_m = client.post("/api/v1/body/measurements", headers=headers, json={"recorded_date": str(today)})
    assert bad_m.status_code == 400

    # Photo upload without consent rejected
    no_consent = client.post(
        "/api/v1/body/photos",
        headers=headers,
        data={"recorded_date": str(today), "pose_label": "front", "consent_given": "false"},
        files={"file": ("test.png", b"\x89PNG\r\n\x1a\n", "image/png")},
    )
    assert no_consent.status_code == 400


def test_indian_foods_nutrition_engine_and_meal_plan(client: TestClient):
    auth = register_and_login(client, email="nut@example.com")
    headers = auth["headers"]

    # Vegetarian filter excludes chicken
    veg_foods = client.get("/api/v1/foods?dietary_type=vegetarian", headers=headers).json()
    assert len(veg_foods) >= 30
    assert all(f["dietary_type"] == "vegetarian" for f in veg_foods)
    assert any("Paneer" in f["name"] for f in veg_foods)

    # Calculate BMR / TDEE / surplus
    calc = client.post(
        "/api/v1/nutrition/calculate",
        headers=headers,
        json={
            "age": 25,
            "sex": "male",
            "height_cm": 175.0,
            "weight_kg": 62.0,
            "activity_level": "moderate",
            "goal": "weight_gain",
            "surplus_kcal": 300.0,
            "protein_g_per_kg": 1.8,
            "save_target": True,
        },
    )
    assert calc.status_code == 200
    c_data = calc.json()
    assert c_data["calorie_surplus"] == 300.0
    assert c_data["protein_g"] == 111.6
    assert "Estimate" in c_data["estimation_method"]

    # Log food
    today = str(date.today())
    log_resp = client.post(
        "/api/v1/nutrition/logs",
        headers=headers,
        json={
            "log_date": today,
            "meal_slot": "breakfast",
            "food_id": "food-banana-peanut-shake",
            "servings": 1.0,
        },
    )
    assert log_resp.status_code == 201

    daily = client.get(f"/api/v1/nutrition/logs?log_date={today}", headers=headers).json()
    assert daily["total_calories"] == 368.0
    assert daily["total_protein_g"] == 13.5

    # Meal plan & shopping list
    plan = client.post(
        "/api/v1/nutrition/meal-plans",
        headers=headers,
        json={
            "name": "Veg Mass Gain Week",
            "dietary_preference": "vegetarian",
            "days_count": 7,
            "items": [
                {"day_index": 1, "meal_slot": "breakfast", "food_id": "food-kanda-poha", "servings": 1},
                {"day_index": 2, "meal_slot": "breakfast", "food_id": "food-kanda-poha", "servings": 1},
                {"day_index": 1, "meal_slot": "lunch", "food_id": "food-paneer-bhurji", "servings": 1},
            ],
        },
    ).json()
    shop = client.get(f"/api/v1/nutrition/meal-plans/{plan['id']}/shopping-list", headers=headers).json()
    assert any(item["food_id"] == "food-kanda-poha" and item["total_quantity"] == 2.0 for item in shop["items"])


def test_habits_reminders_education_analytics_coach_and_sync(client: TestClient):
    auth = register_and_login(client, email="all@example.com")
    headers = auth["headers"]

    # New user analytics are honestly zeroed
    empty_analytics = client.get("/api/v1/analytics/summary", headers=headers).json()
    assert empty_analytics["workout_analytics"]["completed_sessions"] == 0
    assert empty_analytics["nutrition_analytics"]["days_logged"] == 0

    # Habits
    today = date.today()
    habits = client.get(f"/api/v1/habits?target_date={today}", headers=headers).json()
    assert len(habits) >= 10
    for h in habits[:5]:
        t = client.post(
            f"/api/v1/habits/{h['id']}/toggle",
            headers=headers,
            json={"completed_date": str(today)},
        )
        assert t.status_code == 200
    stats = client.get(f"/api/v1/habits/stats?reference_date={today}", headers=headers).json()
    assert stats["current_streak_days"] >= 1

    # Reminders
    rem = client.post(
        "/api/v1/reminders",
        headers=headers,
        json={"reminder_type": "workout", "title": "Evening Band Session", "time_hhmm": "18:30"},
    ).json()
    snoozed = client.post(f"/api/v1/reminders/{rem['id']}/snooze?minutes=15", headers=headers)
    assert snoozed.status_code == 200
    assert snoozed.json()["snoozed_until"] is not None

    # Education (12 categories)
    articles = client.get("/api/v1/education/articles").json()
    assert len(articles) == 12

    # Coach insights
    coach = client.get("/api/v1/coach/insights", headers=headers).json()
    assert len(coach["insights"]) >= 1

    # Offline Sync Batch Idempotency
    op_id = "offline-op-123"
    batch_payload = {
        "operations": [
            {
                "client_operation_id": op_id,
                "operation_type": "log_weight",
                "payload": {"weight_kg": 64.2, "recorded_date": str(today), "notes": "Synced offline"},
            }
        ]
    }
    first_sync = client.post("/api/v1/sync/batch", headers=headers, json=batch_payload).json()
    assert op_id in first_sync["processed_ids"]
    assert len(first_sync["skipped_duplicates"]) == 0

    second_sync = client.post("/api/v1/sync/batch", headers=headers, json=batch_payload).json()
    assert op_id in second_sync["skipped_duplicates"]

    weights = client.get("/api/v1/body/weight", headers=headers).json()
    assert len(weights["entries"]) == 1


def test_sync_accepts_a_duplicate_operation_in_the_same_batch(client: TestClient):
    headers = register_and_login(client)["headers"]
    operation = {
        "client_operation_id": "repeated-weight",
        "operation_type": "log_weight",
        "payload": {"weight_kg": 64.2, "recorded_date": str(date.today())},
    }
    response = client.post("/api/v1/sync/batch", headers=headers, json={"operations": [operation, operation]})
    assert response.status_code == 200
    assert response.json()["skipped_duplicates"] == ["repeated-weight"]
    weights = client.get("/api/v1/body/weight", headers=headers).json()
    assert len(weights["entries"]) == 1
