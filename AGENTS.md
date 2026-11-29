# CommerceOps Agent Instructions

This is the **single source of truth** for all engineering conventions. Every PR must comply.

---

## Project Structure

```
E-commerce Operations Automation/
├── AGENTS.md                    # This file — central instructions
├── .env.example                 # Environment template (commit this)
├── .gitignore
├── README.md
├── docs/                        # Documentation
│   ├── API.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── DEPLOYMENT.md
│   ├── DEVELOPMENT_GUIDELINES.md
│   ├── ENVIRONMENT_SETUP.md
│   ├── PROJECT_STRUCTURE.md
│   ├── PRODUCT.md
│   ├── ROADMAP.md
│   ├── SECURITY.md
│   ├── TESTING.md
│   └── UI_UX.md                 # Phase 4: Complete design system
├── front_end/                   # Next.js 15 App Router (React 19, Tailwind v4)
│   ├── src/
│   │   ├── app/                 # App Router pages & layouts
│   │   │   ├── (auth)/          # Login, Register
│   │   │   ├── (dashboard)/     # Protected routes
│   │   │   │   ├── inbox/       # Exception triage (default landing)
│   │   │   │   ├── orders/      # Orders list + [id] detail
│   │   │   │   ├── inventory/   # Inventory ledger
│   │   │   │   ├── import/      # CSV Import wizard
│   │   │   │   ├── rules/       # Rules engine
│   │   │   │   ├── analytics/   # Ops metrics
│   │   │   │   ├── playbook/    # Operations guide
│   │   │   │   ├── settings/    # Workspace config
│   │   │   │   └── layout.tsx   # Dashboard shell (sidebar + header)
│   │   │   ├── api/             # Route handlers (auth, webhooks)
│   │   │   ├── globals.css      # CSS variables, global styles
│   │   │   ├── layout.tsx       # Root layout
│   │   │   └── page.tsx         # Root redirect → /inbox
│   │   ├── components/
│   │   │   ├── ui/              # Primitive components (Button, Table, Badge, etc.)
│   │   │   ├── layout/          # Sidebar, Header, AppShell, Drawer
│   │   │   └── shared/          # SearchBar, DataTable, EmptyState, etc.
│   │   ├── lib/                 # Client utilities (auth-client, utils, formatters)
│   │   ├── server/
│   │   │   ├── actions/         # Server Actions (orders, inventory, triage, workspace)
│   │   │   ├── auth/            # Better Auth config (server)
│   │   │   └── db/              # Drizzle schema, migrations, seed, index
│   │   ├── proxy.ts             # Next.js proxy (auth, tenant)
│   │   └── styles/              # Additional globals if needed
│   ├── public/                  # Static assets
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   ├── drizzle.config.ts
│   └── eslint.config.mjs
```

> **Architecture note:** This is a single Next.js application. There is no separate
> API server — all data access, auth, and business logic live in `front_end/src/server/`
> and are exposed through Server Actions. Database migrations are owned exclusively by
> `front_end/drizzle.config.ts`.

---

## Code Style & Conventions

### Imports
- Always use the absolute `@/` alias (maps to `front_end/src/`), never long relative chains
  (`../../../`).
- Import order: framework → third-party → `@/` internal → relative → types.

### Naming
| Kind | Convention | Example |
|------|-----------|---------|
| Files & folders | `kebab-case` | `inbox-client.tsx`, `empty-state.tsx` |
| Components | `PascalCase` | `ExceptionInboxClient` |
| Variables & functions | `camelCase` | `loadExceptions`, `severityFilter` |
| Types & interfaces | `PascalCase` | `InventoryFilters`, `ActionResult<T>` |
| DB columns | `snake_case` in SQL, `camelCase` in Drizzle | `workspace_id` → `workspaceId` |

### Components
- **Server Components by default.** Add `"use client"` only for interactivity
  (state, effects, event handlers, browser APIs).
- One component per file; export named components, not defaults, for pages/clients.
- Never hardcode hex colors — use the CSS variables documented below.

### Database
- Every operational table **must** carry a `workspace_id` foreign key.
- Every query **must** be tenant-scoped — never fetch by `id` alone; always
  `and(eq(table.id, id), eq(table.workspaceId, workspaceId))`.
