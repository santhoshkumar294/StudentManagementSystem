"""EduManage REST API: React -> Flask (this file) -> Supabase."""
import os
import re
import time
from collections import defaultdict, deque
from datetime import date
from functools import wraps

import httpx
from flask import Flask, g, jsonify, request
from flask_cors import CORS
from postgrest.exceptions import APIError
from supabase_auth.errors import AuthApiError, AuthError, AuthRetryableError
from werkzeug.exceptions import HTTPException

import database

BRANCHES = ["CSE", "IT", "ECE", "EEE", "MECH", "CIVIL"]
YEARS = [1, 2, 3, 4]
GENDERS = ["Female", "Male", "Other"]
SORT_FIELDS = {"created_at", "full_name", "roll_number", "marks", "attendance", "year"}
UUID_RULE = "<uuid:student_id>"

ROLL_RE = re.compile(r"^[A-Z0-9/-]{3,20}$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_RE = re.compile(r"^[0-9+ -]{7,20}$")


class ApiError(Exception):
    def __init__(self, message, status=400, fields=None):
        super().__init__(message)
        self.message, self.status, self.fields = message, status, fields


# ---------------------------------------------------------------- validation
def validate_student(data):
    """Return a clean dict ready for the database, or raise ApiError."""
    if not isinstance(data, dict):
        raise ApiError("Send a JSON object.")
    errors, clean = {}, {}

    def text(name):
        value = data.get(name)
        return value.strip() if isinstance(value, str) else ""

    clean["roll_number"] = text("roll_number").upper()
    if not ROLL_RE.match(clean["roll_number"]):
        errors["roll_number"] = "Use 3-20 letters, numbers, / or -."

    clean["full_name"] = text("full_name")
    if not 2 <= len(clean["full_name"]) <= 100:
        errors["full_name"] = "Name must be 2-100 characters."

    clean["email"] = text("email").lower()
    if not EMAIL_RE.match(clean["email"]) or len(clean["email"]) > 254:
        errors["email"] = "Enter a valid email address."

    clean["phone"] = text("phone") or None
    if clean["phone"] and not PHONE_RE.match(clean["phone"]):
        errors["phone"] = "Use 7-20 digits, spaces, + or -."

    clean["gender"] = text("gender") or None
    if clean["gender"] and clean["gender"] not in GENDERS:
        errors["gender"] = "Choose a listed option."

    clean["date_of_birth"] = text("date_of_birth") or None
    if clean["date_of_birth"]:
        try:
            born = date.fromisoformat(clean["date_of_birth"])
            if not date(1950, 1, 1) <= born <= date.today():
                raise ValueError
            clean["date_of_birth"] = born.isoformat()
        except ValueError:
            errors["date_of_birth"] = "Enter a real past date."

    clean["branch"] = text("branch")
    if clean["branch"] not in BRANCHES:
        errors["branch"] = "Choose a branch."

    try:
        raw_year = data.get("year")
        if isinstance(raw_year, bool):
            raise ValueError
        year = float(raw_year)
        if year not in YEARS:
            raise ValueError
        clean["year"] = int(year)
    except (TypeError, ValueError):
        errors["year"] = "Choose year 1-4."

    for name, label in (("marks", "Marks"), ("attendance", "Attendance")):
        raw = data.get(name)
        try:
            if isinstance(raw, bool):
                raise ValueError
            number = float(raw)
            if not 0 <= number <= 100:  # also rejects NaN
                raise ValueError
            clean[name] = round(number, 2)
        except (TypeError, ValueError):
            errors[name] = f"{label} must be a number from 0 to 100."

    clean["address"] = text("address") or None
    if clean["address"] and len(clean["address"]) > 300:
        errors["address"] = "Keep the address under 300 characters."

    if errors:
        raise ApiError("Please correct the highlighted fields.", 422, errors)
    return clean


def search_filter(term):
    """Build a safe PostgREST 'or' filter from free text."""
    term = re.sub(r"[^\w\s@.\-/']", "", term).strip()[:60]
    if not term:
        return None
    # "_" is a LIKE wildcard: escape it (backslash doubled inside quotes).
    pattern = term.replace("_", "\\\\_")
    return ",".join(f'{col}.ilike."%{pattern}%"'
                    for col in ("full_name", "email", "roll_number"))


def json_body():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ApiError("Send a JSON object.")
    return data


def int_arg(name, default, low, high):
    try:
        return max(low, min(high, int(request.args.get(name, default))))
    except ValueError:
        return default


# ---------------------------------------------------------------- auth helpers
def get_profile(client, user_id):
    rows = client.table("profiles").select("id,email,full_name,role") \
        .eq("id", user_id).limit(1).execute().data
    return rows[0] if rows else None


def require_admin(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        token = header[7:].strip() if header.startswith("Bearer ") else ""
        if not token:
            raise ApiError("Please sign in.", 401)
        try:
            result = database.auth_client().auth.get_user(token)
        except AuthRetryableError:
            raise
        except AuthError:
            raise ApiError("Your session has expired. Please sign in again.", 401)
        if not result or not result.user:
            raise ApiError("Please sign in.", 401)
        g.token = token
        g.db = database.user_client(token)
        g.profile = get_profile(g.db, result.user.id)
        if not g.profile or g.profile["role"] != "admin":
            raise ApiError("Administrator access is required.", 403)
        return view(*args, **kwargs)
    return wrapper


def session_payload(session, profile):
    return {
        "access_token": session.access_token,
        "refresh_token": session.refresh_token,
        "user": profile,
    }


# ---------------------------------------------------------------- application
def create_app():
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = 64 * 1024
    origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")]
    CORS(app, resources={r"/api/*": {"origins": origins}})

    # Slows password guessing. Per process and in memory; use a shared store
    # such as Redis if you run several servers.
    login_attempts = defaultdict(deque)

    def throttle(key, limit=10, window=300):
        now, hits = time.monotonic(), login_attempts[key]
        while hits and now - hits[0] > window:
            hits.popleft()
        if len(hits) >= limit:
            raise ApiError("Too many attempts. Wait a few minutes and try again.", 429)
        hits.append(now)

    @app.after_request
    def security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Cache-Control"] = "no-store"
        return response

    # ------------------------------------------------ errors
    def failure(message, status, fields=None):
        body = {"error": message}
        if fields:
            body["fields"] = fields
        return jsonify(body), status

    @app.errorhandler(ApiError)
    def on_api_error(e):
        return failure(e.message, e.status, e.fields)

    @app.errorhandler(database.ConfigError)
    def on_config_error(e):
        app.logger.error("Configuration error: %s", e)
        return failure(str(e), 503)

    @app.errorhandler(APIError)
    def on_database_error(e):
        if e.code == "23505":  # unique violation
            field = "email" if "email" in f"{e.message} {e.details}" else "roll_number"
            label = "email" if field == "email" else "roll number"
            return failure(f"A student with this {label} already exists.", 409,
                           {field: "Already in use."})
        if e.code in ("42501",):
            return failure(
                "You are not allowed to do that. Check that make_admin.sql has been run for your account.",
                403,
            )
        if e.code in ("PGRST301", "PGRST303"):
            return failure("Your session has expired. Please sign in again.", 401)
        if e.code in ("PGRST204", "PGRST205", "42P01"):
            app.logger.error("Database schema error: %s", e)
            detail = f" ({e.message})" if e.message else ""
            return failure(
                f"Database table or column is missing{detail}. Run supabase/schema.sql in Supabase SQL Editor.",
                500,
            )
        if e.code in ("23514", "22P02", "22003", "22007", "22008"):
            app.logger.warning("Database rejected value: %s", e)
            return failure("The database rejected a value.", 422)
        app.logger.error("Database error: %s", e)
        return failure("Database error. Check that schema.sql has been run.", 500)

    @app.errorhandler(AuthRetryableError)
    @app.errorhandler(httpx.HTTPError)
    def on_network_error(e):
        app.logger.error("Supabase unreachable: %s", e)
        return failure("Cannot reach Supabase. Please try again.", 503)

    @app.errorhandler(HTTPException)
    def on_http_error(e):
        return failure(e.description, e.code)

    @app.errorhandler(Exception)
    def on_unexpected(e):
        app.logger.exception("Unhandled error")
        return failure("Something went wrong on the server.", 500)

    # ------------------------------------------------ health
    @app.get("/api/health")
    def health():
        return jsonify(status="ok")

    # ------------------------------------------------ authentication
    @app.post("/api/auth/login")
    def login():
        data = json_body()
        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))
        if not EMAIL_RE.match(email) or not password:
            raise ApiError("Enter your email and password.", 422)
        throttle(f"{request.remote_addr}:{email}")
        client = database.auth_client()
        try:
            result = client.auth.sign_in_with_password({"email": email, "password": password})
        except AuthRetryableError:
            raise
        except AuthApiError as e:
            if e.status == 429:
                raise ApiError("Too many attempts. Please wait.", 429)
            raise ApiError("Incorrect email or password.", 401)
        profile = get_profile(database.user_client(result.session.access_token), result.user.id)
        if not profile or profile["role"] != "admin":
            raise ApiError("This account does not have administrator access.", 403)
        return jsonify(session_payload(result.session, profile))

    @app.post("/api/auth/refresh")
    def refresh():
        token = str(json_body().get("refresh_token", ""))
        if not token:
            raise ApiError("Please sign in.", 401)
        try:
            result = database.auth_client().auth.refresh_session(token)
        except AuthRetryableError:
            raise
        except AuthError:
            raise ApiError("Your session has expired. Please sign in again.", 401)
        profile = get_profile(database.user_client(result.session.access_token), result.user.id)
        if not profile or profile["role"] != "admin":
            raise ApiError("Administrator access is required.", 403)
        return jsonify(session_payload(result.session, profile))

    @app.get("/api/auth/me")
    @require_admin
    def me():
        return jsonify(user=g.profile)

    @app.post("/api/auth/logout")
    @require_admin
    def logout():
        try:
            database.auth_client().auth.admin.sign_out(g.token, "local")
        except AuthError:
            pass  # already signed out
        return jsonify(message="Signed out.")

    # ------------------------------------------------ settings
    @app.put("/api/profile")
    @require_admin
    def update_profile():
        name = str(json_body().get("full_name", "")).strip()
        if not 2 <= len(name) <= 100:
            raise ApiError("Name must be 2-100 characters.", 422,
                           {"full_name": "Name must be 2-100 characters."})
        g.db.table("profiles").update({"full_name": name}).eq("id", g.profile["id"]).execute()
        return jsonify(user={**g.profile, "full_name": name})

    @app.put("/api/profile/password")
    @require_admin
    def change_password():
        data = json_body()
        current = str(data.get("current_password", ""))
        new = str(data.get("new_password", ""))
        if not 8 <= len(new) <= 72:
            raise ApiError("New password must be 8-72 characters.", 422,
                           {"new_password": "Use 8-72 characters."})
        if new == current:
            raise ApiError("Choose a different password.", 422,
                           {"new_password": "Must differ from the current one."})
        throttle(f"pw:{g.profile['id']}", limit=5)
        client = database.auth_client()
        try:  # proves the person knows the current password
            client.auth.sign_in_with_password(
                {"email": g.profile["email"], "password": current})
        except AuthRetryableError:
            raise
        except AuthError:
            raise ApiError("Current password is incorrect.", 422,
                           {"current_password": "Incorrect password."})
        try:
            client.auth.update_user({"password": new})
        except AuthRetryableError:
            raise
        except AuthError as e:
            raise ApiError(str(e), 422)
        return jsonify(message="Password changed.")

    # ------------------------------------------------ students (CRUD)
    def find_student(student_id):
        rows = g.db.table("students").select("*").eq("id", str(student_id)) \
            .limit(1).execute().data
        if not rows:
            raise ApiError("Student not found.", 404)
        return rows[0]

    @app.get("/api/students")
    @require_admin
    def list_students():
        page = int_arg("page", 1, 1, 100000)
        per_page = int_arg("per_page", 10, 1, 100)
        sort = request.args.get("sort", "created_at")
        if sort not in SORT_FIELDS:
            sort = "created_at"
        descending = request.args.get("order", "desc") != "asc"

        def filtered(columns, **options):
            query = g.db.table("students").select(columns, **options)
            branch = request.args.get("branch", "")
            year = request.args.get("year", "")
            if branch in BRANCHES:
                query = query.eq("branch", branch)
            if year.isdigit() and int(year) in YEARS:
                query = query.eq("year", int(year))
            condition = search_filter(request.args.get("search", ""))
            if condition:
                query = query.or_(condition)
            return query

        total = filtered("id", count="exact", head=True).execute().count or 0
        start = (page - 1) * per_page
        rows = []
        if start < total:  # asking past the end is an error in PostgREST
            rows = filtered("*").order(sort, desc=descending).order("id") \
                .range(start, start + per_page - 1).execute().data
        return jsonify(students=rows, total=total, page=page, per_page=per_page)

    @app.post("/api/students")
    @require_admin
    def create_student():
        clean = validate_student(json_body())
        rows = g.db.table("students").insert(clean).execute().data
        if not rows:
            raise ApiError(
                "Student was not saved. Check database permissions and schema.sql.",
                500,
            )
        return jsonify(student=rows[0]), 201

    @app.get(f"/api/students/{UUID_RULE}")
    @require_admin
    def get_student(student_id):
        return jsonify(student=find_student(student_id))

    @app.put(f"/api/students/{UUID_RULE}")
    @require_admin
    def update_student(student_id):
        clean = validate_student(json_body())
        rows = g.db.table("students").update(clean).eq("id", str(student_id)).execute().data
        if not rows:
            raise ApiError("Student not found.", 404)
        return jsonify(student=rows[0])

    @app.delete(f"/api/students/{UUID_RULE}")
    @require_admin
    def delete_student(student_id):
        rows = g.db.table("students").delete().eq("id", str(student_id)).execute().data
        if not rows:
            raise ApiError("Student not found.", 404)
        return jsonify(message="Student deleted.")

    # ------------------------------------------------ dashboard & analytics
    @app.get("/api/stats")
    @require_admin
    def stats():
        summary = g.db.rpc("student_stats", {}).execute().data

        def top(column, limit=5):
            return g.db.table("students") \
                .select("id,roll_number,full_name,branch,year,marks,grade,created_at") \
                .order(column, desc=True).limit(limit).execute().data

        return jsonify(**summary, recent=top("created_at"), top_performers=top("marks"))

    return app


app = create_app()

if __name__ == "__main__":
    app.run(port=int(os.getenv("PORT", "5000")), debug=os.getenv("FLASK_DEBUG") == "1")
