## AVERY DAVIS — Full Stack Website (Client + Node API + MySQL)

### Folder structure
- `Client/` — multipage responsive frontend (HTML/CSS/JS)
- `backend/` — Node.js + Express REST API (JWT) + MySQL schema/seed
- `server/` — older PHP version (kept intact)

### 1) Database (MySQL)
1. Create DB + tables:
   - Run `backend/sql/schema.sql`
2. Seed sample products:
   - Run `backend/sql/seed.sql`

### 2) Backend (API)
1. Install:

```bash
cd "C:\Users\USER\Documents\AVERY DAVIS\backend"
npm install
```

2. Configure env:

```bash
copy .env.example .env
```

3. Start:

```bash
npm run dev
```

API runs at `http://127.0.0.1:4000`.

### 3) Frontend
Open the `Client/` folder with a static server (recommended: VS Code “Live Server”).

- Home: `Client/index.html`
- Products: `Client/products.html`
- Product detail: `Client/product.html?id=1`
- Cart: `Client/cart.html`
- Login/Register: `Client/login.html`, `Client/register.html`
- About/Contact: existing pages in `Client/about.html`, `Client/contact.html`

### Notes
- **Auth**: JWT stored in `localStorage` (frontend) and sent as `Authorization: Bearer <token>`.
- **Cart**: stored client-side (`localStorage`) and placed as an order via `POST /api/orders` (requires login).
- **Reviews**: listed and submitted on the product detail page (submission requires login).
- **Contact**: `Client/contact.html` submits to `POST /api/contact`.

