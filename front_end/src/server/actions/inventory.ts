"use server";

import { auth } from "@/server/auth";
import { headers } from "next/headers";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { eq, and, or, ilike, count, sql, type SQL } from "drizzle-orm";
import { getActiveWorkspaceId, verifyWorkspaceAccess } from "@/server/db";
import type { InventoryItem } from "@/server/db/schema";

export type ActionResult<T> = { success: true; data: T } | { success: false; error: string };

export interface InventoryFilters {
  status?: string[];
  location?: string[];
  supplier?: string[];
  search?: string;
  limit?: number;
  offset?: number;
  sortBy?: "productName" | "stockQuantity" | "safetyStock" | "lastUpdated";
  sortOrder?: "asc" | "desc";
}

export interface PaginatedInventory {
  items: InventoryItem[];
  total: number;
  hasMore: boolean;
}

async function getWorkspaceId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return getActiveWorkspaceId(session.user.id, await headers());
}

/**
 * Get inventory items for the current workspace with filters and pagination
 */
export async function getInventoryAction(
  filters: InventoryFilters = {}
): Promise<ActionResult<PaginatedInventory>> {
  try {
    const workspaceId = await getWorkspaceId();

    const {
      status,
      location,
      supplier,
      search,
      limit = 50,
      offset = 0,
      sortBy = "productName",
      sortOrder = "asc",
    } = filters;

    const conditions: (SQL | undefined)[] = [eq(schema.inventoryItems.workspaceId, workspaceId)];

    if (status && status.length > 0) {
      conditions.push(or(...status.map(s => eq(schema.inventoryItems.status, s))));
    }
    if (location && location.length > 0) {
      conditions.push(or(...location.map(l => eq(schema.inventoryItems.warehouseLocation, l))));
    }
    if (supplier && supplier.length > 0) {
      // Assuming supplier is stored in rawDataJson or we add a supplier column
      // For now, skip supplier filter
    }
    if (search) {
      conditions.push(
        or(
          ilike(schema.inventoryItems.sku, `%${search}%`),
          ilike(schema.inventoryItems.productName, `%${search}%`)
        )
      );
    }

    const whereClause = and(...conditions);

    const sortColumn = schema.inventoryItems[sortBy] || schema.inventoryItems.productName;
    const orderBy = sortOrder === "asc" ? sql`${sortColumn} ASC` : sql`${sortColumn} DESC`;

    const [items, totalResult] = await Promise.all([
      db
        .select()
        .from(schema.inventoryItems)
        .where(whereClause)
        .orderBy(orderBy)
        .limit(limit)
        .offset(offset),
      db
        .select({ count: count() })
        .from(schema.inventoryItems)
        .where(whereClause),
    ]);

    const total = totalResult[0]?.count ?? 0;

    return {
      success: true,
      data: {
        items,
        total,
        hasMore: offset + limit < total,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch inventory",
    };
  }
}

/**
 * Get a single inventory item
 */
export async function getInventoryItemAction(
  itemId: string
): Promise<ActionResult<InventoryItem>> {
  try {
    const workspaceId = await getWorkspaceId();

    const item = await db
      .select()
      .from(schema.inventoryItems)
      .where(and(eq(schema.inventoryItems.id, itemId), eq(schema.inventoryItems.workspaceId, workspaceId)))
      .limit(1);

    if (item.length === 0) {
      return { success: false, error: "Inventory item not found" };
    }

    return { success: true, data: item[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch inventory item",
    };
  }
}

/**
 * Adjust inventory quantity
 */
export async function adjustInventoryAction(
  itemId: string,
  delta: number,
  // `reason` and `reference` are part of the public API contract and are
  // recorded once the adjustment-ledger table exists (see TODO below).
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  reason: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  reference?: string
): Promise<ActionResult<InventoryItem>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const workspaceId = await getWorkspaceId();
    const hasAccess = await verifyWorkspaceAccess(session.user.id, workspaceId);
    if (!hasAccess) return { success: false, error: "Access denied" };

    const current = await db
      .select()
      .from(schema.inventoryItems)
      .where(and(eq(schema.inventoryItems.id, itemId), eq(schema.inventoryItems.workspaceId, workspaceId)))
      .limit(1);

    if (current.length === 0) {
      return { success: false, error: "Inventory item not found" };
    }

    const newQuantity = current[0].stockQuantity + delta;

    // Determine new status based on quantity
    let newStatus: typeof schema.inventoryItems.$inferSelect.status = "healthy";
    if (newQuantity <= 0) {
      newStatus = newQuantity < 0 ? "negative_stock" : "out_of_stock";
    } else if (newQuantity <= current[0].safetyStock) {
      newStatus = "low_stock";
    }

    const updated = await db
      .update(schema.inventoryItems)
      .set({
        stockQuantity: newQuantity,
        status: newStatus,
        lastUpdated: new Date(),
      })
      .where(and(eq(schema.inventoryItems.id, itemId), eq(schema.inventoryItems.workspaceId, workspaceId)))
      .returning();

    // TODO: Create inventory adjustment log entry
    // await db.insert(schema.inventoryAdjustments).values({ ... });

    if (updated.length === 0) {
      return { success: false, error: "Failed to update inventory" };
    }

    return { success: true, data: updated[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to adjust inventory",
    };
  }
}

/**
 * Get inventory statistics
 */
export async function getInventoryStatsAction(): Promise<ActionResult<{
  total: number;
  totalValue: number;
  healthy: number;
  lowStock: number;
  negativeStock: number;
  outOfStock: number;
  totalSkuCount: number;
}>> {
  try {
    const workspaceId = await getWorkspaceId();

    const [total, healthy, lowStock, negativeStock, outOfStock, totalSkuCount] = await Promise.all([
      db.select({ count: count() }).from(schema.inventoryItems).where(eq(schema.inventoryItems.workspaceId, workspaceId)),
      db.select({ count: count() }).from(schema.inventoryItems).where(and(eq(schema.inventoryItems.workspaceId, workspaceId), eq(schema.inventoryItems.status, "healthy"))),
      db.select({ count: count() }).from(schema.inventoryItems).where(and(eq(schema.inventoryItems.workspaceId, workspaceId), eq(schema.inventoryItems.status, "low_stock"))),
      db.select({ count: count() }).from(schema.inventoryItems).where(and(eq(schema.inventoryItems.workspaceId, workspaceId), eq(schema.inventoryItems.status, "negative_stock"))),
      db.select({ count: count() }).from(schema.inventoryItems).where(and(eq(schema.inventoryItems.workspaceId, workspaceId), eq(schema.inventoryItems.status, "out_of_stock"))),
      db.select({ count: count() }).from(schema.inventoryItems).where(eq(schema.inventoryItems.workspaceId, workspaceId)),
    ]);

    // Total value would need price data - for now we'll compute based on a placeholder
    // In real app, you'd join with a product pricing table
    const totalValue = 0;

    return {
      success: true,
      data: {
        total: total[0]?.count ?? 0,
        totalValue,
        healthy: healthy[0]?.count ?? 0,
        lowStock: lowStock[0]?.count ?? 0,
        negativeStock: negativeStock[0]?.count ?? 0,
        outOfStock: outOfStock[0]?.count ?? 0,
        totalSkuCount: totalSkuCount[0]?.count ?? 0,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch inventory stats",
    };
  }
}

/**
 * Get unique locations for filter dropdown
 */
export async function getInventoryLocationsAction(): Promise<ActionResult<string[]>> {
  try {
    const workspaceId = await getWorkspaceId();

    const locations = await db
      .selectDistinct({ location: schema.inventoryItems.warehouseLocation })
      .from(schema.inventoryItems)
      .where(and(eq(schema.inventoryItems.workspaceId, workspaceId), sql`${schema.inventoryItems.warehouseLocation} IS NOT NULL`));

    return {
      success: true,
      data: locations.map(l => l.location).filter(Boolean) as string[],
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch locations",
    };
  }
}