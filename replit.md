# Mizan — Islamic Personal Finance Tracker

## Overview

Full-stack Islamic personal finance tracker for GCC Muslims. Features halal spending categories, zakat calculator, halal investment portfolio tracking, curated halal product listings, and Arabic/English bilingual RTL/LTR support. No riba/interest terminology anywhere.

## Architecture

pnpm workspace monorepo using TypeScript.

### Artifacts
- **`artifacts/app`** — React + Vite frontend (port from `$PORT`, proxied via `/`)
- **`artifacts/api-server`** — Express 5 API server (port 8080)

### Shared Libraries
- **`lib/db`** — Drizzle ORM schema + PostgreSQL client (`@workspace/db`)
- **`lib/api-spec`** — OpenAPI 3.1 spec (`lib/api-spec/openapi.yaml`)
- **`lib/api-client-react`** — Orval-generated React Query hooks (`@workspace/api-client-react`)
- **`lib/api-zod`** — Orval-generated Zod schemas for request validation (`@workspace/api-zod`)

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Frontend**: React 19, Vite 7, TailwindCSS 4, shadcn/ui, TanStack Query
- **i18n**: Custom React context (`src/lib/i18n.tsx`) — EN/AR with RTL support

## Database Schema

Tables in `lib/db/src/schema/`:
- `accounts` — halal bank/savings/investment accounts
- `categories` — 12 halal spending categories (seeded via SQL)
- `transactions` — income/expense entries linked to account + category
- `investments` — sukuk, ETF, gold, real estate, stocks, other
- `zakat_records` — saved zakat calculation history
- `halal_products` — curated directory of 10 Shariah-compliant financial products

## API Routes (`artifacts/api-server/src/routes/`)

All routes prefixed with `/api`:
- `GET /api/health`
- `GET /api/dashboard/summary` — net worth, investments, monthly income/expenses, zakat estimate, recent transactions, spending by category
- `GET/POST /api/accounts`, `GET/PUT/DELETE /api/accounts/:id`
- `GET /api/categories`
- `GET/POST /api/transactions`, `DELETE /api/transactions/:id`
- `GET/POST /api/investments`, `PUT/DELETE /api/investments/:id`
- `POST /api/zakat/calculate` — stateless zakat calculation (silver nisab, 2.5% rate)
- `GET/POST /api/zakat/records`
- `GET /api/products`

## Frontend Pages (`artifacts/app/src/pages/`)

- `/` — Dashboard: net worth, investment value, monthly income/expenses, zakat estimate, recent transactions, spending by category
- `/accounts` — CRUD for halal accounts
- `/transactions` — Transaction history with income/expense filter; add/delete
- `/investments` — Portfolio tracker with gain/loss % per investment
- `/zakat` — Full zakat calculator with asset inputs, nisab check, save to history
- `/products` — Curated halal product directory with "Visit Website" links

## Design

- **Colors**: Deep teal sidebar (`--sidebar: 186 64% 15%`), warm gold accent (`--primary: 43 74% 49%`), cream background
- **Fonts**: Cairo (Arabic), Outfit (English), Amiri (serif)
- **RTL**: Full RTL support — sidebar, text direction, currency formatting (`ar-SA` locale)
- Language toggle in sidebar footer

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Seed Data

- **Categories**: 12 halal categories seeded via SQL (Necessities, Food & Dining, Education, Healthcare, Transport, Sadaqah, Zakat, Family, Personal Development, Entertainment (Halal), Income, Other)
- **Halal Products**: 10 products seeded via SQL (Al Rajhi, ADIB, KFH, Saudi Sukuk, iShares Islamic ETF, SP Funds Shariah ETF, Physical Gold SABB, Emaar Sukuk, Wahed Invest, Alinma)
- **Sample Data**: Seeded on first API server startup if accounts table is empty — 2 accounts, 5 transactions, 2 investments (`artifacts/api-server/src/routes/seed.ts`)

## Important Notes

- Vite dev server proxies `/api` → `http://localhost:8080` (configured in `artifacts/app/vite.config.ts`)
- Numeric fields from Drizzle are returned as strings → always `parseFloat()` before sending to client
- Zakat nisab uses silver standard (SAR 1,487 for 595g) as majority scholarly position
- No riba, interest, or conventional finance terminology anywhere in the codebase

See the `pnpm-workspace` skill for workspace structure and TypeScript setup details.
