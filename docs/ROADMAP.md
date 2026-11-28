# Implementation Roadmap — CommerceOps

## Milestone Overview

| Milestone | Focus | Duration | Dependencies |
| :--- | :--- | :--- | :--- |
| **M1** | Environment + Auth + Workspace | 1 week | — |
| **M2** | Database Schema + Migrations | 1 week | M1 |
| **M3** | Exception Inbox + Sample Data | 1.5 weeks | M2 |
| **M4** | CSV Import + PapaParse + Mapping | 1.5 weeks | M2 |
| **M5** | Rules Engine + Configurable Rules | 1 week | M2, M3 |
| **M6** | All Orders Master View | 1 week | M2 |
| **M7** | Inventory & Sync Ledger | 1 week | M2 |
| **M8** | Analytics Dashboard | 1 week | M2, M3 |
| **M9** | Playbook / Operations Guide | 0.5 weeks | — |
| **M10** | Billing + Stripe Integration | 1 week | M1 |
| **M11** | Live Connectors (Shopify/WooCommerce) | 2 weeks | M10 |
| **M12** | Production Launch + Monitoring | 1 week | All |

---

## Milestone Details

### M1: Environment + Auth + Workspace (Week 1)
**Objective**: Working authentication with workspace creation and switching.

**Tasks:**
- [ ] Set up Neon database project
- [ ] Configure Better Auth with email/password + magic link
- [ ] Implement workspace creation on signup
- [ ] Build workspace switcher in header
- [ ] Add Better Auth middleware for workspace scoping
- [ ] Create auth pages (login, register) with design system
- [ ] Set up `.env.example` and Vercel environment variables
- [ ] Verify: User can sign up, create workspace, switch workspaces

**Deliverables:**
- `src/server/auth/index.ts` — Better Auth config with workspace plugin
- `src/app/(auth)/login/page.tsx` + `register/page.tsx`
- `src/components/layout/workspace-switcher.tsx`
- Middleware for workspace verification

---

### M2: Database Schema + Migrations (Week 2)
**Objective**: Complete Drizzle schema with all tables, indexes, and migrations.

**Tasks:**
- [ ] Define full Drizzle schema in `src/server/db/schema.ts`
- [ ] Generate initial migration (`001_initial.sql`)
- [ ] Apply migration to Neon
- [ ] Create Drizzle client with connection pooling
- [ ] Add `withWorkspace` query helper for tenant isolation
- [ ] Create seed script for sample data
- [ ] Verify: All tables created, queries work, tenant isolation enforced

**Deliverables:**
- `src/server/db/client.ts` — Neon + Drizzle client
- `src/server/db/schema.ts` — Full schema (10 tables)
- `src/server/db/migrations/001_initial.sql`
- `src/server/db/with-workspace.ts` — Query helper

---

### M3: Exception Inbox + Sample Data (Weeks 3-4)
**Objective**: Default triage view with severity grouping, slide-over drawer, and 1-click resolution.

**Tasks:**
- [ ] Build `ExceptionTable` component with severity left-border
- [ ] Build `SeverityBadge` component (critical/warning/info/success)
- [ ] Build `SlideOverDrawer` for order/exception detail
- [ ] Build `TriageActions` — resolve, ignore, customer confirmation draft
- [ ] Implement exception detection rules engine (`src/lib/exceptions.ts`)
- [ ] Generate 50-order sample dataset with planted exceptions
- [ ] Create `loadSampleData` Server Action
- [ ] Add empty state with "Load Sample Dataset" CTA
- [ ] Build severity filter tabs (All/Critical/Warning/Needs Info)
- [ ] Add bulk action bar (multi-select → resolve/ignore)
- [ ] Verify: Inbox loads, sample data generates, drawer opens, resolution works

**Deliverables:**
- `src/app/(dashboard)/inbox/page.tsx`
- `src/components/triage/exception-table.tsx`
- `src/components/triage/severity-badge.tsx`
- `src/components/triage/slide-over-drawer.tsx`
- `src/components/triage/triage-actions.tsx`
- `src/lib/exceptions.ts` — Detection engine
- `src/lib/sample-data.ts` — 50 orders with exceptions
- `src/server/actions/triage.ts` — Server Actions

---

### M4: CSV Import + PapaParse + Mapping (Weeks 5-6)
**Objective**: Upload, validate, map columns, and import CSV order/inventory data.

