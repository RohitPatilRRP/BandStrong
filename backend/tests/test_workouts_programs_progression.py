from fastapi.testclient import TestClient
from tests.conftest import register_and_login


def test_builtin_programmes_and_generator_recovery_constraint(client: TestClient):
    auth = register_and_login(client, email="prog@example.com")
    headers = auth["headers"]

    progs = client.get("/api/v1/programs", headers=headers).json()
    built_in = [p for p in progs if p["is_built_in"]]
    assert len(built_in) == 9

    # Generate personalised 4-day programme
    gen_resp = client.post(
        "/api/v1/programs/generate",
        headers=headers,
        json={
            "goal": "weight_gain",
            "experience_level": "intermediate",
            "available_equipment": ["long_resistance_band", "resistance_loop_band", "bodyweight"],
            "days_per_week": 4,
            "session_minutes": 45,
            "duration_weeks": 8,
        },
    )
    assert gen_resp.status_code == 201
    gen = gen_resp.json()
    assert len(gen["schedule"]) == 4

    # Verify consecutive days (e.g. Day 1 -> Day 2) do not share primary muscle groups
    day1_muscles = set(gen["schedule"][0]["target_muscle_groups"])
    day2_muscles = set(gen["schedule"][1]["target_muscle_groups"])
    assert day1_muscles.isdisjoint(day2_muscles)

    # Assign, pause, resume, restart
    assign = client.post(f"/api/v1/programs/{gen['id']}/assign", headers=headers).json()
    assert assign["status"] == "active"

    paused = client.post(
        f"/api/v1/programs/assignments/{assign['id']}/status",
        headers=headers,
        json={"status": "paused"},
    ).json()
    assert paused["status"] == "paused"

    restarted = client.post(
        f"/api/v1/programs/assignments/{assign['id']}/status",
        headers=headers,
        json={"status": "restart"},
    ).json()
    assert restarted["status"] == "active"
    assert restarted["current_week"] == 1


def test_fashnex_programme_has_three_phases_and_saves_training_week(client: TestClient):
    headers = register_and_login(client)["headers"]
    programmes = client.get("/api/v1/programs", headers=headers).json()
    programme = next(item for item in programmes if item["slug"] == "fashnex-12-week")
    assert programme["duration_weeks"] == 12
    exercises = {item["id"] for item in client.get("/api/v1/exercises").json()}
    for first_week in (1, 5, 9):
        days = [day for day in programme["schedule"] if day["start_week"] == first_week]
        assert [day["day_number"] for day in days] == [1, 3, 5]
        assert all(day["end_week"] == first_week + 3 for day in days)
        assert all(move["exercise_id"] in exercises for day in days for move in day["exercises"])
    assert programme["schedule"][0]["exercises"][0]["sets"] == 2
    assert programme["schedule"][3]["exercises"][0]["sets"] == 3

    assignment = client.post(f"/api/v1/programs/{programme['id']}/assign", headers=headers).json()
    assert assignment["total_planned_workouts"] == 36
    url = f"/api/v1/programs/assignments/{assignment['id']}/week"
    assert client.put(url, headers=headers, json={"week": 13}).status_code == 422
    assert client.put(url, headers=headers, json={"week": 5}).status_code == 200
    assert client.get("/api/v1/programs/active", headers=headers).json()["current_week"] == 5
    other_headers = register_and_login(client, email="other@example.com")["headers"]
    assert client.put(url, headers=other_headers, json={"week": 9}).status_code == 404


