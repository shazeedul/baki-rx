# AGENTS.md — bakirx

This file is the source of truth for AI coding agents (Claude Code, Cursor, etc.) working on this repo. Read this before generating or modifying code. It documents the folder structure, the data model, the sync architecture, the business logic, and the screen-by-screen responsibilities.

---

## 1. Project Overview

**bakirx** is an offline-first mobile app (Expo / React Native) for pharmacies to track customer **baki** — running credit/due balances. Pharmacy staff record two independent kinds of transactions against a customer:

- **Sales** — a debit. The customer owes the pharmacy this amount.
- **Collections** — a credit. The customer paid the pharmacy this amount.

There is **no foreign key or join between `sales` and `collections`** — they are deliberately independent ledgers. A customer's outstanding balance is *derived*, never stored.

The app must work fully offline (no network required to record a sale, add a customer, or take a payment) and reconcile with a shared Supabase backend when connectivity is available.

---

## 2. Tech Stack

- **Client:** Expo (React Native), file-based routing (`app/` = Expo Router)
- **Local storage:** SQLite (via `expo-sqlite`), schema in `database/sqlite/schema.ts`
- **Remote backend:** Supabase (Postgres + Auth + RLS)
- **Sync model:** Pull → Merge → Push, Last-Write-Wins (LWW) conflict resolution

---

## 3. Folder Structure

```
bakirx/
├── app/                          # Expo Router file-based routes (screens)
│   ├── _layout.tsx               # Root layout: auth gate, global providers (DB, sync context)
│   ├── index.tsx                 # Entry redirect → (tabs) if authed, (auth)/login if not
│   ├── (auth)/
│   │   └── login.tsx             # Supabase auth login
│   └── (tabs)/
│       ├── _layout.tsx           # Bottom tab navigator
│       ├── dashboard/
│       │   └── index.tsx         # Today's totals, top outstanding balances, sync status
│       ├── customers/
│       │   ├── index.tsx         # Customer list with computed baki balance per row
│       │   ├── create.tsx        # New customer form
│       │   ├── edit.tsx          # Edit customer form
│       │   └── details.tsx       # Merged sales+collections ledger, running balance
│       ├── sales/
│       │   ├── index.tsx         # Sales list, filterable by customer/date
│       │   ├── create.tsx        # New sale (debit) entry, optional customer / walk-in
│       │   └── edit.tsx          # Edit an existing sale
│       ├── collections/
│       │   ├── index.tsx         # Collections list, filterable by customer/date
│       │   └── create.tsx        # New payment (credit) entry — no edit screen, by design
│       ├── reports/
│       │   └── index.tsx         # Aggregate reporting across a date range
│       └── sync/
│           └── index.tsx         # Manual sync trigger, pending-write count, last-synced time
├── components/                    # Shared, generic UI components (buttons, inputs, cards)
├── features/                      # Domain-specific components, grouped by feature
│   ├── auth/
│   ├── customers/
│   ├── sales/
│   ├── collections/
│   ├── reports/
│   └── sync/
├── database/
│   ├── sqlite/
│   │   ├── schema.ts              # CREATE TABLE statements (local SQLite schema)
│   │   ├── migrations/            # Versioned local schema migrations
│   │   └── repositories/          # CRUD + query access per table (customers, sales, collections)
│   └── supabase/
│       ├── client.ts              # Supabase client initialization
│       ├── rpc.ts                 # Remote function calls (e.g. has_business_access)
│       └── auth.ts                # Session/auth helpers, current business context
├── sync/
│   ├── queue.ts                    # Tracks pending local writes awaiting push
│   ├── pull.ts                     # Fetches remote changes since last_sync_timestamp
│   ├── push.ts                     # Pushes local dirty (sync_status != 'synced') rows to Supabase
│   ├── merge.ts                    # Reconciles local vs remote rows, applies LWW
│   └── sync-manager.ts             # Orchestrates the pull → merge → push cycle
├── services/                       # Cross-cutting business logic (e.g. balance calculation)
├── hooks/                          # Custom React hooks (useSync, useCustomerBalance, useAuth)
├── utils/                          # Generic utility functions
├── types/                          # Shared TypeScript types/interfaces
└── constants/                      # App-wide constants
```

