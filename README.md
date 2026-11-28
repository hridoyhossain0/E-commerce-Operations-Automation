# CommerceOps — E-commerce Operations Exception Center

A modern, minimal, and calm operations triage dashboard for small Shopify stores, WooCommerce businesses, and independent online retailers.

**CommerceOps surfaces only orders, inventory items, and customer records that need attention—rather than overwhelming operators with routine, healthy orders.**

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables
cp .env.example .env
# Edit .env with your Neon connection string and Better Auth settings

# 3. Run development server
npm run dev

# 4. Open http://localhost:3000
```

---

## Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start development server (Turbopack) |
| `npm run build` | Create production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type check |

---

## Core Features (MVP)

- **Exception Inbox** — Default triage view with severity grouping (Critical, Warning, Needs Info)
- **CSV Import** — PapaParse-assisted order and inventory import with AI column mapping
- **All Orders Master View** — Search, filtering, slide-over detail inspection
- **Inventory & Sync Ledger** — Stock levels, low-stock alerts, cross-channel mismatches
- **Exception Rules Engine** — IF-THEN configurable rules with severity levels
- **Built-in Playbook** — Integrated operations guide and exception reference
- **Multi-Tenant Workspaces** — Strict row-level isolation per store/client
- **Analytics Dashboard** — Exception rate, resolution time, root causes, value at risk
- **Authentication** — Email/Password + Magic Link with workspace switching

---

## Design Principles

- **Calm Triage Aesthetic** — High contrast, monospace IDs/SKUs, minimal visual noise
- **Deterministic-First** — Financial and inventory calculations are strict TypeScript logic, not AI
- **Row-Level Tenant Isolation** — One workspace never leaks data into another
- **Keyboard-Friendly** — All workflows navigable via keyboard
- **Zero-Empty-State Onboarding** — 1-click sample dataset so new users can test triage immediately

---

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Database:** Neon Serverless PostgreSQL
- **ORM:** Drizzle ORM
- **Authentication:** Better Auth
- **CSV Parsing:** PapaParse
- **Deployment:** Vercel