- Schema lives at `front_end/src/server/db/schema.ts` (single source of truth).
- Never assume DB connectivity — verify in the Server Action and return
  `{ success: false, error }` instead of throwing to the client.

### Tailwind v4 utilities
- The typography scale is defined with `@utility` in `src/app/globals.css`, so it
  works in markup **and** inside `@apply` / variants (`md:text-h2`).
- Do not redeclare them as plain `.class { }` rules — Tailwind v4 will not resolve
  them inside `@apply` and the build will fail.

---

## Design System: "Calm Triage" Aesthetic

**References:** Linear (density, keyboard-first), Stripe (typography, monospace data), Raycast (refined controls), Vercel (simplicity).

### Core Principles
| Principle | Implementation |
|-----------|----------------|
| **High contrast, no gradients** | CSS variables only; no `bg-gradient`, no `backdrop-blur` |
| **Monospace for data** | `font-mono tabular-nums` on SKUs, Order #, IDs, prices, timestamps |
| **Severity-first signaling** | Left-border on table rows; badges use `--{severity}-bg/text` pattern |
| **Slide-over resolution** | Right drawer (`w-80` desktop, `full` mobile) for detail + actions |
| **Keyboard-first** | Tab order logical; `focus-visible` rings; Escape closes drawers; Arrow keys for tabs/dropdowns |
| **Skeleton over spinners** | Table row, card, drawer skeletons with `animate-pulse` |
| **Density over whitespace** | Compact tables, 24px content padding, no hero sections |

### Color Tokens (Tailwind v4 — `globals.css`)
```css
:root {
  /* Surfaces */
  --surface: #FFFFFF;
  --surface-2: #F8FAFC;
  --surface-3: #F1F5F9;

  /* Borders */
  --border: #E2E8F0;
  --border-strong: #CBD5E1;

  /* Text */
  --text-primary: #0F172A;
  --text-secondary: #475569;
  --text-muted: #94A3B8;
  --text-inverse: #FFFFFF;

  /* Accent (one primary action per view) */
  --accent: #2563EB;
  --accent-hover: #1D4ED8;
  --accent-active: #1E40AF;
  --accent-bg: #EFF6FF;
  --accent-text: #FFFFFF;

  /* Severity — bg/text pairs for badges & row borders */
  --critical: #EF4444;   --critical-bg: #FEF2F2;   --critical-text: #991B1B;
  --warning: #F59E0B;    --warning-bg: #FFFBEB;    --warning-text: #92400E;
  --info: #3B82F6;       --info-bg: #EFF6FF;       --info-text: #1E40AF;
  --success: #10B981;    --success-bg: #ECFDF5;    --success-text: #065F46;

  /* Focus */
  --focus-ring: #2563EB;
  --focus-ring-offset: #FFFFFF;
}

/* Dark mode via prefers-color-scheme in globals.css */
```

**Usage:** Never hardcode hex. Use `bg-[var(--surface)]`, `text-[var(--text-primary)]`, `border-[var(--border)]`. Severity badges: `bg-[var(--critical-bg)] text-[var(--critical-text)] border border-[var(--critical)]/20`.

### Typography
```css
/* Font stack (next/font/google in layout.tsx) */
--font-sans: 'Geist', system-ui, sans-serif;
--font-mono: 'JetBrains Mono', 'SF Mono', monospace;

/* Scale — declared with @utility in globals.css */
@utility text-display    { font-size: 1.875rem; font-weight: 700; line-height: 1.2; letter-spacing: -0.02em; }
@utility text-h1         { font-size: 1.5rem; font-weight: 700; line-height: 1.25; letter-spacing: -0.01em; }
@utility text-h2         { font-size: 1.25rem; font-weight: 600; line-height: 1.3; letter-spacing: -0.01em; }
@utility text-h3         { font-size: 1rem; font-weight: 600; line-height: 1.4; }
@utility text-body-lg    { font-size: 1rem; font-weight: 400; line-height: 1.6; }
@utility text-body       { font-size: 0.875rem; font-weight: 400; line-height: 1.5; }
@utility text-body-sm    { font-size: 0.8125rem; font-weight: 400; line-height: 1.5; }
@utility text-caption    { font-size: 0.6875rem; font-weight: 500; line-height: 1.4; letter-spacing: 0.02em; text-transform: uppercase; }
@utility text-mono-xs    { font-size: 0.6875rem; font-family: var(--font-mono); line-height: 1.5; }
@utility text-mono-sm    { font-size: 0.8125rem; font-family: var(--font-mono); line-height: 1.5; }
@utility text-mono-base  { font-size: 0.875rem; font-family: var(--font-mono); line-height: 1.5; }
```

