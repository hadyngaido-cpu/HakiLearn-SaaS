# HakiLearn

**Literacy intelligence platform for Junior High Schools in Ghana.**

Built by **5MiMu** · Multi-tenant · Offline-first · Tablet-first

---

## Product overview

HakiLearn diagnoses, differentiates, and supports learner literacy at the right level — across every learner, every class, every school. It serves four distinct roles: `platform_admin`, `school_admin`, `teacher`, and `learner`.

---

## Tech stack

| Layer      | Technology                                       |
| ---------- | ------------------------------------------------ |
| Framework  | Next.js 15 (App Router)                          |
| Language   | TypeScript 5 (strict + noUncheckedIndexedAccess) |
| Styling    | Tailwind CSS v3 + shadcn/ui                      |
| State      | TanStack Query v5                                |
| Forms      | React Hook Form + Zod                            |
| Backend    | Supabase (PostgreSQL + Auth + Storage + RLS)     |
| Unit tests | Vitest v2 + React Testing Library                |
| E2E tests  | Playwright                                       |
| Linting    | ESLint (Next.js config) + Prettier               |
| Git hooks  | Husky + lint-staged                              |
| Deployment | Vercel                                           |

---

## Getting started

### Prerequisites

- Node.js 20+
- pnpm 9+ (workspace managed at repo root)
- A Supabase project (or use the stub values in `.env.local` for build-only work)

### Install

```bash
# From the monorepo root
pnpm install

# Or from within this package
cd artifacts/hakilearn
pnpm install
```

### Environment variables

```bash
cp .env.example .env.local
# Edit .env.local and fill in your Supabase project URL and anon key
```

See `.env.example` for all available variables.

### Run the dev server

```bash
pnpm dev
# → http://localhost:3000
```

### Verify the build

Run all five verification commands in order:

```bash
pnpm build        # Next.js production build
pnpm typecheck    # TypeScript — zero errors required
pnpm lint         # ESLint — zero errors required
pnpm test         # Vitest unit tests
pnpm test:e2e     # Playwright E2E (requires a prior `pnpm build`)
```

---

## Project structure

```
artifacts/hakilearn/
├── app/                      # Next.js App Router
│   ├── (public)/             # Public pages (home, marketing)
│   ├── (auth)/               # Auth pages (login, invite acceptance)
│   ├── (protected)/          # Authenticated pages (dashboard, etc.)
│   ├── globals.css           # Tailwind base + design tokens
│   ├── layout.tsx            # Root layout
│   ├── loading.tsx           # Root loading UI
│   ├── error.tsx             # Root error boundary
│   ├── global-error.tsx      # Global error boundary (wraps root layout)
│   └── not-found.tsx         # 404 page
│
├── components/
│   ├── ui/                   # shadcn/ui primitives (Button, Input, Label…)
│   ├── feedback/             # LoadingSpinner, ErrorBoundary, Unauthorized
│   └── layout/               # SkipToContent, Shell (added in BP-006)
│
├── domains/                  # 20 empty domain folders — populated per build pack
│   ├── tenant/
│   ├── auth/
│   ├── learner/
│   ├── teacher/
│   ├── diagnostic/
│   ├── screening/
│   ├── mastery-gate/
│   ├── reading-level/
│   └── … (see full list below)
│
├── lib/
│   ├── env.ts                # Zod-validated environment variables (server-only)
│   ├── errors.ts             # AppError hierarchy + safe utilities
│   ├── feature-flags.ts      # Feature flag registry
│   ├── logger.ts             # Structured logger (JSON in prod, pretty in dev)
│   ├── utils.ts              # cn() Tailwind merge helper
│   ├── query/provider.tsx    # TanStack QueryProvider
│   └── supabase/
│       ├── browser.ts        # Singleton browser client
│       └── server.ts         # Per-request server client (cookie-forwarding)
│
├── tests/                    # Vitest unit tests
│   ├── lib/
│   └── components/
│
├── e2e/                      # Playwright E2E tests
│   └── home.spec.ts
│
├── .env.example              # Environment variable template
├── .env.local                # Local overrides (not committed)
├── tailwind.config.ts
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
└── components.json           # shadcn/ui configuration
```

---

## Domain map

