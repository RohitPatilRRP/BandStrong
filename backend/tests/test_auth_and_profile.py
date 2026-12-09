from fastapi.testclient import TestClient
from tests.conftest import register_and_login


def test_health_endpoint(client: TestClient):
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_register_login_refresh_and_profile(client: TestClient):
    auth = register_and_login(client)
    headers = auth["headers"]

    # Duplicate email fails
    dup = client.post(
        "/api/v1/auth/register",
        json={"email": "arjun@example.com", "password": "StrongPass123!", "full_name": "Arjun"},
    )
    assert dup.status_code == 409

    # Login succeeds
    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "arjun@example.com", "password": "StrongPass123!"},
    )
    assert login_resp.status_code == 200
    tokens = login_resp.json()
    assert "access_token" in tokens
    assert "refresh_token" in tokens

    # Refresh succeeds
    refresh_resp = client.post("/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert refresh_resp.status_code == 200
    assert "access_token" in refresh_resp.json()

    # Profile update
    update_resp = client.put(
        "/api/v1/profile",
        headers=headers,
        json={
            "age": 26,
            "sex": "male",
            "height_cm": 175.0,
            "current_weight_kg": 62.5,
            "target_weight_kg": 70.0,
            "primary_goal": "weight_gain",
            "experience_level": "beginner",
            "dietary_preference": "vegetarian",
            "available_equipment": ["resistance_loop_band", "dumbbells", "bodyweight"],
        },
    )
    assert update_resp.status_code == 200
    profile = update_resp.json()
    assert profile["current_weight_kg"] == 62.5
    assert profile["target_weight_kg"] == 70.0
    assert profile["dietary_preference"] == "vegetarian"

    # Settings update
    settings_resp = client.put(
        "/api/v1/settings",
        headers=headers,
        json={"voice_guidance_enabled": True, "voice_rate": 1.1, "default_rest_seconds": 75},
    )
    assert settings_resp.status_code == 200
    assert settings_resp.json()["default_rest_seconds"] == 75

    # Export data
    export_resp = client.get("/api/v1/users/me/export", headers=headers)
    assert export_resp.status_code == 200
    assert export_resp.json()["user"]["email"] == "arjun@example.com"


def test_user_data_isolation_and_account_deletion(client: TestClient):
    user_a = register_and_login(client, email="usera@example.com", full_name="User A")
    user_b = register_and_login(client, email="userb@example.com", full_name="User B")

    client.put("/api/v1/profile", headers=user_a["headers"], json={"current_weight_kg": 60.0})
    client.put("/api/v1/profile", headers=user_b["headers"], json={"current_weight_kg": 80.0})

    prof_a = client.get("/api/v1/profile", headers=user_a["headers"]).json()
    prof_b = client.get("/api/v1/profile", headers=user_b["headers"]).json()
    assert prof_a["current_weight_kg"] == 60.0
    assert prof_b["current_weight_kg"] == 80.0

    # Delete user A
    del_resp = client.delete("/api/v1/users/me", headers=user_a["headers"])
    assert del_resp.status_code == 204

    # User A token is now invalid
    me_after = client.get("/api/v1/users/me", headers=user_a["headers"])
    assert me_after.status_code == 401
