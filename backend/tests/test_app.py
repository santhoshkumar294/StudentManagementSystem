"""Offline tests: they never contact Supabase. Run with:  pytest"""
import pytest

from app import ApiError, create_app, search_filter, validate_student

GOOD = {
    "roll_number": " 23a91a0501 ", "full_name": "Sample Student",
    "email": "Sample@Example.com", "branch": "CSE", "year": "2",
    "marks": "81.5", "attendance": 90,
}


@pytest.fixture
def client():
    return create_app().test_client()


def test_health(client):
    assert client.get("/api/health").get_json() == {"status": "ok"}


@pytest.mark.parametrize("method,path", [
    ("get", "/api/students"), ("post", "/api/students"),
    ("get", "/api/stats"), ("get", "/api/auth/me"),
    ("delete", "/api/students/11111111-1111-1111-1111-111111111111"),
])
def test_protected_routes_need_a_token(client, method, path):
    assert getattr(client, method)(path).status_code == 401


def test_login_requires_fields(client):
    assert client.post("/api/auth/login", json={}).status_code == 422


def test_validation_cleans_input():
    clean = validate_student(GOOD)
    assert clean["roll_number"] == "23A91A0501"
    assert clean["email"] == "sample@example.com"
    assert clean["year"] == 2 and clean["marks"] == 81.5
    assert clean["phone"] is None


@pytest.mark.parametrize("field,value", [
    ("marks", 101), ("marks", "nan"), ("marks", ""), ("attendance", -1),
    ("year", 5), ("year", 2.5), ("branch", "XYZ"), ("email", "nope"),
    ("full_name", " "), ("date_of_birth", "2999-01-01"), ("phone", "abc"),
])
def test_validation_rejects_bad_values(field, value):
    with pytest.raises(ApiError) as error:
        validate_student({**GOOD, field: value})
    assert field in error.value.fields


def test_search_cannot_inject_filters():
    result = search_filter('x",branch.eq.CSE,(%*')
    assert result.count(".ilike.") == 3
    assert '",branch' not in result and "(" not in result
    assert search_filter("%%%") is None


def test_validation_rejects_boolean_year():
    with pytest.raises(ApiError) as error:
        validate_student({**GOOD, "year": True})
    assert "year" in error.value.fields


@pytest.mark.parametrize("url,key", [
    ("https://YOUR-PROJECT-REF.supabase.co", "sb_publishable_xxxxxxxxxxxxxxxx"),
    ("https://<your-real-project-ref>.supabase.co", "sb_publishable_<your-real-key>"),
])
def test_missing_env_config_returns_503(client, monkeypatch, url, key):
    import database

    monkeypatch.setenv("SUPABASE_URL", url)
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", key)
    resp = client.post("/api/auth/login", json={"email": "admin@example.com", "password": "password123"})
    assert resp.status_code == 503
    assert "SUPABASE_URL" in resp.get_json()["error"]
    with pytest.raises(database.ConfigError):
        database._settings()


def test_create_student_success_and_empty_insert(client, monkeypatch):
    import types
    import database

    inserted = []

    class FakeQuery:
        def __init__(self, table):
            self.table = table
            self._action = None
            self._payload = None

        def select(self, *args, **kwargs):
            self._action = "select"
            return self

        def eq(self, *args, **kwargs):
            return self

        def limit(self, *args, **kwargs):
            return self

        def insert(self, payload):
            self._action = "insert"
            self._payload = payload
            return self

        def execute(self):
            if self.table == "profiles":
                return types.SimpleNamespace(data=[{
                    "id": "11111111-1111-1111-1111-111111111111",
                    "email": "admin@example.com",
                    "full_name": "College Admin",
                    "role": "admin",
                }])
            if self._action == "insert":
                if inserted == ["empty"]:
                    return types.SimpleNamespace(data=[])
                row = {**self._payload, "id": "22222222-2222-2222-2222-222222222222", "grade": "A+"}
                inserted.append(row)
                return types.SimpleNamespace(data=[row])
            return types.SimpleNamespace(data=[])

    class FakeClient:
        def __init__(self):
            self.auth = types.SimpleNamespace(
                get_user=lambda token: types.SimpleNamespace(
                    user=types.SimpleNamespace(id="11111111-1111-1111-1111-111111111111")
                )
            )

        def table(self, name):
            return FakeQuery(name)

    fake = FakeClient()
    monkeypatch.setattr(database, "auth_client", lambda: fake)
    monkeypatch.setattr(database, "user_client", lambda token: fake)

    headers = {"Authorization": "Bearer test-token"}
    ok = client.post("/api/students", json=GOOD, headers=headers)
    assert ok.status_code == 201
    assert ok.get_json()["student"]["roll_number"] == "23A91A0501"
    assert ok.get_json()["student"]["grade"] == "A+"

    inserted[:] = ["empty"]
    empty = client.post("/api/students", json=GOOD, headers=headers)
    assert empty.status_code == 500
    assert "not saved" in empty.get_json()["error"].lower()


@pytest.mark.parametrize("code,expected_status,needle", [
    ("42501", 403, "make_admin.sql"),
    ("PGRST205", 500, "schema.sql"),
    ("23505", 409, "already exists"),
])
def test_database_error_messages(client, monkeypatch, code, expected_status, needle):
    import types
    from postgrest.exceptions import APIError
    import database

    class FakeQuery:
        def __init__(self, table):
            self.table = table

        def select(self, *args, **kwargs):
            return self

        def eq(self, *args, **kwargs):
            return self

        def limit(self, *args, **kwargs):
            return self

        def insert(self, payload):
            return self

        def execute(self):
            if self.table == "profiles":
                return types.SimpleNamespace(data=[{
                    "id": "11111111-1111-1111-1111-111111111111",
                    "email": "admin@example.com",
                    "full_name": "College Admin",
                    "role": "admin",
                }])
            raise APIError({"code": code, "message": "err", "details": "roll_number"})

    class FakeClient:
        def __init__(self):
            self.auth = types.SimpleNamespace(
                get_user=lambda token: types.SimpleNamespace(
                    user=types.SimpleNamespace(id="11111111-1111-1111-1111-111111111111")
                )
            )

        def table(self, name):
            return FakeQuery(name)

    fake = FakeClient()
    monkeypatch.setattr(database, "auth_client", lambda: fake)
    monkeypatch.setattr(database, "user_client", lambda token: fake)

    resp = client.post("/api/students", json=GOOD, headers={"Authorization": "Bearer test-token"})
    assert resp.status_code == expected_status
    assert needle in resp.get_json()["error"]
