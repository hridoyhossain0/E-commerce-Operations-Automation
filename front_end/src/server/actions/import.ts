"use server";

import { auth } from "@/server/auth";
import { headers } from "next/headers";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { eq, and, desc, count } from "drizzle-orm";
import { getActiveWorkspaceId, verifyWorkspaceAccess, hasRole, requireRole } from "@/server/db";
import type { ImportAuditLog, WorkspaceRole } from "@/server/db/schema";

export type ActionResult<T> = { success: true; data: T } | { success: false; error: string };

export interface ImportFilters {
  status?: string[];
  limit?: number;
  offset?: number;
}

export interface PaginatedImports {
  imports: ImportAuditLog[];
  total: number;
  hasMore: boolean;
}

async function getWorkspaceId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return getActiveWorkspaceId(session.user.id, await headers());
}

async function getUserRole(): Promise<WorkspaceRole | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const workspaceId = await getWorkspaceId();
  const role = await db
    .select({ role: schema.workspaceMembers.role })
    .from(schema.workspaceMembers)
    .where(and(eq(schema.workspaceMembers.workspaceId, workspaceId), eq(schema.workspaceMembers.userId, session.user.id)))
    .limit(1);
  return (role[0]?.role as WorkspaceRole) ?? null;
}

/**
 * Get import audit logs for the current workspace
 */