| Domain                  | Tier      | Build Pack |
| ----------------------- | --------- | ---------- |
| `tenant`                | Core      | BP-002     |
| `auth`                  | Core      | BP-002     |
| `learner`               | Core      | BP-003     |
| `teacher`               | Core      | BP-003     |
| `school-admin`          | Core      | BP-003     |
| `platform-admin`        | Core      | BP-003     |
| `diagnostic`            | Engine    | BP-004     |
| `screening`             | Engine    | BP-004     |
| `reading-level`         | Engine    | BP-005     |
| `mastery-gate`          | Engine    | BP-005     |
| `curriculum`            | Content   | BP-006     |
| `content`               | Content   | BP-006     |
| `assignment`            | Workflow  | BP-007     |
| `progress`              | Workflow  | BP-007     |
| `notification`          | Support   | BP-008     |
| `report`                | Support   | BP-008     |
| `gamification`          | Extension | BP-009     |
| `offline-sync`          | Extension | BP-002     |
| `professional-learning` | Extension | BP-010     |
| `billing`               | Platform  | BP-011     |

---

## Roles

Exactly four roles are supported. No other roles exist.

| Role             | Scope                 | Description                            |
| ---------------- | --------------------- | -------------------------------------- |
| `platform_admin` | Cross-tenant          | 5MiMu operations team                  |
| `school_admin`   | Single tenant         | Per-school configuration and reporting |
| `teacher`        | Classes within school | Teaching, assessment, intervention     |
| `learner`        | Own profile           | Learning activities and progress       |

---

## Feature flags

All flags default to `false`. Only the six approved flags are recognised — unknown `NEXT_PUBLIC_FEATURE_*` variables are silently ignored. Only the exact string `"true"` enables a flag; `"TRUE"`, `"1"`, `"yes"`, or any other value resolves to `false`.

| Flag                   | Environment variable                        | Introduced |
| ---------------------- | ------------------------------------------- | ---------- |
| `offlineMode`          | `NEXT_PUBLIC_FEATURE_OFFLINE_MODE`          | BP-002     |
| `aiRecommendations`    | `NEXT_PUBLIC_FEATURE_AI_RECOMMENDATIONS`    | BP-009     |
| `analytics`            | `NEXT_PUBLIC_FEATURE_ANALYTICS`             | BP-008     |
| `gamification`         | `NEXT_PUBLIC_FEATURE_GAMIFICATION`          | BP-007     |
| `disciplinaryLiteracy` | `NEXT_PUBLIC_FEATURE_DISCIPLINARY_LITERACY` | BP-006     |
| `contentStudio`        | `NEXT_PUBLIC_FEATURE_CONTENT_STUDIO`        | BP-010     |

See `.env.example` for usage.

---

## Security invariants

1. **No public self-signup** — all accounts are created by invitation only.
2. **RLS is the authorization boundary** — the service-role key never appears in client code.
3. **Tenant isolation** — every query that touches school data is filtered by `school_id`; cross-tenant access throws `TenantIsolationError`.
4. **Feature flags control visibility only** — mastery gates, scoring, and clinical logic are always on.
5. **No PII in logs** — learner names, guardian contacts, and raw assessment responses must not appear in structured log output.

---

## Build packs

| Pack          | Scope                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------ |
| **BP-001** ✅ | Foundation: Next.js, Tailwind, shadcn/ui, TanStack Query, Supabase wrappers, Vitest, Playwright, route scaffolding |
| **BP-002**    | Auth: Supabase Auth, middleware, session, invite flow                                                              |
| **BP-003**    | Multi-tenant data model: school, user, role, RLS policies                                                          |
| **BP-004**    | Diagnostic engine: screening, item delivery, response capture                                                      |
| **BP-005**    | Mastery & reading levels: gates, band assignment, intervention triggers                                            |
| **BP-006**    | Curriculum & teacher workflow: class management, assignments, dashboard                                            |
| **BP-007**    | Learner portal & progress tracking                                                                                 |
| **BP-008**    | Notifications & reports                                                                                            |
| **BP-009**    | Gamification                                                                                                       |
| **BP-010**    | Professional learning                                                                                              |
| **BP-011**    | Billing & platform admin                                                                                           |

---

## Contributing

All changes must pass the five verification commands before merging. TypeScript strict mode and zero ESLint errors are non-negotiable. See `replit.md` for project-wide conventions.
