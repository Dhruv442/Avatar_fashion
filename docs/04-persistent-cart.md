# AVATAR — Milestone 4: persistent customer cart

## Data model
CartItem has customer (foreign key to Django User), variant (foreign key to
ProductVariant) and quantity (1–100). Unique customer+variant means one SKU
appears at most once per user's cart; repeated adds increase quantity. Stock
is still owned by ProductVariant, not by CartItem.

## API
| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/cart/ | The current authenticated user's bag |
| POST | /api/cart/items/ | Add/increment a variant using variant_id and quantity |
| PATCH | /api/cart/items/<item_id>/ | Set quantity for the current user's item |
| DELETE | /api/cart/items/<item_id>/ | Remove the current user's item |

Django REST Framework SessionAuthentication and IsAuthenticated protect the cart.
CSRF is required for mutations. Each lookup scopes items to request.user;
a guessed ID belonging to another customer returns 404. The frontend sends
variant ID and quantity, not a trusted price. The API looks up the current
product price, uses Decimal for line totals, and returns the authoritative subtotal.
Cart operations don't reserve or decrement stock. When a product becomes
unavailable, existing items are flagged and cannot be increased. Checkout
will later perform a transactional stock recheck. PostgreSQL row locks
serialize mutations of the same customer's cart; SQLite tests don't prove
concurrent behavior.

## Run the update
Stop both servers and extract the update into the existing project root.
Preserve db.sqlite3 and .venv. Apply the new cart migration:
```bash
cd backend
../.venv/Scripts/python.exe manage.py migrate
../.venv/Scripts/python.exe manage.py runserver
```
In another terminal from project root:
```bash
cd frontend
npm run dev
```
No new package installation. Log into a test account in an incognito window.
Choose an available size, add it to the bag, increase quantity, refresh, and
open again: the quantity persists. Sign out and sign into a different account;
the bag is separate. Do not use real payment details. In the Network tab inspect
the request body variant_id/quantity and backend response subtotal.
Run `../.venv/Scripts/python.exe -m pytest -q` from backend and
`npm run test` from frontend. PostgreSQL runtime/concurrency, orders and sandbox
checkout are future milestones.
