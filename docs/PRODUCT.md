# Product Requirements — CommerceOps

## Product Vision
An E-commerce Operations Exception Center that surfaces only orders, inventory items, and customer records that need attention or intervention—rather than overwhelming operators with routine, healthy orders.

## Target Audience
- Small Shopify store owners / operations managers
- WooCommerce independent online retailers
- E-commerce agencies managing multiple client stores
- Customer support / fulfillment leads

## Core Value Proposition
Instead of building another full ERP or inventory suite, CommerceOps acts as a focused **Exception Triage Center** that surfaces flagged operational items grouped by severity, with 1-click resolution actions, guided workflows, and a built-in operations playbook.

## User Stories

### 1. Morning Triage
> As a store operator, I want to open CommerceOps and see only the orders that need my attention today, grouped by severity, so I can quickly prioritize and resolve issues without digging through hundreds of shipped orders.

### 2. Safe CSV Onboarding
> As a new user, I want to click a "Load Sample Dataset" button and immediately explore 50 pre-populated orders with realistic exceptions, so I can test the triage workflow without preparing a CSV first.

### 3. Agency Multi-Store Switching
> As an agency operator, I want to switch between client workspaces seamlessly, so I can monitor exceptions across all my managed stores from a single dashboard.

### 4. Import & Validate Data
> As a store operator, I want to upload a CSV export from Shopify/WooCommerce, preview the mapped columns, validate data integrity, and import only the rows that pass validation, so I can onboard historical data safely.

### 5. Exception Detection
> As an operator, I want the system to automatically detect and flag: orders with invalid/incomplete addresses, orders unfulfilled past expected SLA windows, negative/low stock discrepancies, duplicate orders, unresolved returns, and orders requiring customer confirmation.

### 6. Configure Resolution Rules
> As a store manager, I want to configure IF-THEN exception rules (e.g., IF order total > $500 AND shipping address is international THEN flag as Needs Info), so I can customize the detection logic for my business.

### 7. Guided Resolution Workflow
> As an operator, I want to click into an exception and follow a guided step-by-step resolution process with inline edits and confirmation dialogs, so I can resolve issues quickly and accurately.

### 8. Ops Metrics & Analytics
> As a manager, I want to see exception rate, average resolution time, root cause breakdown, and value at risk, so I can measure operational efficiency and identify systemic issues.

### 9. Built-in Playbook
> As a new user, I want to access an integrated operations guide that explains each exception type, common root causes, and recommended resolution steps, so I can learn the workflow without leaving the app.

### 10. Email Notifications & Drafts
> As an operator, I want to receive alerts when new Critical exceptions appear, and generate draft customer confirmation/resolution emails with 1 click, so I can communicate faster with customers.

## Feature Tiers

### Free Tier ($0, limited)
- Up to 100 orders/month
- 1 store workspace
- Core exception triage (Critical only)
- Manual CSV import
- Limited analytics

### Starter ($12/mo)
- Up to 1,000 orders/month
- 1 workspace
- Custom exception rules
- Email alerts
- Full analytics

### Growth ($29/mo)
- Up to 5,000 orders/month
- Up to 3 workspaces
- AI column mapping & drafts
- Priority exception highlighting

### Pro ($59/mo)
- Unlimited orders
- Multi-client agency suite
- Advanced analytics
- Priority support

## User Flows

### Flow 1: New User Onboarding
1. User lands on `/` (landing page) 
2. Clicks "Get Started" → redirects to Better Auth login
3. After login, first-time setup wizard appears
4. Option to "Load Sample Dataset" → 50 orders with planted exceptions appear instantly
5. User explores Inbox, resolves a few exceptions, then imports their own CSV or connects a store

### Flow 2: Daily Triage Workflow
1. User opens CommerceOps → lands on Exception Inbox
2. Severity filters (Critical / Warning / Needs Info) toggle visibility
3. Click into any exception → slide-over drawer opens with detail + resolution actions
4. Use 1-click resolve, inline address edit, or customer confirmation draft
5. Resolved exceptions move to "Resolved" state, metrics update

### Flow 3: CSV Import & Ingestion
1. User navigates to `/import`
2. Upload CSV file → PapaParse parses rows
3. System attempts AI-assisted column mapping preview
4. User reviews/edits column mappings in table
5. Validation preview shows: total rows, valid rows, exception count
6. User clicks "Start Import" → background processing begins
7. Import audit log entry created, results shown

### Flow 4: Rules Engine Configuration
1. User navigates to `/rules`
2. List of preset rules shown (incomplete addresses, SLA breaches, low stock, etc.)
3. User can enable/disable, modify thresholds, or create custom rules
4. Rule condition: `IF {field} {operator} {value}`
5. Rule action: `THEN set severity {Critical|Warning|Needs Info} & tag type`

## Design Requirements

### Visual Identity
- **Calm Triage Aesthetic** — High contrast, minimal noise, clear severity signaling
- **Monospace IDs/SKUs** — Tabular numeric alignment for order numbers, SKUs, timestamps
- **Linear/Stripe-inspired** — Clean information architecture, refined interactions
- **No gradients, no glassmorphism, no decorative elements** — Purpose-driven UI

### Interaction Design
- **Keyboard-first** — Tab order logical, escape closes drawers/modals
- **Slide-over drawers** — Right-side panel for detail inspection (420px desktop, full mobile)
- **Severity badges** — Compact pills with color-coded backgrounds and icons
- **Bulk actions** — Select multiple exceptions → resolve/ignore all

### Empty States
- **Zero-empty-state onboarding** — Sample dataset loaded by default
- **Guided empty states** — Brief instruction + CTA (import CSV, load sample, connect store)
- **No meaningless metrics** — Every stat has purpose

### Accessibility
- WCAG 2.2 AA contrast compliance
- Visible focus states on all interactive elements
- ARIA labels on modals, drawers, tables
- `prefers-reduced-motion` respected
- Semantic HTML structure

## Technical Constraints

### Must Have
- Strict row-level tenant isolation (`workspace_id`)
- Deterministic-first exception detection (TypeScript logic, not AI mutation)
- Better Auth with workspace/organization plugin
- Neon PostgreSQL with Drizzle ORM
- Tailwind CSS v4 custom design system
- Build target: Vercel deployment

### Should Have
- Inngest/Trigger.dev background queue for async CSV processing
- Resend transactional email integration
- Stripe billing integration placeholders
- Search & filter across 10,000+ records (performant)

### Could Have
- Live Shopify/WooCommerce API connectors
- Advanced AI anomaly suggestions
- Advanced analytics charting (Recharts/Vega-Lite)

### Not in MVP
- Custom enterprise SSO (SAML/Okta)
- Multi-warehouse routing & EDI
- Native mobile apps (iOS/Android)
- Custom reporting exports