export async function getImportsAction(
  filters: ImportFilters = {}
): Promise<ActionResult<PaginatedImports>> {
  try {
    const workspaceId = await getWorkspaceId();

    const { status, limit = 50, offset = 0 } = filters;

    const conditions = [eq(schema.importAuditLogs.workspaceId, workspaceId)];

    if (status && status.length > 0) {
      conditions.push(or(...status.map(s => eq(schema.importAuditLogs.status, s))));
    }

    const whereClause = and(...conditions);

    const [imports, totalResult] = await Promise.all([
      db
        .select()
        .from(schema.importAuditLogs)
        .where(whereClause)
        .orderBy(desc(schema.importAuditLogs.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: count() })
        .from(schema.importAuditLogs)
        .where(whereClause),
    ]);

    const total = totalResult[0]?.count ?? 0;

    return {
      success: true,
      data: {
        imports,
        total,
        hasMore: offset + limit < total,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch imports",
    };
  }
}

/**
 * Create a new import audit log entry
 */
export async function createImportAuditLogAction(
  input: {
    filename: string;
    totalRows: number;
  }
): Promise<ActionResult<ImportAuditLog>> {
  try {
    const workspaceId = await getWorkspaceId();

    const created = await db
      .insert(schema.importAuditLogs)
      .values({
        workspaceId,
        filename: input.filename,
        totalRows: input.totalRows,
        status: "pending",
      })
      .returning();

    return { success: true, data: created[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create import log",
    };
  }
}

/**
 * Update import audit log progress
 */
export async function updateImportProgressAction(
  importId: string,
  updates: {
    importedRows?: number;
    exceptionCount?: number;
    status?: "pending" | "processing" | "completed" | "failed" | "cancelled";
  }
): Promise<ActionResult<ImportAuditLog>> {
  try {
    const workspaceId = await getWorkspaceId();

    const updated = await db
      .update(schema.importAuditLogs)
      .set(updates)
      .where(and(eq(schema.importAuditLogs.id, importId), eq(schema.importAuditLogs.workspaceId, workspaceId)))
      .returning();

    if (updated.length === 0) {
      return { success: false, error: "Import log not found" };
    }

    return { success: true, data: updated[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update import progress",
    };
  }
}

/**
 * Parse CSV content (server-side)
 */
export async function parseCsvAction(
  content: string
): Promise<ActionResult<{ headers: string[]; rows: string[][]; rowCount: number }>> {
  try {
    // Simple CSV parser - in production, use a proper library like papaparse
    const lines = content.trim().split("\n");
    if (lines.length === 0) {
      return { success: false, error: "Empty CSV content" };
    }

    const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
    const rows = lines.slice(1).map(line => {
      // Basic CSV parsing - handles quoted fields
      const result: string[] = [];
      let current = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"' && (i === 0 || line[i - 1] !== "\\")) {
          inQuotes = !inQuotes;
        } else if (char === "," && !inQuotes) {
          result.push(current.trim().replace(/^"|"$/g, ""));
          current = "";
        } else {
          current += char;
        }
      }
      result.push(current.trim().replace(/^"|"$/g, ""));
      return result;
    });

    return {
      success: true,
      data: {
        headers,
        rows,
        rowCount: rows.length,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to parse CSV",
    };
  }
}

/**
 * Validate and import orders CSV
 */
export async function importOrdersAction(
  importId: string,
  csvData: { headers: string[]; rows: string[][] },
  columnMapping: Record<string, string>
): Promise<ActionResult<{ imported: number; errors: Array<{ row: number; field: string; message: string }> }>> {
  try {
    const workspaceId = await getWorkspaceId();

    const { headers, rows } = csvData;
    const imported = 0;
    const errors: Array<{ row: number; field: string; message: string }> = [];

    // Reverse mapping: target field -> CSV column index
    const fieldToIndex: Record<string, number> = {};
    Object.entries(columnMapping).forEach(([csvHeader, targetField]) => {
      const idx = headers.indexOf(csvHeader);
      if (idx >= 0) fieldToIndex[targetField] = idx;
    });

    // Required fields for orders
    const requiredFields = ["orderNumber", "customerName", "customerEmail", "totalAmount", "orderDate"];
    const missingRequired = requiredFields.filter(f => !(f in fieldToIndex));
    if (missingRequired.length > 0) {
      return {
        success: false,
        error: `Missing required column mappings: ${missingRequired.join(", ")}`,
      };
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // 1-indexed + header row

      try {
        const orderNumber = row[fieldToIndex.orderNumber]?.trim();
        const customerName = row[fieldToIndex.customerName]?.trim();
        const customerEmail = row[fieldToIndex.customerEmail]?.trim();
        const totalAmountStr = row[fieldToIndex.totalAmount]?.trim();
        const orderDateStr = row[fieldToIndex.orderDate]?.trim();

        if (!orderNumber) {
          errors.push({ row: rowNum, field: "orderNumber", message: "Order number is required" });
          continue;
        }
        if (!customerName) {
          errors.push({ row: rowNum, field: "customerName", message: "Customer name is required" });
          continue;
        }
        if (!customerEmail) {
          errors.push({ row: rowNum, field: "customerEmail", message: "Customer email is required" });
          continue;
        }

        const totalAmount = parseInt(totalAmountStr || "0", 10);
        if (isNaN(totalAmount)) {
          errors.push({ row: rowNum, field: "totalAmount", message: "Invalid amount" });
          continue;
        }

        const orderDate = new Date(orderDateStr);
        if (isNaN(orderDate.getTime())) {
          errors.push({ row: rowNum, field: "orderDate", message: "Invalid date format" });
          continue;
        }

        // Check for duplicate order number in workspace
        const existing = await db
          .select({ id: schema.orders.id })
          .from(schema.orders)
          .where(and(eq(schema.orders.workspaceId, workspaceId), eq(schema.orders.orderNumber, orderNumber)))
          .limit(1);

        if (existing.length > 0) {
          errors.push({ row: rowNum, field: "orderNumber", message: "Duplicate order number" });
          continue;
        }

        // Insert order
        await db.insert(schema.orders).values({
          workspaceId,
          orderNumber,
          customerName,
          customerEmail,
          shippingAddress: row[fieldToIndex.shippingAddress]?.trim() || "",
          totalAmount,
          currency: row[fieldToIndex.currency]?.trim() || "USD",
          fulfillmentStatus: row[fieldToIndex.fulfillmentStatus]?.trim() || "pending",
          paymentStatus: row[fieldToIndex.paymentStatus]?.trim() || "pending",
          orderDate,
          rawDataJson: row.reduce((acc, val, idx) => {
            acc[headers[idx]] = val;
            return acc;
          }, {} as Record<string, string>),
        });

        // If there are item columns, we could import order items too
        // For now, just count as imported
      } catch (err) {
        errors.push({ row: rowNum, field: "general", message: err instanceof Error ? err.message : "Unknown error" });
      }
    }

    return { success: true, data: { imported: rows.length - errors.length, errors } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to import orders",
    };
  }
}

/**
 * Validate and import inventory CSV
 */
export async function importInventoryAction(
  importId: string,
  csvData: { headers: string[]; rows: string[][] },
  columnMapping: Record<string, string>
): Promise<ActionResult<{ imported: number; errors: Array<{ row: number; field: string; message: string }> }>> {
  try {
    const workspaceId = await getWorkspaceId();

    const { headers, rows } = csvData;
    const errors: Array<{ row: number; field: string; message: string }> = [];

    const fieldToIndex: Record<string, number> = {};
    Object.entries(columnMapping).forEach(([csvHeader, targetField]) => {
      const idx = headers.indexOf(csvHeader);
      if (idx >= 0) fieldToIndex[targetField] = idx;
    });

    const requiredFields = ["sku", "productName"];
    const missingRequired = requiredFields.filter(f => !(f in fieldToIndex));
    if (missingRequired.length > 0) {
      return {
        success: false,
        error: `Missing required column mappings: ${missingRequired.join(", ")}`,
      };
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;

      try {
        const sku = row[fieldToIndex.sku]?.trim();
        const productName = row[fieldToIndex.productName]?.trim();

        if (!sku) {
          errors.push({ row: rowNum, field: "sku", message: "SKU is required" });
          continue;
        }
        if (!productName) {
          errors.push({ row: rowNum, field: "productName", message: "Product name is required" });
          continue;
        }

        const stockQuantity = parseInt(row[fieldToIndex.stockQuantity]?.trim() || "0", 10);
        const safetyStock = parseInt(row[fieldToIndex.safetyStock]?.trim() || "5", 10);

        if (isNaN(stockQuantity)) {
          errors.push({ row: rowNum, field: "stockQuantity", message: "Invalid stock quantity" });
          continue;
        }

        // Determine status based on quantity
        let status: typeof schema.inventoryItems.$inferSelect.status = "healthy";
        if (stockQuantity <= 0) {
          status = stockQuantity < 0 ? "negative_stock" : "out_of_stock";
        } else if (stockQuantity <= safetyStock) {
          status = "low_stock";
        }

        // Check for existing SKU
        const existing = await db
          .select({ id: schema.inventoryItems.id })
          .from(schema.inventoryItems)
          .where(and(eq(schema.inventoryItems.workspaceId, workspaceId), eq(schema.inventoryItems.sku, sku)))
          .limit(1);

        if (existing.length > 0) {
          // Update existing
          await db
            .update(schema.inventoryItems)
            .set({
              productName,
              stockQuantity,
              safetyStock,
              warehouseLocation: row[fieldToIndex.warehouseLocation]?.trim() || null,
              status,
              lastUpdated: new Date(),
            })
            .where(eq(schema.inventoryItems.id, existing[0].id));
        } else {
          // Insert new
          await db.insert(schema.inventoryItems).values({
            workspaceId,
            sku,
            productName,
            stockQuantity,
            safetyStock,
            warehouseLocation: row[fieldToIndex.warehouseLocation]?.trim() || null,
            status,
          });
        }
      } catch (err) {
        errors.push({ row: rowNum, field: "general", message: err instanceof Error ? err.message : "Unknown error" });
      }
    }

    return { success: true, data: { imported: rows.length - errors.length, errors } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to import inventory",
    };
  }
}