# Project Structure — CommerceOps

## Root Directory

```
commerceops/
├── .env.example                   # Environment variable template
├── AGENTS.md                      # AI coding agent instructions
├── README.md                      # Project overview & quick start
├── docs/
│   ├── PRODUCT.md                 # Product requirements
│   ├── ARCHITECTURE.md            # Technical architecture
│   ├── PROJECT_STRUCTURE.md       # This file
│   ├── DATABASE.md                # Database schema & migrations
│   ├── API.md                     # API & Server Action contracts
│   ├── SECURITY.md                # Security rules & checklist
│   ├── UI_UX.md                   # Design system documentation
│   ├── TESTING.md                 # Testing strategy
│   ├── ROADMAP.md                 # Implementation milestones
│   └── DEPLOYMENT.md              # Deployment & environment guide
├── back_end/                      # Currently empty; reserved for future
└── front_end/                     # Next.js 16 App Router frontend
    ├── package.json
    ├── tsconfig.json
    ├── next.config.ts
    ├── tailwind.config.ts
    ├── src/
    │   ├── app/                   # Next.js App Router
    │   │   ├── (auth)/            # Auth route group
    │   │   │   ├── login/
    │   │   │   │   └── page.tsx
    │   │   │   └── register/
    │   │   │       └── page.tsx
    │   │   ├── (dashboard)/       # Main app route group
    │   │   │   ├── layout.tsx     # Dashboard shell
    │   │   │   ├── loading.tsx
    │   │   │   ├── not-found.tsx
    │   │   │   ├── page.tsx       # Landing → redirects after auth
    │   │   │   ├── inbox/         # Exception Inbox
    │   │   │   │   └── page.tsx
    │   │   │   ├── orders/        # All Orders master view
    │   │   │   │   └── page.tsx
    │   │   │   ├── orders/[id]/   # Order detail
    │   │   │   │   └── page.tsx
    │   │   │   ├── inventory/     # Inventory & Sync Ledger
    │   │   │   │   └── page.tsx
    │   │   │   ├── import/        # CSV Import page
    │   │   │   │   └── page.tsx
    │   │   │   ├── rules/         # Exception Rules Engine
    │   │   │   │   └── page.tsx
    │   │   │   ├── analytics/     # Ops Analytics
    │   │   │   │   └── page.tsx
    │   │   │   ├── playbook/      # Operations Playbook / Guide
    │   │   │   │   └── page.tsx
    │   │   │   └── settings/      # Workspace & settings
    │   │   │       └── page.tsx
    │   │   └── page.tsx
    │   ├── components/            # Reusable design system components
    │   │   ├── ui/                # Primitive components (button, badge, input, etc.)
    │   │   │   ├── button.tsx
    │   │   │   ├── badge.tsx
    │   │   │   ├── input.tsx
    │   │   │   ├── textarea.tsx
    │   │   │   ├── select.tsx
    │   │   │   ├── checkbox.tsx
    │   │   │   ├── radio.tsx
    │   │   │   ├── switch.tsx
    │   │   │   ├── toggle.tsx
    │   │   │   ├── dialog.tsx
    │   │   │   ├── drawer.tsx
    │   │   │   ├── toast.tsx
    │   │   │   ├── tooltip.tsx
    │   │   │   ├── tabs.tsx
    │   │   │   └── dropdown.tsx
    │   │   ├── layout/            # Structural layout components
    │   │   │   ├── app-shell.tsx
    │   │   │   ├── sidebar.tsx
    │   │   │   ├── header.tsx
    │   │   │   └── workspace-switcher.tsx
    │   │   ├── triage/            # Exception Inbox specific
    │   │   │   ├── exception-table.tsx
    │   │   │   ├── severity-badge.tsx
    │   │   │   ├── triage-actions.tsx
    │   │   │   ├── slide-over-drawer.tsx
    │   │   │   └── exception-card.tsx
    │   │   ├── import/            # CSV Import components
    │   │   │   ├── csv-upload.tsx
    │   │   │   ├── column-mapper.tsx
    │   │   │   └── import-preview.tsx
    │   │   └── shared/            # Shared composite components
    │   │       ├── search-bar.tsx
    │   │       ├── filter-bar.tsx
    │   │       ├── empty-state.tsx
    │   │       └── loading-spinner.tsx
    │   ├── server/                # Server-side code
    │   │   ├── db/                # Database schema & Drizzle client
    │   │   │   ├── client.ts
    │   │   │   ├── schema.ts
    │   │   │   └── migrations/
    │   │   │       ├── 001_initial.sql
    │   │   │       └── 002_add_sample_data.sql
    │   │   ├── auth/              # Better Auth configuration
    │   │   │   └── index.ts
    │   │   └── actions/           # Server Actions
    │   │       ├── triage.ts
    │   │       ├── import.ts
    │   │       └── workspace.ts
    │   ├── lib/                   # Shared utilities
    │   │   ├── exceptions.ts      # Exception detection rules engine
    │   │   ├── csv-parser.ts      # PapaParse wrapper & validation
    │   │   ├── sample-data.ts     # 50-order sample dataset generator
    │   │   └── utils.ts           # General utilities (cn, formatting, etc.)
    │   └── styles/                # Additional styles
    │       └── globals.css
    └── docs/                      # Documentation (mirrors root/docs)
        ├── PRODUCT.md
        ├── ARCHITECTURE.md
        ├── PROJECT_STRUCTURE.md
        └── ...
```

