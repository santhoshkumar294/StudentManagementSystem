# EduManage

Student management system for a college administrator.

    React (Vite) ──> Flask REST API ──> Supabase (Auth + PostgreSQL)

Every file is explained in [FILE_GUIDE.md](FILE_GUIDE.md).

## You need

- Python 3.10 or newer
- Node.js 20.19+ or 22.12+
- A Supabase project (the free tier is enough)

## Step 1 – Database

1. Create a project at supabase.com.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and **Run**.
3. **Authentication > Users > Add user**: enter your email and a password of at least 8 characters, and tick **Auto Confirm User**.
4. Open `supabase/make_admin.sql`, replace `admin@example.com` with that email, and run it. It must return one row.
5. In the Authentication sign-up settings, turn **off** "Allow new users to sign up". (A stranger who signs up gets no access anyway, but there is no reason to allow it.)

## Step 2 – Environment configuration

In **Project Settings** copy the project URL and, under **API Keys**, the **publishable** key (`sb_publishable_...`).

`backend/.env`

    SUPABASE_URL=https://abcd1234.supabase.co
    SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
    CORS_ORIGINS=http://localhost:5173
    FLASK_DEBUG=0
    PORT=5000

`frontend/.env` (already correct for local use)

    VITE_API_URL=http://localhost:5000/api

**You do not need the secret / service_role key.** The API queries the database as the signed-in admin, so database security rules apply to every request. Do not add that key to this project.

## Step 3 – Backend (terminal 1)

macOS / Linux:

    cd backend
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
    python app.py

Windows (PowerShell):

    cd backend
    py -m venv venv
    venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    python app.py

If PowerShell blocks activation, run `Set-ExecutionPolicy -Scope Process RemoteSigned` first.

Check: http://localhost:5000/api/health shows `{"status":"ok"}`.

## Step 4 – Frontend (terminal 2)

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173 and sign in with the admin user from step 1. The database starts empty; add students from **Add Student**.

## Testing

### Automated (no Supabase needed)

    cd backend
    pytest

Covers validation, search-filter safety and that protected routes reject anonymous requests.

### Manual checklist (against your Supabase project)

| Do this | Expect |
|---|---|
| Open `/students` while signed out | Sent to the login page |
| Sign in with a wrong password | "Incorrect email or password" |
| Submit an empty student form | Errors under the fields |
| Add a student with marks 91 | Saved, grade O |
| Add the same roll number again | "Already in use" |
| Edit marks to 39 | Grade F |
| Search by name, filter by branch and year | List narrows |
| Add 11+ students | Paging appears |
| Delete a student, confirm | Removed; dashboard total drops |
| Dashboard and Analytics | Numbers match your records |
| Settings: change name and password | Saved; new password works |
| Stop Flask and reload | Clear "Cannot reach the API" message with retry |
| Narrow the window to phone width | Menu button, card list |

### Check the security rules

Add a second user in Supabase but do **not** run `make_admin.sql` for them. Signing in as that user must say the account has no administrator access.

`supabase/test_policies.sql` and `test_stub_auth.sql` test the rules on a **local, empty PostgreSQL only**. Never run them in Supabase.

    createdb edutest
    psql -d edutest -v ON_ERROR_STOP=1 -f supabase/test_stub_auth.sql -f supabase/schema.sql -f supabase/test_policies.sql

(The stub creates database roles, so use a throwaway PostgreSQL server.)

## Grades

| Marks | 90+ | 80+ | 70+ | 60+ | 50+ | 40+ | below 40 |
|---|---|---|---|---|---|---|---|
| Grade | O | A+ | A | B+ | B | C | F |

To change boundaries, edit both `supabase/schema.sql` and `frontend/src/utils/gradeCalculator.js`. The `grade` column is generated, so on an existing database drop and re-add that column.

Branches are listed in three places: `schema.sql`, `backend/app.py` and `frontend/src/utils/validators.js`.

## API

All routes except health, login and refresh need `Authorization: Bearer <token>` from an admin.

| Method | Route | Purpose |
|---|---|---|
| GET | /api/health | Is the server up |
| POST | /api/auth/login, /refresh, /logout | Session |
| GET | /api/auth/me | Current admin |
| GET | /api/students | List: `search, branch, year, sort, order, page, per_page` |
| POST | /api/students | Create |
| GET, PUT, DELETE | /api/students/{id} | Read, update, delete |
| GET | /api/stats | Dashboard and analytics numbers |
| PUT | /api/profile, /api/profile/password | Settings |

## Going live

- Serve both apps over HTTPS.
- Run the API with `gunicorn "app:app"` (Linux/macOS), not `python app.py`.
- Set `CORS_ORIGINS` to your website address and `VITE_API_URL` to your API address, then `npm run build` and host `frontend/dist`. Configure the host to serve `index.html` for all routes.
- The login rate limit is per server process. Behind a proxy or with several processes, use a shared limiter (e.g. Flask-Limiter with Redis).
- Tokens are kept in the browser's localStorage. For higher-risk data, move them to HttpOnly cookies with CSRF protection.

## Troubleshooting

| Message | Fix |
|---|---|
| "Set SUPABASE_URL and ..." in the Flask terminal | Fill in `backend/.env`, restart Flask |
| "Database error. Check that schema.sql has been run." | Run `schema.sql` |
| "Administrator access" error | Run `make_admin.sql` with the right email |
| "Cannot reach the API" | Start Flask; check `VITE_API_URL` and `CORS_ORIGINS` |
