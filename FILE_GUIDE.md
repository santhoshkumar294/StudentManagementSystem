# Every file, in build order

## 1. Database (`supabase/`)

| File | What it does |
|---|---|
| `schema.sql` | Creates `profiles` and `students` with value checks and the generated `grade`; triggers that stamp `updated_at` and give each new user a no-access `pending` profile; `is_admin()`; explicit table grants; row level security so only admins touch students; `student_stats()` for charts. |
| `make_admin.sql` | Promotes one user to administrator. Only someone with SQL Editor access can do this. |
| `test_stub_auth.sql` | Local testing only: imitates Supabase's auth tables and roles. |
| `test_policies.sql` | Local testing only: proves non-admins and anonymous visitors are blocked. |

## 2. Backend (`backend/`)

| File | What it does |
|---|---|
| `requirements.txt` | Pinned Python packages. |
| `.env.example`, `.env` | Settings template and your real settings. |
| `.gitignore` | Keeps `.env` and the virtual environment out of Git. |
| `database.py` | Makes a fresh Supabase client per request, carrying the user's token. |
| `app.py` | The REST API: validation, safe search, the `require_admin` guard, error messages, auth, profile, student CRUD and statistics. |
| `tests/conftest.py` | Lets tests import `app`. |
| `tests/test_app.py` | Offline tests for validation and route protection. |

## 3. Frontend setup (`frontend/`)

| File | What it does |
|---|---|
| `package.json`, `package-lock.json` | Dependencies, exact versions and scripts. |
| `vite.config.js` | React and Tailwind plugins; fixed port 5173. |
| `index.html` | The single HTML page Vite loads. |
| `.env.example`, `.env` | Address of the Flask API. |
| `public/logo.svg`, `public/favicon.ico` | Brand mark and tab icon. |

## 4. Foundations (`frontend/src/`)

| File | What it does |
|---|---|
| `main.jsx` | Starts React with router, auth, toasts and reduced-motion support. |
| `App.jsx` | Routes and the signed-in guard; loads chart pages on demand. |
| `index.css` | Tailwind, font and navy colors. |
| `App.css` | Shared `card`, `field` and `badge` styles. |
| `services/api.js` | Axios instance: attaches the token, renews it once when it expires, turns errors into messages. |
| `services/studentService.js` | One function per student endpoint. |
| `context/AuthContext.jsx` | Who is signed in; login, logout, restore after reload. |
| `hooks/useStudents.js` | Loading, error, data and reload for any request; ignores out-of-date replies. |
| `utils/gradeCalculator.js` | Grade bands, points and colors. |
| `utils/validators.js` | Form checks and the branch, year and gender lists. |
| `assets/illustrations/campus.svg` | Login page artwork. |
| `assets/images/.gitkeep` | Keeps the empty images folder. |

## 5. Components (`src/components/`)

| File | What it does |
|---|---|
| `common/Button.jsx` | Button or link with variants, icon and spinner. |
| `common/Input.jsx` | Labelled input, select or textarea with error text. |
| `common/Modal.jsx` | Accessible dialog (Escape closes it). |
| `common/Loader.jsx` | Loading spinner. |
| `common/EmptyState.jsx` | "Nothing here" and error panels. |
| `layout/Sidebar.jsx` | Navy navigation; slides in on phones. |
| `layout/Topbar.jsx` | Menu button, quick search, account link. |
| `layout/MainLayout.jsx` | Sidebar, top bar and animated page area. |
| `layout/PageHeader.jsx` | Page title and action buttons. |
| `dashboard/StatCard.jsx` | One headline number. |
| `dashboard/StudentChart.jsx` | Bar or area chart of student counts. |
| `dashboard/PerformanceChart.jsx` | Marks (and attendance) by branch. |
| `dashboard/RecentStudents.jsx` | Short student list, used for recent and top performers. |
| `students/StudentSearch.jsx` | Delayed search box and branch/year filters. |
| `students/StudentTable.jsx` | Sortable table; cards on phones; view, edit, delete. |
| `students/StudentForm.jsx` | Add/edit form with live grade and server errors. |
| `students/StudentDetails.jsx` | Profile card, progress bars and details. |
| `students/DeleteModal.jsx` | Confirms and performs deletion. |

## 6. Pages (`src/pages/`)

| File | Page |
|---|---|
| `Login.jsx` | Admin sign in |
| `Dashboard.jsx` | Totals, charts, recent and top students |
| `Students.jsx` | Management list with filters and paging kept in the URL |
| `AddStudent.jsx` | Add student **and** edit student |
| `StudentProfile.jsx` | One student |
| `Analytics.jsx` | Branch, grade, year and monthly charts |
| `Settings.jsx` | Name, password, sign out |
| `NotFound.jsx` | 404 |

## Root

`README.md` (setup and testing), `FILE_GUIDE.md` (this file), `.gitignore`.
