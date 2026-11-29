"use server";

import { auth } from "@/server/auth";
import { headers } from "next/headers";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { eq, and, or, ilike, count, sql, type SQL } from "drizzle-orm";
import { getActiveWorkspaceId } from "@/server/db";
import type { Order, OrderItem } from "@/server/db/schema";

export type ActionResult<T> = { success: true; data: T } | { success: false; error: string };

export interface OrderFilters {
  status?: string[];
  fulfillmentStatus?: string[];
  paymentStatus?: string[];
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
  limit?: number;
  offset?: number;
  sortBy?: "orderDate" | "totalAmount" | "createdAt" | "customerName";
  sortOrder?: "asc" | "desc";
}

export interface PaginatedOrders {
  orders: (Order & { itemCount: number })[];
  total: number;
  hasMore: boolean;
}

async function getWorkspaceId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return getActiveWorkspaceId(session.user.id, await headers());
}

/**
 * Get orders for the current workspace with filters and pagination
 */
export async function getOrdersAction(
  filters: OrderFilters = {}
): Promise<ActionResult<PaginatedOrders>> {
  try {
    const workspaceId = await getWorkspaceId();

    const {
      status,
      fulfillmentStatus,
      paymentStatus,
      search,
      dateFrom,
      dateTo,
      limit = 25,
      offset = 0,
      sortBy = "orderDate",
      sortOrder = "desc",
    } = filters;

    const conditions: (SQL | undefined)[] = [eq(schema.orders.workspaceId, workspaceId)];

    if (status && status.length > 0) {
      conditions.push(or(...status.map(s => eq(schema.orders.fulfillmentStatus, s))));
    }
    if (fulfillmentStatus && fulfillmentStatus.length > 0) {
      conditions.push(or(...fulfillmentStatus.map(s => eq(schema.orders.fulfillmentStatus, s))));
    }
    if (paymentStatus && paymentStatus.length > 0) {
      conditions.push(or(...paymentStatus.map(s => eq(schema.orders.paymentStatus, s))));
    }
    if (search) {
      conditions.push(
        or(
          ilike(schema.orders.orderNumber, `%${search}%`),
          ilike(schema.orders.customerName, `%${search}%`),
          ilike(schema.orders.customerEmail, `%${search}%`)
        )
      );
    }
    if (dateFrom) {
      conditions.push(sql`${schema.orders.orderDate} >= ${dateFrom.toISOString()}`);
    }
    if (dateTo) {
      conditions.push(sql`${schema.orders.orderDate} <= ${dateTo.toISOString()}`);
    }

    const whereClause = and(...conditions);

    const sortColumn = schema.orders[sortBy] || schema.orders.orderDate;
    const orderBy = sortOrder === "asc" ? sql`${sortColumn} ASC` : sql`${sortColumn} DESC`;

    const [ordersData, totalResult, itemCounts] = await Promise.all([
      db
        .select()
        .from(schema.orders)
        .where(whereClause)
        .orderBy(orderBy)
        .limit(limit)
        .offset(offset),
      db
        .select({ count: count() })
        .from(schema.orders)
        .where(whereClause),
      db
        .select({
          orderId: schema.orderItems.orderId,
          count: count(),
        })
        .from(schema.orderItems)
        .where(
          sql`${schema.orderItems.orderId} IN (${sql`SELECT id FROM ${schema.orders} WHERE ${whereClause}`})`
        )
        .groupBy(schema.orderItems.orderId),
    ]);

    const total = totalResult[0]?.count ?? 0;
    const itemCountMap = new Map(itemCounts.map(ic => [ic.orderId, ic.count]));

    const ordersWithCounts = ordersData.map(order => ({
      ...order,
      itemCount: itemCountMap.get(order.id) ?? 0,
    }));

    return {
      success: true,
      data: {
        orders: ordersWithCounts,
        total,
        hasMore: offset + limit < total,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch orders",
    };
  }
}

/**
 * Get a single order with its items
 */
export async function getOrderAction(
  orderId: string
): Promise<ActionResult<Order & { items: OrderItem[] }>> {
  try {
    const workspaceId = await getWorkspaceId();

    const [order, items] = await Promise.all([
      db
        .select()
        .from(schema.orders)
        .where(and(eq(schema.orders.id, orderId), eq(schema.orders.workspaceId, workspaceId)))
        .limit(1),
      db
        .select()
        .from(schema.orderItems)
        .where(eq(schema.orderItems.orderId, orderId)),
    ]);

    if (order.length === 0) {
      return { success: false, error: "Order not found" };
    }

    return { success: true, data: { ...order[0], items } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch order",
    };
  }
}

/**
 * Get order statistics
 */
export async function getOrderStatsAction(): Promise<ActionResult<{
  total: number;
  totalValue: number;
  pending: number;
  processing: number;
  shipped: number;
  delivered: number;
  exceptions: number;
}>> {
  try {
    const workspaceId = await getWorkspaceId();

    const [total, totalValue, pending, processing, shipped, delivered, exceptions] = await Promise.all([
      db.select({ count: count() }).from(schema.orders).where(eq(schema.orders.workspaceId, workspaceId)),
      db.select({ sum: sql<number>`SUM(${schema.orders.totalAmount})` }).from(schema.orders).where(eq(schema.orders.workspaceId, workspaceId)),
      db.select({ count: count() }).from(schema.orders).where(and(eq(schema.orders.workspaceId, workspaceId), eq(schema.orders.fulfillmentStatus, "pending"))),
      db.select({ count: count() }).from(schema.orders).where(and(eq(schema.orders.workspaceId, workspaceId), eq(schema.orders.fulfillmentStatus, "processing"))),
      db.select({ count: count() }).from(schema.orders).where(and(eq(schema.orders.workspaceId, workspaceId), eq(schema.orders.fulfillmentStatus, "shipped"))),
      db.select({ count: count() }).from(schema.orders).where(and(eq(schema.orders.workspaceId, workspaceId), eq(schema.orders.fulfillmentStatus, "delivered"))),
      db.select({ count: count() }).from(schema.orders).where(and(eq(schema.orders.workspaceId, workspaceId), eq(schema.orders.fulfillmentStatus, "exception"))),
    ]);

    return {
      success: true,
      data: {
        total: total[0]?.count ?? 0,
        totalValue: totalValue[0]?.sum ?? 0,
        pending: pending[0]?.count ?? 0,
        processing: processing[0]?.count ?? 0,
        shipped: shipped[0]?.count ?? 0,
        delivered: delivered[0]?.count ?? 0,
        exceptions: exceptions[0]?.count ?? 0,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch order stats",
    };
  }
}