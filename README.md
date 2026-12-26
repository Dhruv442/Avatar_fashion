# Avatar_fashion
AVATAR is a full-stack fashion e-commerce project for men, women, and kids, built step by step using Django REST Framework, React, TypeScript, and PostgreSQL, with a focus on scalable architecture, secure APIs, inventory management, and sandbox checkout.

## AVATAR — Django/PostgreSQL learning build

Independent full-stack fashion store learning project for Dhruv Lodhi.
This is a new build, not the older MERN project. Men, Women & Kids; single
seller; sandbox payments only. Milestone 1 delivers the backend catalog.

## Start locally (Python 3.12)
Windows PowerShell:
```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd backend
..\.venv\Scripts\python.exe manage.py migrate
..\.venv\Scripts\python.exe manage.py seed_catalog
..\.venv\Scripts\python.exe manage.py runserver
```
Linux/macOS:
```bash
python -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
cd backend
../.venv/bin/python manage.py migrate
../.venv/bin/python manage.py seed_catalog
../.venv/bin/python manage.py runserver
```
Open http://127.0.0.1:8000/api/products/ or /api/categories/.
Use the product IDs returned by the list endpoint to explore individual items.
To edit products, create a local superuser with manage.py createsuperuser and
open http://127.0.0.1:8000/admin/. Never commit passwords.

Run tests from backend using the virtual environment's Python:
```bash
../.venv/bin/python -m pytest
```
On Windows use `..\.venv\Scripts\python.exe -m pytest`.

## PostgreSQL configuration (target)
Use an existing local PostgreSQL database and set these environment variables
before migrations: DB_ENGINE=postgresql, POSTGRES_DB, POSTGRES_USER,
POSTGRES_PASSWORD, POSTGRES_HOST (default 127.0.0.1), POSTGRES_PORT (5432).
The application defaults to SQLite for quick local practice. PostgreSQL
connection/concurrency testing is a later milestone. No live deployment.

## Learning notes
See [catalog design](docs/01-catalog-design.md). Future slices: React storefront,
customer authentication, cart, transactional orders and sandbox checkout, then
tests, Docker, CI/CD and deployment.

## Milestone 2: React storefront
Start the Django server first. In a second terminal from the project root:
```bash
cd frontend
npm ci
npm run dev
```
Open the Vite URL (usually http://localhost:5173). The Vite proxy sends API
requests to Django on 127.0.0.1:8000. See [storefront setup and learning notes](docs/02-storefront.md).
This milestone adds the responsive catalogue, search, sorting, variant
selection and a frontend-only demonstration bag. No real checkout.

## Milestone 3: Customer authentication
Registered customer accounts use Django's built-in password hashing, server
sessions and CSRF-protected JSON endpoints. The React account panel supports
registration, login, persistent session and logout. Use a private browser
window to test separately from Django admin. See [authentication lesson](docs/03-authentication.md).
Production hardening and backend cart are later milestones.

## Milestone 4: Persistent customer cart
Django's authenticated cart stores per-customer variants and quantities;
the server enforces available stock and calculates decimal prices. Cart
contents persist across refreshes and sessions. Apply the new migration
before running the backend. See [cart lesson](docs/04-persistent-cart.md).
No stock reservation or payment processing yet.
