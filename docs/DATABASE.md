# Database Documentation — CommerceOps

## 1. Overview

This project uses **Neon Serverless PostgreSQL** with **Drizzle ORM** for type-safe SQL queries. All operational tables include a mandatory `workspace_id` foreign key for strict row-level tenant isolation.

## 2. Connection

```env
# .env
DATABASE_URL="postgresql://ep-user:ep-password@ep-prod-123.neon.tech/db?sslmode=require"
```

## 3. Schema Definition (`front_end/src/server/db/schema.ts`)

```typescript
import { pgTable, uuid, text, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";

// --- Better Auth Managed Tables (do not modify manually) ---
// users, sessions, accounts, verifications are managed by Better Auth

// --- Workspace & Tenant Tables ---

export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),         // e.g., "Acme Apparel", "Zenith Goods"
  slug: text("slug").notNull().unique(), // e.g., "acme-apparel"
  ownerId: uuid("owner_id").notNull(),   // Reference to Better Auth users.id
  currency: text("currency").notNull().default("USD"),
  timezone: text("timezone").notNull().default("America/New_York"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
});

export const workspaceMembers = pgTable("workspace_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull(),      // Reference to Better Auth users.id
  role: text("role").notNull().default("operator"), // owner | admin | operator
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
}, (tbl) => ({
  uniqueWorkspaceUser: unique().on(tbl.workspaceId, tbl.userId),
}));

// --- Operational Tables ---

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  orderNumber: text("order_number").notNull(),           // e.g., "#10023"
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  shippingAddress: text("shipping_address").notNull(),
  totalAmount: integer("total_amount").notNull(),         // in cents
  currency: text("currency").notNull().default("USD"),
  fulfillmentStatus: text("fulfillment_status").notNull().default("pending"), // pending | processing | shipped | delivered | exception
  paymentStatus: text("payment_status").notNull().default("pending"), // pending | authorized | paid | failed | refunded
  createdAt: timestamp("created_at").notNull().defaultNow(),
  orderDate: timestamp("order_date").notNull(),
  rawDataJson: json("raw_data_json").$default(() => ({})), // Raw CSV/Store API data for audit
});

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  sku: text("sku").notNull(),
  name: text("name").notNull(),
  quantity: integer("quantity").notNull().default(1),
  price: integer("price").notNull(), // per-unit price in cents
});

export const inventoryItems = pgTable("inventory_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  sku: text("sku").notNull(),
  productName: text("product_name").notNull(),
  stockQuantity: integer("stock_quantity").notNull().default(0),
  safetyStock: integer("safety_stock").notNull().default(5),   // Minimum stock threshold
  warehouseLocation: text("warehouse_location"),             // Optional
  status: text("status").notNull().default("healthy"),       // healthy | low_stock | negative_stock | out_of_stock
  lastUpdated: timestamp("last_updated").notNull().defaultNow(),
});

export const exceptions = pgTable("exceptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  // Exception can reference either an order or an inventory item (or neither for rule-generated)
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
  inventoryItemId: uuid("inventory_item_id").references(() => inventoryItems.id, { onDelete: "set null" }),
  type: text("type").notNull(), // missing_address | sla_breach | negative_stock | low_stock | duplicate_order | unresolved_return | customer_confirmation
  severity: text("severity").notNull(), // critical | warning | needs_info
  status: text("status").notNull().default("open"), // open | resolved | ignored
  detailsJson: json("details_json").$default(() => ({})), // Additional context (e.g., expected delivery date, actual address)
  createdAt: timestamp("created_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: uuid("resolved_by").references(() => users.id, { onDelete: "set null" }), // Better Auth user
});

export const exceptionRules = pgTable("exception_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),           // e.g., "SLA Breach 48h"
  conditionType: text("condition_type").notNull(), // order_total | stock_quantity | address_valid | duplicate
  thresholdValue: integer("threshold_value"), // Numeric threshold (cents, quantity, etc.)
  severity: text("severity").notNull(), // critical | warning | needs_info
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
});

export const importAuditLogs = pgTable("import_audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  filename: text("filename").notNull(),
  totalRows: integer("total_rows").notNull(),
  importedRows: integer("imported_rows").notNull().default(0),
  exceptionCount: integer("exception_count").notNull().default(0),
  status: text("status").notNull().default("pending"), // pending | completed | failed
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
```

## 4. Indexes (Created Automatically via Drizzle)