A few structural conventions worth preserving as the codebase grows:

- **`app/` stays thin.** Route files should compose from `features/` and `hooks/`, not contain business logic or direct database calls themselves.
- **`features/<domain>/` mirrors the route domains** (`customers`, `sales`, `collections`, `reports`, `sync`, `auth`) — when adding a new screen under an existing domain, its supporting components belong in the matching `features/` folder, not `components/`. `components/` is reserved for genuinely generic, cross-domain UI.
- **`database/sqlite/repositories/` is the only layer allowed to run SQL.** Screens and features call repositories; repositories call `expo-sqlite`.
- **`database/supabase/` is the only layer allowed to call Supabase directly.** The `sync/` layer is the only consumer of `database/supabase/*` — screens should never import from `database/supabase/` directly.

---

## 4. Data Model

### 4.1 Local — Expo SQLite (`database/sqlite/schema.ts`)

| Table | Purpose | Notes |
|---|---|---|
| `sync_metadata` | One row per table, tracks `last_sync_timestamp` | Drives incremental pulls |
| `businesses` | Read-only mirror of the tenant record | Never written to locally except by pull |
| `customers` | Customer directory | Has `sync_status` |
| `sales` | Debit ledger | Has `sync_status`, FK to `customers.id` |
| `collections` | Credit ledger | Has `sync_status`, FK to `customers.id` |

All IDs and dates are stored as `TEXT` (SQLite has no native UUID/timestamp type). `sync_status` is one of: `'created' | 'updated' | 'synced'` — this is the local equivalent of a dirty flag and is what `sync/push.ts` filters on.

`business_id` is denormalized onto `customers`, `sales`, and `collections` locally, even though a single-business install will only ever have one `business_id` in the table — this keeps the local schema structurally identical to remote and makes multi-business support (e.g. staff working across pharmacies) a non-breaking future change.

### 4.2 Remote — Supabase Postgres

| Table | Purpose | Notes |
|---|---|---|
| `profiles` | 1:1 with `auth.users`, created automatically via `handle_new_user()` trigger | `id` = `auth.users.id` |
| `businesses` | The tenant record | `subscription_status` defaults to `'trialing'` |
| `business_members` | Join table: which `profiles` belong to which `businesses`, with a `role` | `role ∈ {owner, admin, staff}` |
| `customers` | Customer directory | `created_by` tracks the staff member who added them |
| `sales` | Debit ledger | `customer_id` nullable — see §6.4. Uses `sale_date` instead of generic `date`. |
| `collections` | Credit ledger | `customer_id` nullable — see §6.4. Uses `collection_date` instead of generic `date`. |

Soft deletes only: every transactional table has `deleted_at`, and there are intentionally **no DELETE RLS policies**. Deleting a record client-side means setting `deleted_at = now()` and syncing that update, never issuing an actual `DELETE`.

### 4.3 Local ↔ Remote field mapping

Field names match 1:1 between SQLite and Postgres, so repositories can serialize/deserialize without a translation layer, with two exceptions:
- Postgres `amount` is `DECIMAL(12,2)`; SQLite `amount` is `REAL` — repositories must round/format consistently on both read and write to avoid float drift.
- Postgres timestamps are `TIMESTAMPTZ`; SQLite stores them as ISO-8601 `TEXT`. Always write UTC ISO strings locally so string comparison for LWW stays correct.

---

## 5. Multi-Tenancy & Security (RLS)

