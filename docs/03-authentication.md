# AVATAR — Milestone 3: registration and authentication

## Why Django sessions?
The project uses a same-origin frontend/API development proxy.
Django's built-in user model already stores accounts (username is unique and
email is stored for contact, not used as a login identifier). Django hashes
passwords, checks them during authentication, and creates a session associated
with a browser cookie. The cookie is HttpOnly, so JS does not need to read or
store session IDs or passwords; the session database is not committed.

This learning build requires a test username and email. Do not use or share
a real password or personal email when experimenting with a local demo.
Email verification, password reset, rate limiting, security logging, HTTPS
deployment configuration, and production review remain future work.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /api/auth/session/ | Check signed-in user and issue CSRF token |
| POST | /api/auth/register/ | Create a new customer and session |
| POST | /api/auth/login/ | Validate username/password and create session |
| POST | /api/auth/logout/ | End the session |
| GET | /api/auth/me/ | Protected account data (401 when not logged in) |

Registration fields: username, email, password, passwordConfirm.
Login fields: username and password. On each POST the frontend obtains a
fresh CSRF token and sends it in X-CSRFToken. Django's middleware checks the
cookie/token and origin, including anonymous login/register requests. Login
rotates the session and token. Logout uses POST, not GET.
The session response is non-cacheable.

## Try it locally
1. Stop both dev servers (Ctrl+C); extract the update into the existing project
   root. Do not replace db.sqlite3 or .venv; no new model migrations.
2. Restart Django from backend with `../.venv/Scripts/python.exe manage.py runserver`
   and Vite from frontend with `npm run dev`.
3. Open a private/incognito browser window at http://127.0.0.1:5173/ so your
   existing Django admin login is not reused. Choose the account icon, then
   Create account. Use a synthetic email such as shopper@example.test and a
   unique test password. Do not send credentials in chat or commit them.
4. A successful registration should show your username. Reload the page and
   open the account panel; the session should persist. Open
   http://127.0.0.1:5173/api/auth/me/ to verify HTTP 200.
5. Sign out. Refresh /api/auth/me/ to verify HTTP 401. Sign back in.
6. Run backend tests: `../.venv/Scripts/python.exe -m pytest -q` from backend.
   Run frontend tests: `npm run test` from frontend.

## Code flow to explain in an interview
React form (AuthPanel.tsx) -> fetch with CSRF (auth.ts) ->
Django accounts/views.py -> built-in authentication and UserCreationForm ->
hashed user account + session -> HttpOnly cookie -> React shows user.

Django docs: https://docs.djangoproject.com/en/5.2/topics/auth/default/
CSRF: https://docs.djangoproject.com/en/5.2/howto/csrf/

The bag still uses React-only state; authenticated persistent cart and further
authorization rules are the next milestone. The demo is not production-ready.