| Table | Index | Purpose |
| :--- | :--- | :--- |
| **`workspaces`** | `idx_workspaces_slug` | Fast workspace lookup by slug |
| **`workspace_members`** | `idx_workspace_members_workspace` | Members per workspace |
| **`workspace_members`** | `idx_workspace_members_user` | Workspaces per user |
| **`orders`** | `idx_orders_workspace` | Orders per workspace (all tenant queries) |
| **`orders`** | `idx_orders_workspace_created` | Orders sorted by creation date (timeline views) |
| **`inventory_items`** | `idx_inventory_workspace` | Inventory items per workspace |
| **`inventory_items`** | `idx_inventory_status` | Filter by status (low stock, negative stock queries) |
| **`exceptions`** | `idx_exceptions_workspace` | Exceptions per workspace (triage queries) |
| **`exceptions`** | `idx_exceptions_workspace_severity` | Group by severity (inbox filtering) |
| **`exceptions`** | `idx_exceptions_order` | Exception linked to a specific order |
| **`exceptions`** | `idx_exceptions_inventory` | Exception linked to a specific inventory item |
| **`exception_rules`** | `idx_exception_rules_workspace_active` | Active rules per workspace |
| **`import_audit_logs`** | `idx_import_workspace` | Import history per workspace |

## 5. Constraints & Validation

- **`workspace_id` mandatory**: Every operational table (`orders`, `inventory_items`, `exceptions`, `exception_rules`, `import_audit_logs`) has a `NOT NULL` `workspace_id`. No row can exist without a workspace.
- **`uniqueWorkspaceUser`**: A user can only belong to a workspace once.
- **Order/payment/fulfillment status enums**: Restricted to valid values via `text` type + application-layer validation.
- **`safetyStock` default**: 5 units — adjustable per product.
- **`totalAmount` in cents**: Avoids floating-point precision issues.

## 6. Migration Strategy

Drizzle migrations are stored in `front_end/src/server/db/migrations/`.

### Example Migration: `001_initial.sql`

```sql
-- Enable pgvector if needed (not used currently)
CREATE EXTENSION IF NOT EXISTS "pg_vector";

-- Workspaces & Tenants
CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  currency TEXT NOT NULL DEFAULT 'USD',
  timezone TEXT NOT NULL DEFAULT 'America/New_York',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'operator',
  joined_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_workspace_user UNIQUE (workspace_id, user_id)
);

-- Orders & Items
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  order_number TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  total_amount INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  fulfillment_status TEXT NOT NULL DEFAULT 'pending',
  payment_status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  order_date TIMESTAMP NOT NULL,
  raw_data_json JSONB NOT NULL DEFAULT '{}'
);

CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  price INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  product_name TEXT NOT NULL,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  safety_stock INTEGER NOT NULL DEFAULT 5,
  warehouse_location TEXT,
  status TEXT NOT NULL DEFAULT 'healthy',
  last_updated TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Exceptions & Rules
CREATE TABLE exceptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  inventory_item_id UUID REFERENCES inventory_items(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN (
    'missing_address', 'sla_breach', 'negative_stock',
    'low_stock', 'duplicate_order', 'unresolved_return', 'customer_confirmation'
  )),
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'warning', 'needs_info')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'ignored')),
  details_json JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMP,
  resolved_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE exception_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  condition_type TEXT NOT NULL,
  threshold_value INTEGER,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'warning', 'needs_info')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE import_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  total_rows INTEGER NOT NULL,
  imported_rows INTEGER NOT NULL DEFAULT 0,
  exception_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

### Migration Workflow
1. Run `npm run db:generate` to generate migration from schema changes
2. Run `npm run db:migrate` to apply to Neon
3. Commit both the schema change and the generated migration file

## 7. Row-Level Tenant Isolation — How It Works

**Every single query** to operational tables must include `workspace_id` scoping. This is enforced by:

1. **Better Auth middleware**: Verifies the authenticated user is a member of the requested workspace before any DB operation.
2. **Drizzle helper**: A `withWorkspace` wrapper or middleware that automatically injects `WHERE workspace_id = currentWorkspaceId` into every query.
3. **Never write bare `select()` queries** without a `workspaceId` filter — the code will fail type-check or runtime auth.

Example safe query:
```typescript
// ❌ Unsafe: no workspace filter
const orders = await db.select().from(orders);

// ✅ Safe: workspace-scoped
const orders = await db.select().from(orders).where(eq(orders.workspaceId, currentWorkspaceId));
```

## 8. Data Ownership

| Data Type | Owner |
| :--- | :--- |
| **User accounts** | Better Auth (email/password, sessions) |
| **Workspace definitions** | Workspace owner (store operator or agency) |
| **Order & inventory data** | Per-workspace (isolated by `workspace_id`) |
| **Exception configurations** | Per-workspace (each store/agency configures their own rules) |
| **Import audit logs** | Per-workspace (CSV import history belongs to that store) |