**Tasks:**
- [ ] Build `CSVUpload` drop zone component
- [ ] Implement PapaParse wrapper with worker support (`src/lib/csv-parser.ts`)
- [ ] Build `ColumnMapper` — AI-assisted column mapping preview table
- [ ] Build `ImportPreview` — validation summary (valid rows, exceptions, errors)
- [ ] Create import Server Action with background processing
- [ ] Add import audit log table + Server Action
- [ ] Implement heuristic column mapping (Shopify/WooCommerce common headers)
- [ ] Add optional LLM mapping for custom CSVs (structured output)
- [ ] Verify: CSV upload → mapping → preview → import → audit log entry

**Deliverables:**
- `src/app/(dashboard)/import/page.tsx`
- `src/components/import/csv-upload.tsx`
- `src/components/import/column-mapper.tsx`
- `src/components/import/import-preview.tsx`
- `src/lib/csv-parser.ts` — PapaParse + validation
- `src/server/actions/import.ts` — Import Server Actions

---

### M5: Rules Engine + Configurable Rules (Week 7)
**Objective**: IF-THEN configurable exception rules with presets.

**Tasks:**
- [ ] Build rule list view with enable/disable toggles
- [ ] Build rule editor form (modal/drawer): name, condition, threshold, severity
- [ ] Implement preset rules (address validation, SLA breach, low stock, duplicates)
- [ ] Add rule evaluation in exception detection engine
- [ ] Store rules in `exception_rules` table per workspace
- [ ] Verify: Custom rule creates exception on matching orders

**Deliverables:**
- `src/app/(dashboard)/rules/page.tsx`
- `src/components/rules/rule-editor.tsx`
- `src/components/rules/rule-list.tsx`
- `src/server/actions/rules.ts` — CRUD for rules
- Updated `src/lib/exceptions.ts` with rule evaluation

---

### M6: All Orders Master View (Week 8)
**Objective**: Complete order browsing with search, filters, and detail drawer.