## Directory Conventions

| Directory | Purpose |
| :--- | :--- |
| `src/app/` | Next.js App Router pages and layouts |
| `src/components/ui/` | Primitive UI components (button, input, badge, etc.) |
| `src/components/layout/` | Structural layout (sidebar, header, workspace-switcher) |
| `src/components/triage/` | Inbox-specific components (exception table, severity badge, drawer) |
| `src/components/import/` | CSV import components (upload, column mapper, preview) |
| `src/components/shared/` | Composite components used across pages (search bar, filter bar, empty state, loading spinner) |
| `src/server/db/` | Drizzle schema, client, and migration files |
| `src/server/auth/` | Better Auth configuration and plugins |
| `src/server/actions/` | Server Action implementations |
| `src/lib/` | Shared utilities (exception rules, CSV parsing, sample data, formatting) |
| `src/styles/` | Additional global styles (if needed beyond Tailwind) |

## Naming Conventions

- **Files:** `kebab-case` (e.g., `exception-table.tsx`, `column-mapper.tsx`)
- **Components:** `PascalCase` (e.g., `ExceptionTable`, `SeverityBadge`)
- **Variables:** `camelCase` (e.g., `orderNumber`, `severityLevel`)
- **Constants:** `UPPER_SNAKE_CASE` (e.g., `SEVERITY_LEVELS`, `EXCEPTION_TYPES`)
- **SQL migrations:** `001_description.sql`, `002_description.sql` (sequential numbering)

## Why This Structure?

1. **Feature-based grouping** — Components for related features (triage, import, rules) are grouped together, making it easy to find and modify feature-specific code.
2. **Server/Components separation** — `src/server/` holds all DB and auth logic; `src/components/` holds UI; `src/app/` is the Next.js router.
3. **Absolute import paths** — All imports resolve from `src/` root, eliminating relative path confusion (`import { ... } from '@/components/...'`).
4. **Scalable** — New features can be added by creating a new folder under `src/components/` and `src/app/` without touching existing code.
5. **No unnecessary abstractions** — Every folder has a clear purpose; no empty abstractions or overengineered layering.

## Quick Navigation

| Path | Purpose |
| :--- | :--- |
| `src/app/(dashboard)/layout.tsx` | Dashboard shell with sidebar + header |
| `src/app/(dashboard)/sidebar.tsx` | Collapsible navigation with workspace switcher |
| `src/app/(dashboard)/inbox/page.tsx` | Exception Inbox (default triage view) |
| `src/server/db/schema.ts` | Full Drizzle schema definition |
| `src/server/auth/index.ts` | Better Auth config + workspace plugin |
| `src/lib/exceptions.ts` | Exception detection rules engine |
| `src/lib/sample-data.ts` | 50-order sample dataset generator |