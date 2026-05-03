# Mizan — Islamic Personal Finance Tracker

## Overview

Full-stack Islamic personal finance tracker for GCC Muslims. Features halal spending categories, live gold-price zakat calculator, halal investment portfolio tracking, curated halal product directory covering all 6 GCC countries, GCC multi-currency support (SAR/AED/KWD/BHD/QAR/OMR), Arabic/English bilingual RTL/LTR support, and CSV bank statement import. No riba/interest terminology anywhere.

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
- `accounts` — halal bank/savings/investment accounts with per-account currency
- `categories` — 14 halal spending categories (seeded via SQL)
- `transactions` — income/expense entries linked to account + category
- `investments` — sukuk, ETF, gold, real estate, stocks, other
- `zakat_records` — saved zakat calculation history
- `halal_products` — curated directory of 25+ Shariah-compliant GCC financial products

## API Routes (`artifacts/api-server/src/routes/`)

All routes prefixed with `/api`:
- `GET /api/health`
- `GET /api/dashboard/summary`
- `GET/POST /api/accounts`, `GET/PUT/DELETE /api/accounts/:id`
- `GET /api/categories`
- `GET/POST /api/transactions`, `PUT/DELETE /api/transactions/:id`
- `POST /api/transactions/import` — CSV bank statement import (text/csv body, `?accountId=N`)
- `GET/POST /api/investments`, `PUT/DELETE /api/investments/:id`
- `GET /api/zakat/gold-price` — live gold price + nisab in all 6 GCC currencies (1-hour cache)
- `POST /api/zakat/calculate` — stateless zakat calculation using live gold price (gold 85g standard)
- `GET/POST /api/zakat/records`
- `GET /api/products` — filterable halal product directory

## Frontend Pages (`artifacts/app/src/pages/`)

- `/` — Dashboard: net worth, investments, monthly spend, zakat estimate, recent transactions, spending by category
- `/accounts` — CRUD for halal accounts with 6-currency GCC selector (SAR/AED/KWD/BHD/QAR/OMR)
- `/transactions` — Transaction history with filter + CSV import dialog
- `/investments` — Portfolio tracker with gain/loss % per investment
- `/zakat` — Full zakat calculator: live gold price banner (updated hourly), per-currency nisab, 6-currency selector, save history
- `/products` — Halal product directory with search, type filter (banks/sukuk/ETF/gold), country filter (all 6 GCC + International)

## GCC Currency Support

Defined in `artifacts/app/src/lib/currencies.ts`:
- SAR (Saudi Arabia), AED (UAE), KWD (Kuwait), BHD (Bahrain), QAR (Qatar), OMR (Oman)
- All use fixed USD pegs; nisab computed live per currency from gold price

## Live Gold Price (Nisab)

- `artifacts/api-server/src/lib/goldPrice.ts` — fetches from `api.metals.live` (free, no auth), falls back to `goldprice.org`, caches 1 hour
- 85g gold standard (AAOIFI / most major Islamic finance institutions)
- Fallback price used if all APIs unavailable (isFallback flag returned to client)

## CSV Import

- Endpoint: `POST /api/transactions/import?accountId=N` with `Content-Type: text/csv`
- Required columns: `date`, `amount` — optional: `description`, `type`, `category`
- Type inferred from amount sign if not present (positive = income, negative = expense)
- Category matched by name (case-insensitive) against existing categories; defaults to "Other"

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

## Authentication (Clerk)

- **Provider**: Replit-managed Clerk Auth (`@clerk/react` frontend, `@clerk/express` backend)
- **Sign-in/sign-up**: Hosted at `/sign-in` and `/sign-up` with branded Mizan appearance (deep teal + gold)
- **Protected routes**: All app routes require sign-in; unauthenticated users redirect to `/sign-in`
- **API protection**: All `/api` routes (except `/api/health`, `/api/zakat/gold-price`) protected by `requireAuth` middleware (401 if no session)
- **Per-user data**: `userId` column added to `accounts`, `transactions`, `investments`, `zakat_records` tables — all queries filtered by authenticated user's ID
- **Clerk proxy**: `artifacts/api-server/src/middlewares/clerkProxyMiddleware.ts` proxies Clerk API at `/api/__clerk`
- **Query cache invalidation**: `ClerkQueryClientCacheInvalidator` in App.tsx clears TanStack Query cache on user switch
- **Logo**: `artifacts/app/public/logo.svg` — displayed on Clerk sign-in/sign-up pages
- **Layout**: User profile (name + avatar) and sign-out button shown in sidebar footer

## Seed Data

- **Categories**: 14 halal categories (incl. Business/Savings) seeded on first startup
- **Halal Products**: 25 products across all 6 GCC countries — banks, sukuk, ETFs, gold — seeded on first startup via `artifacts/api-server/src/routes/seed.ts`
  - Saudi Arabia: Al Rajhi, Alinma, Bank Al Jazira, Saudi Sukuk, Physical Gold (SABB), Franklin Templeton GCC Sukuk ETF
  - UAE: ADIB, Dubai Islamic Bank, Emaar Sukuk, UAE Government Sukuk, DFSA Gold
  - Kuwait: Kuwait Finance House, Boubyan Bank, Kuwait Government Sukuk
  - Qatar: Qatar Islamic Bank, Masraf Al Rayan
  - Bahrain: Bahrain Islamic Bank, Al Baraka Banking Group
  - Oman: Meethaq (Bank Muscat), Bank Nizwa, Muscat Gold
  - International: iShares MSCI World Islamic ETF, SP Funds Shariah ETF, Wahed Invest, Saturna Sukuk Fund
- **Note**: Sample account/transaction/investment data seeding removed (requires userId; each user starts with a clean slate)

## Important Notes

- Vite dev server proxies `/api` → `http://localhost:8080` (configured in `artifacts/app/vite.config.ts`)
- Numeric fields from Drizzle are returned as strings → always `parseFloat()` before sending to client
- Zakat nisab uses gold standard (85g) — both API and UI
- No riba, interest, or conventional finance terminology anywhere in the codebase
- Gold price API may be blocked in Replit sandbox → fallback price is used; `isFallback: true` shown to user as "est." badge
- Tailwind v4: `tailwindcss({ optimize: false })` in vite.config.ts prevents Clerk theme layer reordering in prod builds
- `@layer theme, base, clerk, components, utilities` in index.css enables Clerk cssLayerName integration

See the `pnpm-workspace` skill for workspace structure and TypeScript setup details.
