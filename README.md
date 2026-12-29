# Northstar Dashboard

React 18, Vite, Tailwind CSS, and Recharts frontend for the Fastify Dashboarding API.

## Frontend environment

Set `VITE_API_BASE_URL` to the Fastify API origin before starting Vite or building the frontend. Copy `.env.example` to `.env.local` and set the value for your environment, or provide it directly in the process environment. Vite embeds `VITE_` variables in client assets, so use this variable only for the API origin; never put secrets or JWT keys in frontend environment variables.

Example local value:

```text
VITE_API_BASE_URL=http://127.0.0.1:4000
```

The backend must allow the frontend origin through `FRONTEND_ORIGIN`. The backend API requires JWT authentication for dashboard, activity, customer, project, and invoice endpoints. Sign in with an account created by an Admin. Admins can create workspaces and assign staff accounts to them; each staff account only sees its assigned workspace.

## Run and verify

Start the Fastify API in one terminal, then run:

```bash
npm install
npm run dev
```

Build the frontend with `npm run build`; run `npm run lint` for lint checks. The dashboard, customer, project, and invoice screens load data from the API and provide role-aware create/update/delete controls, search/status filters, pagination, loading states, empty states, and request errors.

## Access levels

- Viewer: read dashboard and records.
- Manager: read, create, and update customers, projects, and invoices.
- Admin: full access to all workspaces, including deleting records, creating workspaces and staff accounts, and changing user roles.

The browser keeps the short-lived access token in session storage and sends it as `Authorization: Bearer <token>`. Signing out calls the backend logout endpoint to revoke the token.
