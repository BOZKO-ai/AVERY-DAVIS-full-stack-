## AVERY DAVIS Backend (Node.js + Express + MySQL)

### Prerequisites
- Node.js 18+ (recommended: 20+)
- MySQL 8+ (or MariaDB with minor adjustments)

### Setup
1. Install dependencies:

```bash
cd "C:\Users\USER\Documents\AVERY DAVIS\backend"
npm install
```

2. Create `.env` from the example:

```bash
copy .env.example .env
```

3. Create the database + tables, then seed products:
   - Open MySQL client and run:
     - `backend/sql/schema.sql`
     - `backend/sql/seed.sql`

4. Start the API:

```bash
npm run dev
```

### API Endpoints (high-level)
- **Auth**
  - `POST /api/auth/register` { name, email, password }
  - `POST /api/auth/login` { email, password }
- **Products**
  - `GET /api/products` (search/filter/sort/pagination)
  - `GET /api/products/:id`
  - `POST /api/products` (admin)
  - `PUT /api/products/:id` (admin)
  - `DELETE /api/products/:id` (admin)
- **Reviews**
  - `GET /api/products/:id/reviews`
  - `POST /api/products/:id/reviews` (auth)
- **Orders**
  - `POST /api/orders` (auth) { items: [{ product_id, quantity }] }
  - `GET /api/orders/me` (auth)
- **Contact**
  - `POST /api/contact` { name, email, subject?, message }