**Rules:** Monospace for Order #, SKU, ID, timestamps, amounts. Weight 600 for table headers, buttons, badges. Uppercase + tracking for status labels.

### Layout Dimensions
| Element | Value |
|---------|-------|
| Sidebar (expanded) | 240px (`w-64`) |
| Sidebar (collapsed) | 64px (`w-16`) |
| Header height | 48px |
| Slide-over drawer | 420px (`w-80`) desktop, 100vw mobile |
| Max content width | 1440px (`max-w-7xl`) |
| Content padding (desktop) | 24px (`p-6`) |
| Content padding (tablet) | 16px (`md:p-4`) |
| Content padding (mobile) | 12px (`p-3`) |

### Responsive Breakpoints
- `sm` ≥640px, `md` ≥768px, `lg` ≥1024px, `xl` ≥1280px, `2xl` ≥1536px
- **Sidebar:** Desktop fixed (`lg:`), Tablet overlay drawer, Mobile full-height drawer
- **Tables:** Horizontal scroll on mobile; density reduces at `md`

---

## Component Library (under `front_end/src/components/ui/`)

| Component | Variants | Key Spec |
|-----------|----------|----------|
| **Button** | primary, secondary, ghost, danger · sm/md/lg | `focus-visible:ring-2 ring-[var(--focus-ring)]` |
| **Badge** | critical, warning, info, success · sm/md | Pill `rounded-full`; bg/text from severity tokens |
| **Input/Textarea/Select** | — | `border-[var(--border)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]` |
| **Table** | — | Container `overflow-x-auto border border-[var(--border)] rounded-md`; Header `bg-[var(--surface-2)]`; Row hover `bg-[var(--surface-3)]`; Monospace cols `font-mono tabular-nums text-right`; Severity left border `border-l-4` |
| **Drawer (Slide-over)** | — | Overlay `fixed inset-0 bg-black/50 z-40`; Panel `fixed right-0 top-0 h-full w-80 bg-[var(--surface)] shadow-lg z-50`; Sticky header; `animate-slide-in-right` |
| **Sidebar** | expanded/collapsed | Nav item `px-3 py-2.5 rounded-md`; Active `bg-[var(--accent-bg)] text-[var(--accent)] border-l-2 border-[var(--accent)]` |
| **Toast** | success, error, warning, info | `border-l-4` in severity color; `animate-slide-in-right`; top-right stack |
| **EmptyState** | illustration: inbox, order, box, search, book | Centered flex; illustration `w-24 h-24 text-[var(--text-muted)]`; CTA button |
| **Skeleton** | — | `animate-pulse bg-[var(--surface-3)]`; table row, card, drawer patterns |

---

## Page Specifications (Sitemap)

### 1. `/` → Redirects to `/inbox`
- **Layout:** Root layout (no sidebar)
- **Action:** Server-side redirect to `/inbox`

### 2. `/login`, `/register` (Auth Pages)
- **Layout:** Centered card (max-w-[400px]), no sidebar/header
- **Components:** Logo, form (email/password or magic link), OAuth buttons (GitHub, Google), divider, link to other auth page
- **Validation:** Inline errors, `aria-describedby`, proper `autocomplete`
- **States:** Loading (button spinner), error toast, success redirect
- **Responsive:** Full-width on mobile (`max-w-full mx-4`)

### 3. `/inbox` — Exception Triage (Default Landing)
- **Layout:** Dashboard shell (sidebar + header + content `max-w-7xl mx-auto p-6`)
- **Components:**
  - Severity filter tabs: All / Critical / Warning / Needs Info
  - Exception table (dense): ID (mono), Type, Order # (mono), SKU (mono), Severity (badge), Status, Age, Assignee, Actions
  - Slide-over drawer on row click: Detail panels (exception info, order context, timeline), resolution actions (Resolve, Snooze, Escalate, Assign), comment thread
  - Bulk action bar (appears on selection): Resolve, Snooze, Assign, Export