Access control is entirely business-scoped via `public.has_business_access(business_id)`, a `SECURITY DEFINER` function checking `business_members`. Every table's RLS policies (`SELECT`/`INSERT`/`UPDATE`) call this helper — there is no per-row owner check beyond business membership, so any `staff`, `admin`, or `owner` on a business has equal read/write access to that business's customers, sales, and collections. Role (`owner`/`admin`/`staff`) is currently stored but **not yet enforced** by any RLS policy — if role-based restrictions (e.g. staff can't edit past sales) are needed, that logic must be added either as new RLS policies or in application code.

There are no RLS policies on `business_members` for `INSERT`/`UPDATE`/`DELETE`, meaning a new member can only be added by a privileged/service-role process (e.g. a signup Edge Function), never directly by an authenticated client. **This is the mechanism that should back the tenant/business onboarding flow — see §11.**

---

## 6. Core Business Logic

### 6.1 Baki (Outstanding Balance) Calculation

For a given customer:

```
balance = SUM(sales.amount WHERE customer_id = X AND deleted_at IS NULL)
        − SUM(collections.amount WHERE customer_id = X AND deleted_at IS NULL)
```

- `balance > 0` → customer owes the pharmacy (baki).
- `balance <= 0` → customer is settled or has a credit with the pharmacy.

This must always be computed from the two independent tables at read time (locally, from SQLite, for offline support) — it is **not** a stored column anywhere. Any "customer list with balances" screen (`customers/index.tsx`) needs an aggregate query, not a table scan in JS, once the customer count grows.

### 6.2 Sales Workflow (Debit Entry)

1. Staff fills out `sales/create.tsx`, picking an existing customer or leaving it unset (walk-in — see §6.4).
2. A new row is inserted **locally first**: `id` = client-generated UUID, `sync_status = 'created'`, `updated_at` = client's current time.
3. The write is enqueued via `sync/queue.ts`.
4. When sync runs, `sync/push.ts` sends all rows where `sync_status != 'synced'` to Supabase.
5. On successful push, local `sync_status` flips to `'synced'`.
6. Edits (`sales/edit.tsx`) follow the same path: local update sets `sync_status = 'updated'` and a fresh client `updated_at`.

### 6.3 Collections Workflow (Payment Entry)

Same create/sync flow as sales, with `payment_method` instead of `description`. Note there is **no `collections/edit.tsx`** in the route tree — by design, a recorded payment is not meant to be edited after the fact. Correcting a mistaken collection should be done as a soft delete (`deleted_at = now()`) plus a new corrected entry, preserving an audit trail. If an edit screen is added later, treat that as a deliberate policy change, not a missing screen.

### 6.4 Customer Workflow

- `customers/create.tsx` / `customers/edit.tsx`: standard local-first CRUD, same `sync_status` mechanics as above.
- `customers/details.tsx`: shows a customer's combined ledger — sales and collections merged into one chronological feed with a running balance — plus the current baki total from §6.1.
- **Walk-in transactions:** `customer_id` is nullable on both `sales` and `collections`, so a sale or payment can be recorded without attaching it to a customer record. These won't appear on any customer's baki ledger and should be visually distinguished (e.g. "Walk-in") in `sales/index.tsx` and `collections/index.tsx`.

---

## 7. Sync Architecture (Pull → Merge → Push)

Orchestrated by `sync/sync-manager.ts`, which runs the three phases in order on demand (manual trigger from `sync/index.tsx`) and, per prior architectural decisions for this app, as a lazy fallback rather than automatically on login.

### 7.1 `sync/queue.ts`
Maintains the set of pending local writes. Every local insert/update to `customers`, `sales`, or `collections` should register here (in practice, this can just mean "rows where `sync_status != 'synced'`" rather than a separate queue table — confirm which pattern the repositories use before adding new write paths).

### 7.2 `sync/pull.ts`
For each syncable table, reads `sync_metadata.last_sync_timestamp` and fetches remote rows with `updated_at > last_sync_timestamp` (including soft-deleted rows, so local deletions can be applied). Updates `sync_metadata` after a successful pull.

### 7.3 `sync/merge.ts`
Reconciles pulled remote rows against local rows sharing the same `id`. This is where Last-Write-Wins is applied — see §7.6.

### 7.4 `sync/push.ts`
Sends all local rows with `sync_status != 'synced'` to Supabase (upsert semantics keyed on `id`). On success, marks them `'synced'` locally.

### 7.5 `sync/sync-manager.ts`
Runs pull → merge → push as a single cycle, surfaces progress/errors to `sync/index.tsx`, and updates whatever "last synced at" indicator the UI shows.

### 7.6 Conflict Resolution — Last-Write-Wins

When the same record has both a local unsynced change and a newer remote change, `merge.ts` should keep whichever row has the later `updated_at`. **This only works if `updated_at` is trustworthy as a client-set timestamp end-to-end** — see the open issue in §11 before relying on this in production.

---

## 8. Screens

| Route | Responsibility |
|---|---|
| `app/_layout.tsx` | Root layout: auth gate, global providers (DB, sync context) |
| `app/index.tsx` | Entry redirect → `(tabs)` if authenticated, `(auth)/login` if not |
| `(auth)/login.tsx` | Supabase auth login |
| `(tabs)/_layout.tsx` | Bottom tab navigator: Dashboard, Customers, Sales, Collections, Reports, Sync |
| `dashboard/index.tsx` | At-a-glance: today's sales/collections totals, top outstanding balances, sync status |
| `customers/index.tsx` | Customer list with computed baki balance per row (§6.1), search |
| `customers/create.tsx` | New customer form |
| `customers/edit.tsx` | Edit customer form |
| `customers/details.tsx` | Single customer: merged sales+collections ledger, running balance, current baki |
| `sales/index.tsx` | Sales list, filterable by customer/date |
| `sales/create.tsx` | New sale (debit) entry, optional customer, walk-in support |
| `sales/edit.tsx` | Edit an existing sale |
| `collections/index.tsx` | Collections list, filterable by customer/date |
| `collections/create.tsx` | New payment (credit) entry — no corresponding edit screen, see §6.3 |
| `reports/index.tsx` | Aggregate reporting: totals over a date range, outstanding baki summary across customers |
| `sync/index.tsx` | Manual sync trigger, pending-write count, last-synced timestamp, error surface |

---

## 9. Auth Flow

1. User signs in via `(auth)/login.tsx` using Supabase Auth.
2. `handle_new_user()` trigger auto-creates a matching `public.profiles` row on first signup.
3. Business membership (which `business_id` this user can access) comes from `business_members` — a user with no membership row has access to nothing under RLS. Provisioning that first membership row is not yet defined in this codebase (see §11).
4. Local SQLite is scoped to whatever `business_id` the authenticated session resolves to; `database/supabase/auth.ts` should expose the current session/business context to the rest of the app.

---

## 10. Conventions & Non-Negotiable Rules

- `sales` and `collections` are independent — never introduce a foreign key or join between them.
- All writes go **local-first**. No screen should block on network access to save data.
- `id` is always a client-generated UUID (v4), generated at creation time, not left for the server to assign — this is required for the local-first + LWW model to work.
- Soft deletes only (`deleted_at`), never hard `DELETE`, on any synced table.
- `business_id` must be present on every row of `customers`, `sales`, `collections` — RLS depends on it.
- The `database/supabase/*` files are the only place that should talk to Supabase directly; screens and features should go through repositories (`database/sqlite/repositories/`) and the sync layer, not call Supabase directly.
- Money fields: keep to 2 decimal places consistently between SQLite `REAL` and Postgres `DECIMAL(12,2)` — round at the repository boundary, not ad hoc in UI code.

---

## 11. Known Issues / Open Decisions

- **`updated_at` trigger vs. client-authoritative LWW timestamp:** `handle_updated_at()` currently overwrites `updated_at = NOW()` on every Postgres `UPDATE`, which will clobber the client-set timestamp that `sync/merge.ts` needs for correct Last-Write-Wins resolution. Before relying on §7.6, decide whether to (a) drop `updated_at` from that trigger and let the client value pass through untouched, (b) split into a client-owned `updated_at` and a separate server-owned `synced_at`/`touched_at` column, or (c) confirm this schema intentionally moves away from client-authoritative timestamps and adjust the merge strategy accordingly.
- **Business onboarding/provisioning:** A basic onboarding flow has been added. Users with 0 memberships are redirected to a "create or join a business" screen, and users with 2+ memberships are prompted to select their active business context.
- **Multi-Tenancy Local Scoping:** The local SQLite database holds data for *all* of the user's businesses. Repositories must ensure all queries (SELECT, UPDATE, DELETE) are explicitly scoped via a `WHERE business_id = ?` clause. The local database is *not* wiped when switching businesses, enabling quick offline toggling between pharmacies.
- **Role enforcement:** `business_members.role` exists but no RLS policy differentiates `owner`/`admin`/`staff` permissions yet — all members currently have identical access.
- **Schema shape:** this version models tenancy as a flat `businesses` table rather than a `tenants` → `stores` → `terminals` hierarchy. If multi-store-per-tenant support is still a requirement, this schema will need revisiting before the onboarding flow is built.