# Northstar Dashboard API

Fastify API using Prisma Client and PostgreSQL. The customer, project, and invoice resources below are persisted in PostgreSQL.

## Run locally

1. Install dependencies with `npm install`.
2. Configure `DATABASE_URL`, `PORT`, `HOST`, and `FRONTEND_ORIGIN` in your local environment. Keep credentials private and use your existing database configuration.
3. Generate Prisma Client and apply migrations:

   ```bash
   npm run db:generate
   npm run db:deploy
   ```

4. Start the API with `npm run dev`. By default it listens on `http://127.0.0.1:4000`.

## Authentication and roles

Set `JWT_SECRET` to a unique random value of at least 32 bytes and keep it in the deployment environment or an untracked local `.env`. Tokens are HS256 bearer access tokens, expire after 15 minutes by default (`JWT_EXPIRES_IN` can override this), and are checked against the current database user and token version on each request. Send tokens in the `Authorization` header over HTTPS and keep them out of logs.

There is no public registration. Create the initial Admin by temporarily providing `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` to `npm run auth:bootstrap-admin`; the command refuses to run after an Admin already exists. The migration creates a `Default Workspace` and assigns all existing data to it. Use a secret manager or temporary process environment for the bootstrap password, then remove those bootstrap values. Admins can create workspaces and staff accounts; staff are assigned a workspace and can only access records belonging to it. Admins can access records across all workspaces and change user roles.

| Role | Workspace data access | Create or update customers/projects/invoices | Delete customer/project/invoice | Manage workspaces and users |
| --- | --- | --- | --- | --- |
| Viewer | Read assigned workspace | No | No | No |
| Manager | Read assigned workspace | Assigned workspace | No | No |
| Admin | Read and write all workspaces | All workspaces | All workspaces | Yes |

`POST /api/auth/logout` increments the user token version, immediately invalidating all that user's access tokens. Role changes also invalidate the target user's existing tokens. Logging in again issues a fresh token.

Endpoints:

- `POST /api/auth/login` — `{ "email": "user@example.com", "password": "<password>" }`; returns `accessToken`, `tokenType`, `expiresIn`, and public user data.
- `GET /api/auth/me` — authenticated profile; never includes a password hash.
- `POST /api/auth/logout` — authenticated token revocation; returns `204`.
- `GET /api/workspaces` — Admin only; lists workspaces.
- `POST /api/workspaces` — Admin only; `{ "name": "Operations" }`.
- `POST /api/users` — Admin only; creates an account in an existing workspace using `name`, `email`, `password`, `role`, and `workspaceId`.
- `PATCH /api/users/:id/role` — Admin only; `{ "role": "Admin" | "Manager" | "Viewer" }`.

Passwords must be at least 12 characters and at most 72 UTF-8 bytes, then are hashed with bcrypt cost 12. Login uses a generic invalid-credentials response. Password hashes are never selected for API responses.

## Resource API

All list endpoints accept `page` (default `1`) and `limit` (default `20`, maximum `100`). List responses have the shape `{ "data": [], "pagination": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }`. Search uses `q`; text matching is case-insensitive. Status filters must match the values listed below.

| Method | Endpoint | Behavior |
| --- | --- | --- |
| GET | `/api/customers?page=1&limit=20&q=acme&status=active` | List/search/filter customers |
| GET | `/api/customers/:id` | Read one customer |
| POST | `/api/customers` | Create customer: `{ "name": "Acme", "email": "hello@example.com", "status": "active" }` |
| PATCH | `/api/customers/:id` | Update any supplied customer fields |
| DELETE | `/api/customers/:id` | Delete customer when no projects or invoices reference it |
| GET | `/api/projects?page=1&limit=20&q=website&status=in_progress&customerId=...` | List/search/filter projects |
| GET | `/api/projects/:id` | Read one project, including its customer |
| POST | `/api/projects` | Create project: `{ "name": "Website redesign", "customerId": "...", "status": "planned", "progress": 0, "dueDate": "2027-01-31" }` |
| PATCH | `/api/projects/:id` | Update supplied project fields; send `"dueDate": null` to clear its due date |
| DELETE | `/api/projects/:id` | Delete project |
| GET | `/api/invoices?page=1&limit=20&q=acme&status=pending&customerId=...` | List/filter invoices; `q` searches the related customer's name or email |
| GET | `/api/invoices/:id` | Read one invoice, including its customer |
| POST | `/api/invoices` | Create invoice: `{ "customerId": "...", "amount": 12400, "status": "pending" }` |
| PATCH | `/api/invoices/:id` | Update supplied invoice fields |
| DELETE | `/api/invoices/:id` | Delete invoice |

Supported values are customer status `active` or `inactive`; project status `planned`, `in_progress`, or `completed`; invoice status `pending`, `paid`, or `overdue`. Invoice `amount` is a positive integer, consistent with the existing database model. Invoice create/update also accepts optional `dueDate` and `paidAt` dates. Setting status to `paid` records `paidAt` automatically if none is supplied; moving to `pending` or `overdue` clears it.

## Status codes and errors

- `200` for reads and updates; `201` for creates; `204` for deletes.
- `400` for invalid body, path, or query parameters.
- `404` when a requested record or referenced customer does not exist.
- `409` for duplicate customer email or a customer delete blocked by related projects/invoices.
- `500` for unexpected server errors. Internal database details are logged server-side and are not returned to clients.

