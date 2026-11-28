# Technical Architecture — CommerceOps

## 1. Stack Overview

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router) | Server Components by default, route groups for auth/dashboard separation, Turbopack dev server |
| **Language** | TypeScript | Strict typing across frontend, backend, and database schema |
| **Styling** | Tailwind CSS v4 | Utility-first, CSS variables for design tokens, no runtime CSS-in-JS |
| **Database** | Neon Serverless PostgreSQL | Scalable, instant branching, connection pooling, low-latency edge support |
| **ORM** | Drizzle ORM | Lightweight, type-safe SQL-first ORM, zero runtime, perfect for serverless |
| **Authentication** | Better Auth | Email/Password + Magic Link, session management, workspace/organization plugin |
| **CSV Parsing** | PapaParse | Robust client/server CSV parsing, stream support, worker support |
| **AI/LLM** | Structured-output LLM API (deterministic fallback) | CSV column auto-mapping, anomaly hints, draft copy — strictly assists, never mutates |
| **Deployment** | Vercel | Next.js-first, edge functions, generous free/hobby tiers, automatic HTTPS |
| **Background Jobs** | Better Auth + Server Actions | Async processing within the app; no external worker service needed for MVP |
| **Email** | Resend (placeholder) | Transactional email alerts and draft templates |

## 2. System Architecture Diagram

```mermaid
graph TD
    User([Store Operator / Agency]) -->|HTTPS / Browser| Nextjs[Next.js App Router Frontend]
    Nextjs -->|Server Actions / API Routes| Auth[Better Auth Module]
    Nextjs -->|Server Actions / API Routes| TriageEngine[Exception Triage & Rules Engine]
    Nextjs -->|PapaParse / CSV Upload| CSVService[CSV Ingestion & AI Mapping]

    Auth -->|PostgreSQL Queries| Neon[(Neon Serverless PostgreSQL)]
    TriageEngine -->|PostgreSQL Queries| Neon
    CSVService -->|PostgreSQL Queries| Neon

    TriageEngine -->|Email Alerts / Drafts| Resend[Transactional Email / Resend API]
    CSVService -->|Schema Mapping / Hints| LLM[Structured LLM API / Fallback]

    style Neon fill:#fbbf24,stroke:#black,stroke-width:1px
    style Better-Auth fill:#bfdbfe,stroke:#black,stroke-width:1px
```

## 3. Database Architecture & Schema Design

### Core Tables (All include `workspace_id` for tenant isolation):

| Table | Key Columns | Purpose |
| :--- | :--- | :--- |
| **`users`** | id, email, name, emailVerified, image, createdAt, updatedAt | Managed by Better Auth |
| **`sessions` / `accounts` / `verifications`** | Better Auth session tables | Session & OAuth management |
| **`workspaces`** | id, name, slug, ownerId, currency, timezone, createdAt | Store or agency client tenants |
| **`workspace_members`** | id, workspaceId, userId, role (`owner`|`admin`|`operator`), joinedAt | Multi-tenant membership |
| **`orders`** | id, workspaceId, orderNumber, customerName, customerEmail, shippingAddress, totalAmount, currency, fulfillmentStatus, paymentStatus, createdAt, orderDate, rawDataJson | Master order data per workspace |
| **`order_items`** | id, orderId, sku, name, quantity, price | Line items belonging to orders |
| **`inventory_items`** | id, workspaceId, sku, productName, stockQuantity, safetyStock, warehouseLocation, status, updatedAt | Stock ledger per workspace |
| **`exceptions`** | id, workspaceId, orderId/inventoryItemId, type (`missing_address`|`sla_breach`|`negative_stock`|`low_stock`|`duplicate_order`|`unresolved_return`|`customer_confirmation`), severity (`critical`|`warning`|`needs_info`), status (`open`|`resolved`|`ignored`), detailsJson, createdAt, resolvedAt, resolvedBy | Core exception tracking |
| **`exception_rules`** | id, workspaceId, name, conditionType, thresholdValue, severity, isActive, createdAt | Configurable IF-THEN rules |
| **`import_audit_logs`** | id, workspaceId, filename, totalRows, importedRows, exceptionCount, status, createdAt | CSV import history |

### Multi-Tenant Isolation Strategy
- **Row-level tenancy (`workspace_id`)**: Every operational table includes a mandatory `workspace_id` foreign key.
- **Better Auth middleware**: Every Server Action and API route verifies that the authenticated user is an active member of the requested workspace before executing queries.
- **No cross-workspace queries** possible without explicitly passing workspace context (which is blocked by middleware).

## 4. Security Architecture

