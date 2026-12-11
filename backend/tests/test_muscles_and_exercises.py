from fastapi.testclient import TestClient
from tests.conftest import register_and_login


def test_eleven_muscle_groups_present(client: TestClient):
    resp = client.get("/api/v1/muscles/groups")
    assert resp.status_code == 200
    groups = resp.json()
    assert len(groups) == 11
    slugs = {g["slug"] for g in groups}
    expected = {
        "chest", "back", "shoulders", "biceps", "triceps", "forearms",
        "core", "glutes", "quadriceps", "hamstrings", "calves",
    }
    assert slugs == expected
    for g in groups:
        assert g["exercise_count"] >= 6
        assert len(g["primary_muscles"]) >= 1
        assert g["recovery_hours"] >= 24


def test_sixty_plus_exercises_and_activation_levels(client: TestClient):
    resp = client.get("/api/v1/exercises")
    assert resp.status_code == 200
    exercises = resp.json()
    assert len(exercises) >= 60

    chest_press = client.get("/api/v1/exercises/band-chest-press")
    assert chest_press.status_code == 200
    data = chest_press.json()
    levels = {a["activation_level"] for a in data["muscle_activations"]}
    assert "primary" in levels
    assert "secondary" in levels
    assert "stabilising" in levels
    assert data["video_url"] is None


def test_muscle_group_filter_matches_only_primary_group(client: TestClient):
    catalog = client.get("/api/v1/exercises").json()
    groups = client.get("/api/v1/muscles/groups").json()
    for group in groups:
        expected = [exercise["id"] for exercise in catalog if exercise["primary_muscle_group_id"] == group["id"]]
        for group_filter in (group["slug"], group["id"]):
            response = client.get("/api/v1/exercises", params={"muscle_group": group_filter})
            assert response.status_code == 200
            assert [exercise["id"] for exercise in response.json()] == expected
        assert group["exercise_count"] == len(expected)


def test_exercise_filtering_and_favourites_isolation(client: TestClient):
    user_a = register_and_login(client, email="a@ex.com")
    user_b = register_and_login(client, email="b@ex.com")

    # Filter by muscle group and equipment
    resp = client.get("/api/v1/exercises?muscle_group=chest&equipment=bodyweight")
    assert resp.status_code == 200
    names = [e["slug"] for e in resp.json()]
    assert "push-up" in names

    # Search
    search_resp = client.get("/api/v1/exercises?search=pallof")
    assert search_resp.status_code == 200
    assert any(e["slug"] == "band-pallof-press" for e in search_resp.json())

    # Favourite isolation
    fav_resp = client.post("/api/v1/exercises/ex-band-chest-press/favourite", headers=user_a["headers"])
    assert fav_resp.status_code == 201

    a_favs = client.get("/api/v1/exercises?favourites_only=true", headers=user_a["headers"]).json()
    b_favs = client.get("/api/v1/exercises?favourites_only=true", headers=user_b["headers"]).json()
    assert len(a_favs) == 1
    assert a_favs[0]["slug"] == "band-chest-press"
    assert len(b_favs) == 0
