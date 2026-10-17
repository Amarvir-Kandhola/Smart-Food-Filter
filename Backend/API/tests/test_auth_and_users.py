from database.mongo import INTERACTIONS, USERS
from tests.conftest import interact, set_preferences

AUTH = "/api/v1/auth"


def test_signup_creates_mongo_preferences(client, mongo_db):
    response = client.post(f"{AUTH}/signup/", json={"username": "  alice ", "password": "password123"})
    assert response.status_code == 201
    user_id = response.json()["user_id"]
    doc = mongo_db[USERS].find_one({"user_id": user_id})
    assert doc["user_name"] == "alice"
    assert doc["preferences"] == {"dietary_restrictions": [], "allergens": [], "disliked_ingredients": []}


def test_signup_validation_and_duplicates(client, register):
    assert client.post(f"{AUTH}/signup/", json={"username": "al", "password": "password123"}).status_code == 422
    assert client.post(f"{AUTH}/signup/", json={"username": "alice", "password": "short"}).status_code == 422
    register("alice")
    duplicate = client.post(f"{AUTH}/signup/", json={"username": "alice", "password": "password123"})
    assert duplicate.status_code == 400
    assert duplicate.json()["detail"] == "Username already registered"


def test_login(client, register):
    user_id, _ = register("alice")
    response = client.post(f"{AUTH}/login/", json={"username": "alice", "password": "password123"})
    body = response.json()
    assert body["user"] == {"id": user_id, "username": "alice"}
    assert body["token_type"] == "bearer"
    assert body["expires_in"] == 30 * 60
    wrong = client.post(f"{AUTH}/login/", json={"username": "alice", "password": "nope"})
    assert wrong.status_code == 401


def test_me_requires_a_valid_token(client, register):
    user_id, headers = register("alice")
    assert client.get("/api/v1/users/me", headers=headers).json() == {"id": user_id, "username": "alice"}
    assert client.get("/api/v1/users/me").status_code == 401
    assert client.get("/api/v1/users/me", headers={"Authorization": "Bearer junk"}).status_code == 401


def test_logout_revokes_the_token(client, register):
    _, headers = register("alice")
    assert client.post(f"{AUTH}/logout/", headers=headers).status_code == 200
    response = client.get("/api/v1/users/me", headers=headers)
    assert response.status_code == 401
    assert response.json()["detail"] == "Token has been revoked"


def test_users_cannot_access_each_other(client, register):
    alice_id, _ = register("alice")
    _, bob_headers = register("bob")
    for method, path in [
        ("get", f"/api/v1/users/{alice_id}"),
        ("get", f"/api/v1/users/{alice_id}/preferences"),
        ("delete", f"/api/v1/users/{alice_id}"),
        ("get", f"/api/v1/interactions/{alice_id}"),
        ("get", f"/api/v1/recommendations/popular_recommendations/{alice_id}"),
        ("get", f"/api/v1/foods/recommendations?user_id={alice_id}"),
    ]:
        assert getattr(client, method)(path, headers=bob_headers).status_code == 403, path


def test_password_reset_flow(client, register):
    _, access_headers = register("alice")
    token = client.post(f"{AUTH}/reset-password/", json={"username": "alice"}).json()["reset_token"]

    # A reset token is not an access token, and vice versa
    assert client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401
    access_token = access_headers["Authorization"].split()[1]
    as_reset = client.post(f"{AUTH}/reset-password/confirm/", json={"token": access_token, "new_password": "newpass123"})
    assert as_reset.status_code == 400

    confirm = client.post(f"{AUTH}/reset-password/confirm/", json={"token": token, "new_password": "newpass123"})
    assert confirm.status_code == 200
    reused = client.post(f"{AUTH}/reset-password/confirm/", json={"token": token, "new_password": "another123"})
    assert reused.status_code == 400
    assert "already been used" in reused.json()["detail"]

    assert client.post(f"{AUTH}/login/", json={"username": "alice", "password": "newpass123"}).status_code == 200
    assert client.post(f"{AUTH}/reset-password/", json={"username": "nobody"}).status_code == 404


def test_preferences_round_trip_and_validation(client, register):
    user_id, headers = register("alice")
    url = f"/api/v1/users/{user_id}/preferences"
    empty = {"dietary_restrictions": [], "allergens": [], "disliked_ingredients": []}
    assert client.get(url, headers=headers).json() == {"preferences": empty}

    set_preferences(client, user_id, headers, dietary_restrictions=["Vegan", "vegan"], allergens=["Milk"],
                    disliked_ingredients=[" olives ", ""])
    expected = {"dietary_restrictions": ["vegan"], "allergens": ["milk"], "disliked_ingredients": ["olives"]}
    assert client.get(url, headers=headers).json() == {"preferences": expected}

    bad = client.put(url, json={"dietary_restrictions": ["carnivore"]}, headers=headers)
    assert bad.status_code == 422


def test_preference_options(client):
    options = client.get("/api/v1/users/preference-options").json()
    assert "vegan" in options["dietary_restrictions"]
    assert "peanuts" in options["allergens"]


def test_delete_account_removes_everything(client, register, products, mongo_db):
    user_id, headers = register("alice")
    interact(client, headers, products[0]["product_id"], "liked")
    response = client.delete(f"/api/v1/users/{user_id}", headers=headers)
    assert response.status_code == 200
    assert response.json()["interactions_removed"] == 1
    assert mongo_db[USERS].count_documents({"user_id": user_id}) == 0
    assert mongo_db[INTERACTIONS].count_documents({"user_id": user_id}) == 0
    assert client.post(f"{AUTH}/login/", json={"username": "alice", "password": "password123"}).status_code == 401

    # The old token must not work for someone who registers the same name afterwards
    client.post(f"{AUTH}/signup/", json={"username": "alice", "password": "password123"})
    assert client.get("/api/v1/users/me", headers=headers).status_code == 401