| Concern | Strategy |
| :--- | :--- |
| **Authentication** | Better Auth with Argon2 password hashing, httpOnly session cookies, CSRF protection, session timeout |
| **Authorization** | Per-workspace membership check middleware on every route; workspace owner/admin/role-based access |
| **Tenant Isolation** | `workspace_id` foreign key on all operational tables; RBD (Row-Level Database) enforced via Drizzle + Neon |
| **Input Validation** | Zod schemas for all API payloads, Server Action inputs, and CSV row validation |
| **Financial/Inventory Calculations** | Deterministic TypeScript logic only — LLM strictly for mapping and copy, never for mutating records |
| **XSS Prevention** | `next/body` sanitization, `dangerouslySetInnerHTML` only with trusted content, HTML escape in UI |
| **Secrets Management** | All secrets via `.env`; Vercel env var injection; no hardcoded values |
| **Rate Limiting** | API route middleware: 100 req/min per workspace for write operations |
| **CORS** | Vercel default; restrict to production domain in development |

## 5. Error Handling

- **Server Actions**: Return `{ success: boolean; data?: T; error?: string }` — UI handles gracefully
- **API Routes**: Standardized JSON error response `{ error: string; code?: string; details?: any }`
- **Client**: Toast notifications for all user-facing errors; Sentry-ready error boundaries
- **Database**: Drizzle's `sql` errors caught and mapped to user-friendly messages; never expose stack traces to end users

## 6. Logging & Monitoring

- **Structured logs**: `pino` or `bunyan`-style JSON logs from Server Actions and API routes
- **Key metrics tracked**: Exception count by severity, import success rate, avg resolution time, workspace activity
- **Error monitoring**: Sentry integration (optional, opt-in for MVP)
- **Health checks**: Neon connection ping on startup; Better Auth session validity

## 7. Deployment Architecture

### Environment Tiers
- **Development**: `npm run dev` → Next.js Turbopack, Neon local/remote connection, Better Auth dev mode
- **Staging**: Vercel preview deploy on PRs, connected to staging Neon database
- **Production**: Vercel production, connected to production Neon database

### Vercel Configuration
```json
{
  "buildCommand": "npm run build",
  "output": "standalone",
  "env": {
    "DATABASE_URL": "@neon",
    "BETTER_AUTH_URL": "$VERCEL_URL",
    "BETTER_AUTH_SECRET": "$BETTER_AUTH_SECRET"
  }
}
```

### Environment Variables
| Variable | Required | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | Yes | Neon PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Yes | Random secret for session signing (32+ chars) |
| `BETTER_AUTH_URL` | Yes | Your app URL (e.g., `https://commerceops.vercel.app`) |
| `BETTER_AUTH_URL` | Yes | Base URL for callback routes |
| `RESEND_API_KEY` | No | Transactional email alerts |
| `OPENAI_API_KEY` | No | AI column mapping & drafts (optional) |

## 8. Background Jobs & Queues

For MVP, background processing uses **Better Auth's built-in session management + Server Actions with try/catch + async/await** rather than external queue services (Inngest/Trigger.dev).

Async operations handled:
- CSV import processing (PapaParse → validation → DB ingestion)
- SLA timer monitoring (exception age tracking in DB)
- Email notification dispatch (Resend API calls from Server Actions)

If/when needed, external queue services can be added later.

## 9. File & Storage Architecture

- **Uploads**: CSV files temporarily stored in Vercel Blob or S3 (presigned URL, user-initiated upload)
- **Audit logs**: Append-only in Neon PostgreSQL
- **Sample dataset**: Generated via `front_end/src/lib/sample-data.ts` — 50 orders with planted exceptions, stored in DB on first run

## 10. Third-Party Integrations

| Integration | Status | Purpose |
| :--- | :--- | :--- |
| **Better Auth** | ✅ Core | Authentication + workspace organization |
| **Neon PostgreSQL** | ✅ Core | Database with serverless scaling |
| **Drizzle ORM** | ✅ Core | Type-safe SQL queries |
| **PapaParse** | ✅ Core | CSV parsing & validation |
| **Resend** | 🟡 Optional | Transactional email |
| **OpenAI / Anthropic** | 🟡 Optional | AI column mapping, draft copy |
| **Stripe** | 🟡 Optional | Billing tier placeholders |
| **Shopify API** | 🟦 Future | Live connector (post-MVP) |
| **WooCommerce API** | 🟦 Future | Live connector (post-MVP) |

## 11. Roadmap Milestones

- **M1**: Environment setup + Better Auth + workspace switching
- **M2**: Database schema + Drizzle migrations
- **M3**: Exception Inbox + severity triage + sample dataset
- **M4**: CSV import + PapaParse + column mapping
- **M5**: Rules Engine + IF-THEN configurable rules
- **M6**: All Orders master view + search & filters
- **M7**: Inventory & Sync Ledger + stock discrepancy detection
- **M8**: Analytics dashboard + exception rate, resolution time
- **M9**: Playbook + integrated operations guide
- **M10**: Billing + Stripe tier integration
- **M11**: Live API connectors (Shopify/WooCommerce)
- **M12**: Production launch + monitoring + rollback