# AVATAR — Milestone 2: React storefront

## Design choices
Combined the reference designs rather than copying a site: editorial warm
neutral hero and serif typography; structured search/nav and round category
tiles; clear product cards; filters, sorting and a restrained dark footer.
The campaign and sample product photographs are original AI-generated
illustrations of synthetic catalog entries, not photographs of real products.
The visuals are stored in frontend/public/images/ as compressed WebP assets.

Image generation prompts (built-in image generation):
- hero: modern South Asian adult fashion models, black tee and cream linen,
  sunlit ivory/sandstone editorial studio, neutral palette, no text/logos.
- black-tee: plain black cotton crewneck T-shirt, invisible mannequin,
  warm greige seamless backdrop, realistic folds, no logo.
- linen-shirt: white relaxed linen button-front shirt, invisible mannequin,
  warm greige seamless backdrop, natural texture, no text.
- kids-tee: dusty blue kids' short-sleeve cotton tee, invisible mannequin,
  warm greige seamless backdrop, natural texture, no logo.

## Run on Windows (Git Bash)
Terminal 1 (backend, leave running):
```bash
cd backend
../.venv/Scripts/python.exe manage.py runserver
```
Terminal 2 (from project root):
```bash
cd frontend
node --version
npm ci
npm run dev
```
Open the local address Vite prints (normally http://localhost:5173).
The Vite development proxy forwards /api requests to Django localhost:8000.
No separate CORS configuration or exposed backend credentials is needed
for this local setup. Use Node 20.19+, preferably 22/24 LTS.

## Understand the data flow
- src/api.ts: TypeScript interfaces define the Django response and wrapper fetches JSON.
- src/App.tsx: React state stores products, categories, filters, variant choices,
  wishlist and a prototype bag. A useEffect fetches live data; a useMemo filters it.
- src/styles.css: Tailwind is available; responsive custom CSS creates the editorial layout.
- ProductDetail calls the detail API. Stock 0 means the variant button is disabled.
- Vite config: proxy joins frontend and backend during development.

The bag and wishlist in this milestone are temporary frontend state only.
They do not reserve inventory, create orders or process payment.
Backend cart, checkout, scoped authorization, persistence and secure deployment
are future milestones.

## Verify
```bash
npm run test
npm run build
```
Practice: set the black tee L stock to zero in Django admin, refresh the storefront,
open the product and verify L is disabled. Change stock back to 2 and reopen.