def test_workout_builder_session_execution_and_progression(client: TestClient):
    auth = register_and_login(client, email="lift@example.com")
    headers = auth["headers"]

    # Create custom workout
    wk_resp = client.post(
        "/api/v1/workouts",
        headers=headers,
        json={
            "name": "Upper Band Power",
            "exercises": [
                {
                    "exercise_id": "ex-band-chest-press",
                    "order_index": 0,
                    "sets": 3,
                    "target_reps": "10-12",
                    "rest_seconds": 60,
                    "band_resistance": "Medium Red Band",
                },
                {
                    "exercise_id": "ex-seated-band-row",
                    "order_index": 1,
                    "sets": 3,
                    "target_reps": "10-12",
                    "rest_seconds": 60,
                },
            ],
        },
    )
    assert wk_resp.status_code == 201
    wk = wk_resp.json()
    assert wk["estimated_duration_minutes"] >= 10

    # Duplicate workout
    dup_resp = client.post(f"/api/v1/workouts/{wk['id']}/duplicate", headers=headers)
    assert dup_resp.status_code == 201
    assert "(Copy)" in dup_resp.json()["name"]

    # Run 2 sessions hitting 12+ reps with RPE 8.0 to trigger double progression
    for session_num in range(2):
        sess = client.post("/api/v1/sessions/start", headers=headers, json={"workout_id": wk["id"]}).json()
        for s in range(1, 4):
            log_resp = client.post(
                f"/api/v1/sessions/{sess['id']}/log-set",
                headers=headers,
                json={
                    "exercise_id": "ex-band-chest-press",
                    "client_set_id": f"s{session_num}-set{s}",
                    "set_number": s,
                    "reps_completed": 12,
                    "resistance_kg_est": 15.0,
                    "rpe": 8.0,
                },
            )
            assert log_resp.status_code == 201
            # Duplicate client_set_id is idempotent
            dup_log = client.post(
                f"/api/v1/sessions/{sess['id']}/log-set",
                headers=headers,
                json={
                    "exercise_id": "ex-band-chest-press",
                    "client_set_id": f"s{session_num}-set{s}",
                    "set_number": s,
                    "reps_completed": 12,
                },
            )
            assert dup_log.status_code == 201

        comp = client.post(
            f"/api/v1/sessions/{sess['id']}/complete",
            headers=headers,
            json={"duration_seconds": 1800},
        )
        assert comp.status_code == 200
        assert comp.json()["status"] == "completed"
        assert len(comp.json()["set_logs"]) == 3

    # Check progression recommendation
    recs = client.get("/api/v1/progression/recommendations", headers=headers).json()
    assert len(recs) >= 1
    chest_rec = next(r for r in recs if r["exercise_id"] == "ex-band-chest-press")
    assert chest_rec["recommendation_type"] == "increase_resistance"

    # Accept recommendation
    acc = client.post(
        f"/api/v1/progression/recommendations/{chest_rec['id']}/respond",
        headers=headers,
        json={"status": "accepted", "user_note": "Switching to Heavy Black band next session"},
    )
    assert acc.status_code == 200
    assert acc.json()["status"] == "accepted"


def test_sample_workouts_and_clone(client: TestClient):
    auth = register_and_login(client, email="sample@example.com")
    headers = auth["headers"]

    samples = client.get("/api/v1/workouts/samples").json()
    assert len(samples) == 8
    slugs = {s["slug"] for s in samples}
    assert "full-body-band-starter" in slugs
    assert "upper-body-strength-mass" in slugs
    assert "lower-body-glutes-builder" in slugs

    cloned = client.post("/api/v1/workouts/samples/full-body-band-starter/clone", headers=headers)
    assert cloned.status_code == 201
    assert cloned.json()["name"] == "Full Body Band Starter"
    assert len(cloned.json()["exercises"]) == 5


def test_resistance_band_calculator(client: TestClient):
    auth = register_and_login(client, email="band@example.com")
    headers = auth["headers"]

    # Save custom band
    band_resp = client.post(
        "/api/v1/bands",
        headers=headers,
        json={
            "name": "Home Loop Red",
            "band_type": "loop",
            "colour": "Red",
            "manufacturer": "Boldfit",
            "min_resistance_kg": 7.0,
            "max_resistance_kg": 16.0,
            "initial_length_cm": 104.0,
        },
    )
    assert band_resp.status_code == 201

    calc = client.post(
        "/api/v1/bands/calculate",
        json={
            "bands": [
                {"name": "Red", "min_resistance_kg": 7.0, "max_resistance_kg": 16.0, "initial_length_cm": 104.0},
                {"name": "Black", "min_resistance_kg": 11.0, "max_resistance_kg": 29.0, "initial_length_cm": 104.0},
            ],
            "stretch_percentage": 150,
        },
    )
    assert calc.status_code == 200
    data = calc.json()
    assert data["estimated_total_kg"] == 45.0
    assert "does not represent a universal resistance standard" in data["disclaimer"]
