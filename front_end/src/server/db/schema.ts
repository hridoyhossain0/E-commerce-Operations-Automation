import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  json,
  unique,
  index,
} from "drizzle-orm/pg-core";

// ============================================================================
// Better Auth Managed Tables
// ============================================================================
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
  activeOrganizationId: text("active_organization_id"),
});

export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
  idToken: text("id_token"),
});

export const verifications = pgTable("verifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
});

export const organizations = pgTable("organization", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").unique(),
  logo: text("logo"),
  createdAt: timestamp("created_at").notNull(),
  metadata: text("metadata"),
});

export const members = pgTable("member", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  createdAt: timestamp("created_at").notNull(),
});

export const invitations = pgTable("invitation", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: text("role"),
  status: text("status").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  inviterId: uuid("inviter_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============================================================================
// Workspace & Tenant Tables
// ============================================================================

export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  ownerId: uuid("owner_id").notNull(),
  currency: text("currency").notNull().default("USD"),
  timezone: text("timezone").notNull().default("America/New_York"),
  notificationPrefs: json("notification_prefs").$default(() => ({
    exceptionAlerts: true,
    dailyDigest: false,
    weeklyReport: true,
    marketing: false,
  })),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
}, (tbl) => ({
  ownerIdx: index("workspaces_owner_idx").on(tbl.ownerId),
}));

export const workspaceMembers = pgTable("workspace_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull(),
  role: text("role").notNull().default("operator"), // owner | admin | operator
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
}, (tbl) => ({
  uniqueWorkspaceUser: unique().on(tbl.workspaceId, tbl.userId),
  userIdx: index("workspace_members_user_idx").on(tbl.userId),
}));

// ============================================================================
// Operational Tables
// ============================================================================

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  orderNumber: text("order_number").notNull(),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  shippingAddress: text("shipping_address").notNull(),
  totalAmount: integer("total_amount").notNull(),
  currency: text("currency").notNull().default("USD"),
  fulfillmentStatus: text("fulfillment_status").notNull().default("pending"),
  paymentStatus: text("payment_status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  orderDate: timestamp("order_date").notNull(),
  rawDataJson: json("raw_data_json").$default(() => ({})),
}, (tbl) => ({
  workspaceIdx: index("orders_workspace_idx").on(tbl.workspaceId),
  orderNumberIdx: index("orders_order_number_idx").on(tbl.orderNumber),
  customerEmailIdx: index("orders_customer_email_idx").on(tbl.customerEmail),
  orderDateIdx: index("orders_order_date_idx").on(tbl.orderDate),
  fulfillmentStatusIdx: index("orders_fulfillment_status_idx").on(tbl.fulfillmentStatus),
}));

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  sku: text("sku").notNull(),
  name: text("name").notNull(),
  quantity: integer("quantity").notNull().default(1),
  price: integer("price").notNull(),
}, (tbl) => ({
  orderIdx: index("order_items_order_idx").on(tbl.orderId),
  skuIdx: index("order_items_sku_idx").on(tbl.sku),
}));

export const inventoryItems = pgTable("inventory_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  sku: text("sku").notNull(),
  productName: text("product_name").notNull(),
  stockQuantity: integer("stock_quantity").notNull().default(0),
  safetyStock: integer("safety_stock").notNull().default(5),
  warehouseLocation: text("warehouse_location"),
  status: text("status").notNull().default("healthy"),
  lastUpdated: timestamp("last_updated").notNull().defaultNow(),
}, (tbl) => ({
  workspaceIdx: index("inventory_items_workspace_idx").on(tbl.workspaceId),
  skuIdx: index("inventory_items_sku_idx").on(tbl.sku),
  statusIdx: index("inventory_items_status_idx").on(tbl.status),
}));

export const exceptions = pgTable("exceptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
  inventoryItemId: uuid("inventory_item_id").references(() => inventoryItems.id, { onDelete: "set null" }),
  type: text("type").notNull(),
  severity: text("severity").notNull(),
  status: text("status").notNull().default("open"),
  detailsJson: json("details_json").$default(() => ({})),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: uuid("resolved_by").references(() => users.id, { onDelete: "set null" }),
}, (tbl) => ({
  workspaceIdx: index("exceptions_workspace_idx").on(tbl.workspaceId),
  orderIdx: index("exceptions_order_idx").on(tbl.orderId),
  inventoryIdx: index("exceptions_inventory_idx").on(tbl.inventoryItemId),
  typeIdx: index("exceptions_type_idx").on(tbl.type),
  severityIdx: index("exceptions_severity_idx").on(tbl.severity),
  statusIdx: index("exceptions_status_idx").on(tbl.status),
  createdAtIdx: index("exceptions_created_at_idx").on(tbl.createdAt),
}));

export const exceptionRules = pgTable("exception_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  conditionType: text("condition_type").notNull(),
  thresholdValue: integer("threshold_value"),
  severity: text("severity").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
}, (tbl) => ({
  workspaceIdx: index("exception_rules_workspace_idx").on(tbl.workspaceId),
  isActiveIdx: index("exception_rules_active_idx").on(tbl.isActive),
}));

export const importAuditLogs = pgTable("import_audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  filename: text("filename").notNull(),
  totalRows: integer("total_rows").notNull(),
  importedRows: integer("imported_rows").notNull().default(0),
  exceptionCount: integer("exception_count").notNull().default(0),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (tbl) => ({
  workspaceIdx: index("import_audit_logs_workspace_idx").on(tbl.workspaceId),
}));

// ============================================================================
// Type Exports
// ============================================================================
export type Workspace = typeof workspaces.$inferSelect;
export type WorkspaceMember = typeof workspaceMembers.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type InventoryItem = typeof inventoryItems.$inferSelect;
export type Exception = typeof exceptions.$inferSelect;
export type ExceptionRule = typeof exceptionRules.$inferSelect;
export type ImportAuditLog = typeof importAuditLogs.$inferSelect;
export type User = typeof users.$inferSelect;
export type Organization = typeof organizations.$inferSelect;
export type Member = typeof members.$inferSelect;
export type Invitation = typeof invitations.$inferSelect;

// Enum-like types
export type ExceptionType =
  | "missing_address"
  | "sla_breach"
  | "negative_stock"
  | "low_stock"
  | "duplicate_order"
  | "unresolved_return"
  | "customer_confirmation";

export type ExceptionSeverity = "critical" | "warning" | "needs_info";
export type ExceptionStatus = "open" | "resolved" | "ignored";
export type FulfillmentStatus = "pending" | "processing" | "shipped" | "delivered" | "exception";
export type PaymentStatus = "pending" | "authorized" | "paid" | "failed" | "refunded";
export type InventoryStatus = "healthy" | "low_stock" | "negative_stock" | "out_of_stock";
export type WorkspaceRole = "owner" | "admin" | "operator";