**Tasks:**
- [ ] Build orders table with pagination (50/page, max 200)
- [ ] Add search bar (order#, customer, email, address)
- [ ] Add filter bar (status, date range, severity)
- [ ] Build order detail drawer (header, customer, line items, timeline, exceptions)
- [ ] Add inline status updates (fulfillment, payment)
- [ ] Verify: Search/filter works on 10k+ orders, drawer shows all details

**Deliverables:**
- `src/app/(dashboard)/orders/page.tsx`
- `src/app/(dashboard)/orders/[id]/page.tsx` (drawer content)
- `src/components/orders/order-table.tsx`
- `src/components/orders/order-detail-drawer.tsx`
- `src/components/shared/search-bar.tsx`
- `src/components/shared/filter-bar.tsx`

---

### M7: Inventory & Sync Ledger (Week 9)
**Objective**: Stock levels, discrepancies, low-stock alerts.

**Tasks:**
- [ ] Build inventory table with SKU, product, stock, safety stock, status, location
- [ ] Add status badges (healthy/low/negative/out)
- [ ] Add low-stock filter and sort
- [ ] Build inventory detail drawer (stock history, linked orders, exceptions)
- [ ] Add manual stock adjustment action
- [ ] Verify: Negative/low stock detected, exceptions created

**Deliverables:**
- `src/app/(dashboard)/inventory/page.tsx`
- `src/components/inventory/inventory-table.tsx`
- `src/components/inventory/inventory-detail-drawer.tsx`

---

### M8: Analytics Dashboard (Week 10)
**Objective**: Ops metrics — exception rate, resolution time, root causes, value at risk.

**Tasks:**
- [ ] Build summary cards (exception rate, avg resolution time, value at risk, open count)
- [ ] Build exception timeline chart (daily/weekly)
- [ ] Build root cause breakdown table
- [ ] Build value-at-risk calculation (unresolved critical orders total)
- [ ] Add date range picker
- [ ] Verify: Metrics calculate correctly from exceptions table

**Deliverables:**
- `src/app/(dashboard)/analytics/page.tsx`
- `src/components/analytics/summary-cards.tsx`
- `src/components/analytics/timeline-chart.tsx`
- `src/components/analytics/root-cause-table.tsx`

---

### M9: Playbook / Operations Guide (Week 10.5)
**Objective**: Built-in searchable operations guide integrated into help flows.

**Tasks:**
- [ ] Build TOC sidebar with collapsible sections
- [ ] Write content: exception types, resolution workflows, SLA reference, FAQ
- [ ] Add search functionality
- [ ] Add contextual help links from inbox/drawers
- [ ] Verify: Content renders, search works, links navigate

**Deliverables:**
- `src/app/(dashboard)/playbook/page.tsx`
- `src/components/playbook/playbook-sidebar.tsx`
- `src/components/playbook/playbook-content.tsx`
- Content files in `src/content/playbook/`

---

### M10: Billing + Stripe Integration (Week 11)
**Objective**: Tiered billing with Stripe Checkout and usage tracking.

**Tasks:**
- [ ] Set up Stripe products/prices for 4 tiers
- [ ] Build billing page with current tier, usage, upgrade/downgrade
- [ ] Implement Stripe Checkout Server Actions
- [ ] Add webhook handler for subscription events
- [ ] Enforce tier limits (orders/month, workspaces)
- [ ] Verify: Upgrade flow works, limits enforced

**Deliverables:**
- `src/app/(dashboard)/settings/page.tsx` (billing section)
- `src/server/actions/billing.ts`
- `src/app/api/webhooks/stripe/route.ts`

---

### M11: Live Connectors — Shopify & WooCommerce (Weeks 12-13)
**Objective**: Real-time sync from connected stores.

**Tasks:**
- [ ] Shopify OAuth app setup + webhook endpoints
- [ ] WooCommerce REST API integration
- [ ] Sync engine: orders → orders table, inventory → inventory table
- [ ] Exception detection runs on sync
- [ ] Conflict resolution (local edits vs. remote updates)
- [ ] Verify: Live data appears in inbox, exceptions detected

**Deliverables:**
- `src/server/connectors/shopify.ts`
- `src/server/connectors/woocommerce.ts`
- `src/server/actions/sync.ts`
- Webhook endpoints in `src/app/api/webhooks/`

---

### M12: Production Launch + Monitoring (Week 14)
**Objective**: Production-ready deployment with monitoring and rollback.

**Tasks:**
- [ ] Configure Vercel production deployment
- [ ] Set up Neon production branch + connection pooling
- [ ] Configure Sentry for error tracking
- [ ] Add health check endpoint
- [ ] Create runbook for common issues
- [ ] Load test with 10k orders
- [ ] Verify: Zero-downtime deploys, alerts work, rollback < 5 min

**Deliverables:**
- `vercel.json` production config
- `docs/DEPLOYMENT.md` updated with prod steps
- `docs/RUNBOOK.md` incident procedures
- Sentry dashboard configured

---

## Dependency Graph

```
M1 (Auth) 
   ├─→ M2 (DB Schema)
   │       ├─→ M3 (Inbox + Sample Data)
   │       ├─→ M4 (CSV Import)
   │       ├─→ M5 (Rules Engine)
   │       ├─→ M6 (Orders View)
   │       ├─→ M7 (Inventory)
   │       └─→ M8 (Analytics)
   ├─→ M9 (Playbook) ──┐
   ├─→ M10 (Billing) ──┤
   └─→ M11 (Connectors) ┘
                           └─→ M12 (Launch)
```

---

## Risk Mitigation

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| Better Auth integration complexity | High | Use official Next.js example as reference; test early |
| Neon serverless cold starts | Medium | Use connection pooling; keep queries fast |
| CSV format variance (Shopify vs WooCommerce) | High | Heuristic mapping + AI fallback + user preview |
| Tenant isolation bugs | Critical | Automated test: cross-workspace query should fail |
| AI non-determinism in mapping | Medium | Deterministic fallback; user must confirm |
| Stripe webhook reliability | Medium | Idempotent handlers; retry logic; manual reconciliation |
| Large CSV import timeouts | Medium | Chunk processing; background job; progress UI |

---

## Definition of Done (Per Milestone)

- [ ] All tasks checked off
- [ ] Unit tests pass (>80% coverage for new code)
- [ ] Integration tests pass
- [ ] E2E tests pass for critical flows
- [ ] TypeScript strict mode passes
- [ ] ESLint passes
- [ ] Build succeeds (`npm run build`)
- [ ] Accessibility audit passes (axe-core)
- [ ] Responsive design verified (mobile/tablet/desktop)
- [ ] Documentation updated (`docs/`)
- [ ] Code reviewed (self-review minimum)

---

## Current Status

| Milestone | Status | Notes |
| :--- | :--- | :--- |
| M1 | ⏳ Planned | Next to start |
| M2 | ⏳ Planned | |
| M3 | ⏳ Planned | |
| M4 | ⏳ Planned | |
| M5 | ⏳ Planned | |
| M6 | ⏳ Planned | |
| M7 | ⏳ Planned | |
| M8 | ⏳ Planned | |
| M9 | ⏳ Planned | |
| M10 | ⏳ Planned | |
| M11 | ⏳ Planned | Post-MVP |
| M12 | ⏳ Planned | Post-MVP |

---

*Last updated: $(date)*