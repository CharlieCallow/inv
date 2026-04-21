# Brokerage Invoicing

Multi-user web app for tracking securities trades and billing clients via invoices. Each invoice can reference many trades.

## Stack

- **Framework:** Next.js 15 (App Router) + TypeScript + React 19
- **Database:** PostgreSQL via Prisma
- **Auth:** Auth.js v5 (credentials)
- **UI:** Tailwind CSS + hand-rolled shadcn-style primitives
- **Money:** `Prisma.Decimal` end-to-end; `decimal.js` in app code; `Intl.NumberFormat` at the UI edge only
- **PDF:** `@react-pdf/renderer`
- **CSV:** `papaparse` + Zod per-row validation
- **Tests:** Vitest (money + trade math)

## Non-negotiables

All monetary values are `Decimal(18,4)` in the database and `Decimal` objects in code. JS floats are **never** used for computation. `lib/money.ts` is the single source of truth for currency math; everything else imports from there.

## Getting started

```bash
cp .env.example .env   # set DATABASE_URL and AUTH_SECRET
npm install
npm run db:push        # push schema to an empty Postgres DB
npm run db:seed
npm run dev
```

Seed credentials: `admin@acme.test` / `password`.

## Structure

```
app/                        # Next.js routes
  (app)/                    # auth-guarded shell (layout + dashboard + entities)
  login/                    # public login page
  api/auth/[...nextauth]/   # Auth.js handlers
  api/unbilled-trades/      # JSON endpoint used by the invoice builder
components/ui/              # Button, Input, Table, Card, Badge
lib/
  money.ts                  # currency math (Decimal end-to-end)
  trades.ts                 # gross/net derivation
  invoices.ts               # invoice persistence + numbering + status refresh
  invoice-pdf.tsx           # React-PDF template
  auth.ts                   # Auth.js v5 config + role helpers
  audit.ts                  # audit log writer
  org.ts                    # tenant context for server actions
  prisma.ts                 # Prisma client singleton
prisma/
  schema.prisma             # source of truth for the data model
  seed.ts                   # minimal realistic dataset
server/
  actions/                  # one file per entity; every action starts with schema.parse
  validators/               # Zod schemas
tests/                      # Vitest unit tests
```

## Design decisions (MVP defaults)

- **Invoice numbering:** `INV-YYYY-NNNN`, per-year sequence allocated atomically via `InvoiceNumberCounter` upsert inside a transaction.
- **Tax model:** per-line `taxRate` (Decimal). A client has a `defaultTaxRate` that pre-fills new lines but is overridable. Invoice `tax` is the sum of per-line taxes, each rounded half-even to 2 dp so `subtotal + tax = total` exactly.
- **Multi-tenancy:** every tenant-scoped row carries `organizationId`. For MVP there's a single `seed-org`; retrofitting multi-tenant scoping is a middleware change, not a migration-from-hell.
- **Trade ingestion:** manual entry + CSV for Phase 1. REST-API ingestion is deferred to Phase 3 per the plan.

## Phase 1 status

| Slice | End-to-end |
|---|---|
| Auth | ✅ |
| Client CRUD | ✅ |
| Security CRUD | ✅ |
| Trade CRUD | ✅ |
| Trade CSV import (preview → commit) | ✅ |
| Invoice build → issue → PDF | ✅ |
| Payments (partial, status derived) | ✅ |
| Dashboard | ✅ |
| Audit log (writer) | ✅ |

## Phase 2+ not yet built

Email-to-client, aging buckets, audit-log admin viewer, full-text search, FX snapshots, REST API, CSV export, cron for overdue flip.

## Testing

```bash
npm run test          # unit tests
npm run typecheck     # tsc --noEmit
```

`lib/money.ts` and `lib/trades.ts` have unit tests. Invoice-calculation logic is a pure pipeline of those two; the same rounding rules apply.