Customer email is trimmed and lowercased before persistence; the database unique constraint enforces uniqueness. Every business and activity record has a required workspace ID. PostgreSQL composite foreign keys prevent projects and invoices from referencing customers in a different workspace. Project and invoice create/update operations check that their customer exists within the caller's workspace. Customer deletion is restricted while related records exist to preserve their history.

## Dashboard analytics

`GET /api/dashboard/summary` accepts optional UTC date-only `from` and `to` query parameters, inclusive. With neither supplied, it reports from the first day of the month 11 months ago through today. `GET /api/activity` accepts the same date range plus `page`, `limit`, and `q` (searches activity type/message).

The response separates **invoiced revenue** (invoices issued during the selected period) from **collected revenue** (paid invoices with `paidAt` during the period). Unpaid invoices are never included in collected revenue. Paid legacy invoices without `paidAt` remain included in paid invoice totals and are surfaced under `paidWithoutPaymentDate`; they are omitted from monthly collected revenue because their collection date is unknown. Invoice paid/pending/overdue counts and amounts are based on invoices issued in the selected period. Pending invoices with a due date before today are reported as overdue even when their stored status is still `pending`.

Customer and project status totals are current snapshots. Customer growth is bucketed by `createdAt`; completion trends use `completedAt`, recorded when a project is moved to `completed`. Comparisons cover the same duration immediately before the selected period. Percentage change is `null` when the previous value is zero and the current value is nonzero.

Example request:

```text
GET /api/dashboard/summary?from=2026-01-01&to=2026-12-31
```

Example response (values illustrative):

```json
{
  "period": {
    "from": "2026-01-01",
    "to": "2026-12-31",
    "previousFrom": "2025-01-01",
    "previousTo": "2025-12-31"
  },
  "customers": { "total": 42, "active": 37, "inactive": 5, "other": 0, "newInPeriod": 12 },
  "projects": {
    "total": 18,
    "completed": 9,
    "ongoing": 6,
    "planned": 3,
    "other": 0,
    "completionRate": 50,
    "averageProgress": 64.5,
    "completedInPeriod": 7
  },
  "invoices": {
    "issuedCount": 24,
    "invoicedRevenue": 185000,
    "collectedRevenue": 142000,
    "paid": { "count": 16, "amount": 142000 },
    "paidWithoutPaymentDate": { "count": 0, "amount": 0 },
    "pending": { "count": 5, "amount": 28000 },
    "overdue": { "count": 3, "amount": 15000 }
  },
  "comparison": {
    "previousPeriod": {
      "newCustomers": 9,
      "invoicedRevenue": 160000,
      "collectedRevenue": 125000,
      "completedProjects": 5
    },
    "change": {
      "newCustomers": { "absolute": 3, "percent": 33.33 },
      "invoicedRevenue": { "absolute": 25000, "percent": 15.63 },
      "collectedRevenue": { "absolute": 17000, "percent": 13.6 },
      "completedProjects": { "absolute": 2, "percent": 40 }
    }
  },
  "charts": {
    "revenueTrend": [{ "month": "2026-01", "collectedRevenue": 12000, "paidInvoices": 2 }],
    "customerGrowth": [{ "month": "2026-01", "newCustomers": 1, "cumulativeCustomers": 31 }],
    "projectCompletions": [{ "month": "2026-01", "completedProjects": 1 }]
  },
  "recentActivities": [{
    "id": "clxexample",
    "type": "invoice_paid",
    "message": "Invoice paid for Acme",
    "createdAt": "2026-12-18T08:48:00.000Z"
  }]
}
```

The chart arrays contain one entry per calendar month intersecting the selected range, including zero-valued months. Activity records are written transactionally for customer, project, and invoice create/update/delete operations.

## Verification instructions

With PostgreSQL available and the API environment configured:

```bash
cd backend
npm run db:generate
npm run db:deploy
npm run check
npm run dev
```

Use `npm run db:status` to inspect migration state. `db:deploy` applies pending migrations without resetting database data; do not use `migrate reset` against working data.

In another terminal, check health and create a customer:

```bash
curl http://127.0.0.1:4000/health
curl -X POST http://127.0.0.1:4000/api/customers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <accessToken>" \
  -d '{"name":"Example Customer","email":"example@example.com"}'
```

Use the returned customer `id` to create a project or invoice. Then verify `GET /api/customers?page=1&limit=10&q=example`, `GET /api/projects?status=planned`, and `GET /api/invoices?status=pending`. Repeating the customer create request with the same email should return `409`; using a nonexistent customer ID to create a project or invoice should return `404`.

For analytics, create a paid invoice with `"status":"paid"` and a `paidAt` date, then request `GET /api/dashboard/summary?from=2026-01-01&to=2026-12-31`. Confirm invoiced revenue includes all invoices issued in the range while collected revenue and monthly revenue include only invoices paid in the range. Create/update a customer, project, or invoice and confirm it appears from `GET /api/activity?limit=20`.

Authentication smoke test (replace placeholders locally):

```bash
curl -X POST http://127.0.0.1:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"<password set by Admin>"}'
```

Use the returned access token as `Authorization: Bearer <accessToken>` for `GET /api/auth/me` and protected business routes. Verify a Viewer gets `403` from a customer create request, a Manager can create but gets `403` from delete, and an Admin can perform both. Create a second workspace and staff account as Admin, then confirm the staff account cannot read records from another workspace. Call logout and confirm the prior token then receives `401`. Duplicate account emails should return `409`; invalid inputs should return `400`.
