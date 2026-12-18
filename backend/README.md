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

The current store is an in-memory development repository, so data resets when the server restarts. The route and store boundary is intentionally separated so it can be replaced with Prisma/PostgreSQL without changing the frontend API contract.