- **User Actions:** Click row → open drawer; Ctrl/Cmd+Click multi-select; `k`/`j` navigate rows; `Enter` open; `Esc` close drawer; `/` focus search
- **Responsive:** Table scrolls horizontally <1024px; drawer full-screen on mobile; filter tabs scroll on mobile
- **States:** 
  - Loading: 5 row skeletons
  - Empty: "All caught up!" + "Load Sample Data" CTA
  - Error: Toast + retry button in table header

### 4. `/orders` — All Orders
- **Layout:** Dashboard shell
- **Components:**
  - Search bar (debounced, searches Order #, customer email, SKU)
  - Filter bar: Status (multi-select), Date range (presets + custom), Severity, Fulfillment status
  - Orders table: Order # (mono), Customer, Email, Total (mono, tabular-nums), Status badge, Fulfillment badge, Date, Actions (View)
  - Pagination (server-side): 25/50/100 per page
  - Slide-over drawer on "View": Full order detail (see `/orders/[id]`)
- **User Actions:** Search (⌘K), filter, sort columns, paginate, click View → drawer
- **Responsive:** Filter bar collapses to dropdown on <1024px; table scrolls
- **States:** Loading skeletons; Empty: "No orders yet" + "Import CSV" CTA; Error toast

### 5. `/orders/[id]` — Order Detail (Slide-over)
- **Layout:** Slide-over drawer (triggered from Orders or Inbox)
- **Sections:**
  - Header: Order # (mono), Status badge, Total (mono), Date, Actions (Print, Export)
  - Customer: Name, Email, Phone, Address (formatted)
  - Line Items table: SKU (mono), Product, Qty (mono), Unit Price (mono), Line Total (mono)
  - Timeline: Ordered → Paid → Fulfilled → Delivered (with timestamps)
  - Exceptions: Linked exceptions with severity, status, resolution
  - Resolution History: Who, when, action, note
- **User Actions:** Resolve exception, add note, print, export PDF
- **Responsive:** Full-screen drawer on mobile; sections stack
- **States:** Loading drawer skeleton; Error toast + close

### 6. `/inventory` — Inventory Ledger
- **Layout:** Dashboard shell
- **Components:**
  - Search bar (SKU, product name)
  - Filter bar: Status (Healthy/Low Stock/Negative/Out of Stock), Location, Supplier
  - Inventory table: SKU (mono), Product, Stock (mono, tabular-nums), Safety Stock (mono), Status badge, Location, Supplier, Actions (Adjust, History)
  - Status badges: Healthy (success), Low Stock (warning), Negative Stock (critical), Out of Stock (muted)
  - Slide-over on "Adjust": Quantity delta, reason, reference
- **User Actions:** Search, filter, adjust stock (opens drawer), view history (drawer)
- **Responsive:** Table scrolls; adjust drawer full-screen mobile
- **States:** Loading skeletons; Empty: "No inventory" + "Import CSV" CTA

### 7. `/import` — CSV Import Wizard
- **Layout:** Dashboard shell, stepped wizard (progress indicator)
- **Steps:**
  1. **Drop Zone** — Drag/drop or click; accepts `.csv`; shows file name, size, row count preview
  2. **Column Mapper** — Table: CSV Header | Sample Data | Target Field (select) | Required badge; auto-map by header name; validation warnings
  3. **Validation Summary** — Counts: Valid rows, Warnings, Errors; expandable error rows with row #, field, message
  4. **Import Progress** — Progress bar, rows processed, errors, success count; cancel option
- **User Actions:** Back/Next, re-map, download error report, retry failed rows
- **Responsive:** Stepper vertical on mobile; column mapper table scrolls
- **States:** Loading parse; Empty drop zone illustration; Error toasts per step

### 8. `/rules` — Rules Engine
- **Layout:** Dashboard shell
- **Components:**
  - Rules table: Name, Condition Type, Threshold, Severity badge, Enabled toggle, Last Triggered, Actions (Edit, Duplicate, Delete)
  - "Create Rule" button → Slide-over drawer (form)
  - Rule form: Name, Description, Condition Type (select: threshold, pattern, missing-field, cross-ref), Threshold/Config (dynamic fields), Severity (radio), Enabled toggle, Test button (dry-run)
- **User Actions:** Create, edit, toggle, duplicate, delete, test
- **Responsive:** Table scrolls; form drawer full-screen mobile
- **States:** Loading skeletons; Empty: "No rules yet" + "Create Rule" CTA; Test result toast

### 9. `/analytics` — Ops Metrics
- **Layout:** Dashboard shell
- **Components:**
  - Summary cards (grid 4-col desktop, 2-col tablet, 1-col mobile):
    - Exception Rate (%), trend sparkline
    - Avg Resolution Time (hrs), trend
    - Value at Risk ($, mono), trend
    - Open Exceptions (count), trend
  - Timeline chart (area): Exceptions over time (30d/90d/1y), toggle by severity
  - Root Cause Breakdown table: Cause, Count (mono), % of Total, Avg Resolution Time
  - Top Offenders table: SKU/Order # (mono), Exception Count, Value at Risk (mono)
- **User Actions:** Date range picker, export CSV, drill-down to Inbox filtered
- **Responsive:** Cards stack; charts full-width; tables scroll
- **States:** Loading card skeletons; Empty: "No data yet" (new workspace)

### 10. `/playbook` — Operations Guide
- **Layout:** Two-pane: Left TOC sidebar (collapsible sections), Right content area
- **Components:**
  - TOC: Search input, sections (Exception Types, Resolution Workflows, Best Practices, SLA Reference, FAQ), each collapsible
  - Content: Markdown rendering with syntax highlighting, anchor links, table of contents in article
  - Keyboard: `/` focus search, `←`/`→` navigate articles
- **User Actions:** Search, navigate, copy link to section, print
- **Responsive:** TOC becomes drawer on <1024px; content full-width
- **States:** Loading article skeleton; Search empty: "No articles found" + "Clear search"

### 11. `/settings` — Workspace Configuration
- **Layout:** Dashboard shell, sectioned tabs (vertical on desktop, horizontal scroll mobile)
- **Sections:**
  - **General:** Workspace name, Currency (ISO), Timezone, Date format, Language
  - **Members:** Table (Name, Email, Role, Status, Actions: Edit role, Remove), Invite modal (email, role)
  - **Billing:** Current tier, Usage meters, Upgrade/downgrade, Payment method, Invoices table
  - **Notifications:** Email preferences (Exception alerts, Daily digest, Weekly report, Marketing)
  - **Danger Zone:** Delete workspace (type workspace name to confirm)
- **User Actions:** Save per-section, invite, change role, update billing, confirm delete
- **Responsive:** Tabs scroll horizontal on mobile; forms stack
- **States:** Loading skeletons; Save success/error toasts

---

## Interaction & Motion

### Transitions (globals.css)
```css
:root {
  --transition-fast: 150ms ease;
  --transition-normal: 200ms ease;
}

/* Default interactive transition */
* { transition: color var(--transition-fast), background-color var(--transition-fast), border-color var(--transition-fast), opacity var(--transition-fast); }

/* Animations */
@keyframes slide-in-right { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }

.animate-slide-in-right { animation: slide-in-right var(--transition-normal) ease-out; }
.animate-fade-in { animation: fade-in var(--transition-fast) ease-out; }
```

### Reduced Motion
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### Do Animate ✅
- Button hover/active, focus ring
- Drawer/slide-over open/close
- Toast appear/dismiss
- Dropdown open/close
- Table row hover

### Do NOT Animate ❌
- Page transitions (Next.js handles)
- Scroll animations
- Decorative hover effects
- Loading spinners (use skeleton)
- Hero/entrance animations

---

## Accessibility (WCAG 2.2 AA)

### Semantic HTML
- `<nav>` for sidebar, `<main>` for content, `<aside>` for drawer
- `<header>` for page headers, `<section aria-labelledby="...">` for content blocks
- `<table>` with `<thead>`, `<tbody>`, `<th scope="col">`

### Keyboard
- Logical tab order (left→right, top→bottom)
- All interactive: `focus-visible:ring-2 ring-[var(--focus-ring)] ring-offset-2 ring-offset-[var(--focus-ring-offset)]`
- `Escape` closes drawers, modals, dropdowns
- Arrow keys: tabs, dropdown options, table rows (roving tabindex)

### ARIA
- `aria-label` on icon-only buttons
- `aria-expanded` + `aria-controls` on dropdowns
- `role="dialog" aria-modal="true"` on modals/drawers
- `role="alert"` or `aria-live="polite"` on toasts
- `aria-sort` on sortable headers

### Contrast
- Text ≥4.5:1; Large text ≥3:1; UI components ≥3:1
- Severity badges tested in both light/dark

### Screen Reader
- Skip link: `<a href="#main" class="sr-only focus:not-sr-only">Skip to main content</a>`
- Table `<caption>` describing data
- `aria-live` regions for status changes
- Explicit `htmlFor`/`id` on all form labels

---

## Common Patterns (Code)

### Server Actions (`front_end/src/server/actions/`)
```ts
// Return type
type ActionResult<T> = { success: true; data: T } | { success: false; error: string };

// Example
export async function resolveException(id: string, note: string): Promise<ActionResult<Exception>> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, error: "Unauthorized" };
  // ... tenant check via workspace_id
  const result = await db.update(exceptions).set({ status: "resolved", resolutionNote: note }).where(eq(exceptions.id, id));
  return { success: true, data: result[0] };
}
```

### Toasts (client)
```ts
import { toast } from "sonner";

toast.success("Exception resolved", { title: "Success" });
toast.error("Failed to resolve", { title: "Error", description: error });
```

### Loading Skeleton
```tsx
// Table row
<tr className="animate-pulse">
  <td><Skeleton className="h-4 w-24" /></td>
  <td><Skeleton className="h-4 w-32" /></td>
  <td className="text-right"><Skeleton className="h-4 w-16" /></td>
</tr>

// Drawer
<div className="animate-pulse space-y-4 p-4">
  <Skeleton className="h-6 w-1/2" />
  <div className="grid grid-cols-2 gap-4">
    <Skeleton className="h-16" />
    <Skeleton className="h-16" />
  </div>
</div>
```

### Empty State
```tsx
<EmptyState
  illustration="inbox" // "order" | "box" | "search" | "book"
  title="All caught up!"
  description="No exceptions currently need attention."
  action={<Button onClick={loadSample}>Load Sample Data</Button>}
/>
```

---

## Do Not ❌

| Pattern | Reason |
|---------|--------|
| Hardcode hex colors | Breaks theming, dark mode |
| `bg-gradient`, `backdrop-blur` | Generic SaaS look, distracts |
| Floating decorative shapes | Visual noise, no purpose |
| `rounded-2xl`/`rounded-3xl` | Softens "triage" feel |
| Fake metric dashboard cards | Misleading, no actionable value |
| Icon + label on every table cell | Clutters dense data |
| Unnecessary animations | Distracts from operational focus |
| Hero sections on dashboard | Wastes vertical space |
| Random font combinations | Inconsistent, unprofessional |
| Inconsistent spacing (`p-3`, `p-5`, `p-7`) | Breaks rhythm |
| Assume DB connectivity | Verify in server actions |
| Overwrite Better Auth config | Review `auth/index.ts` first |
| Add deps without README doc | Untracked dependencies |
| Reference unimplemented features | Breaks builds, confuses team |

---

## Development Workflow

1. **Branch:** `feat/<short-description>` from `main`
2. **Code:** Follow conventions above; Server Components default; `use client` only for interactivity
3. **Types:** Strict TypeScript; Drizzle inferred types; Zod schemas for validation
4. **Test:** `npm run lint` + `npm run typecheck` (if configured) before push
5. **PR:** Reference issue; screenshots for UI changes; describe testing done
6. **Merge:** Squash; delete branch

---

## Quick Reference: File Locations

| Need | Location |
|------|----------|
| Add UI component | `front_end/src/components/ui/` |
| Add layout component | `front_end/src/components/layout/` |
| Add shared component | `front_end/src/components/shared/` |
| Add page | `front_end/src/app/(dashboard)/<route>/page.tsx` |
| Add Server Action | `front_end/src/server/actions/<domain>.ts` |
| Modify DB schema | `front_end/src/server/db/schema.ts` |
| Add API route | `front_end/src/app/api/<route>/route.ts` |
| Add business logic | `front_end/src/server/actions/<domain>.ts` |
| Auth config | `front_end/src/server/auth/index.ts` |
| Run DB migration | `cd front_end && npm run db:migrate` |
| Global styles | `front_end/src/app/globals.css` |
| Auth guard | `front_end/src/proxy.ts` |
| Design system doc | `docs/UI_UX.md` |