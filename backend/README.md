# Northstar Dashboard API

Initial backend service for the Northstar business dashboard.

## Run it

```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

The API runs at `http://localhost:4000`.

## Endpoints

- `GET /health`
- `GET /api/dashboard/summary`
- `GET /api/activity`
- `GET /api/customers`
- `POST /api/customers`
- `GET /api/projects`
- `PATCH /api/projects/:id`
- `GET /api/invoices`
- `POST /api/auth/login` (reserved; currently returns `501`)

Dashboard summary and activity use the in-memory development store, so those values reset when the server restarts. Customers, projects, and invoices use Prisma/PostgreSQL. Routes and controllers are separated so the service layer can be expanded without changing the frontend API contract.
