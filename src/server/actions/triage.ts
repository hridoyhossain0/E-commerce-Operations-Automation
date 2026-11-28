import { db } from "@/server/db";
import { exceptions, orders, inventoryItems, users } from "@/server/db/schema";
import { eq, and, sql } from "drizzle-orm";

export async function getExceptionsAction(workspaceId: string, severity?: string, status = "open") {
  try {
    let query = db
      .select({
        id: exceptions.id,
        workspaceId: exceptions.workspaceId,
        type: exceptions.type,
        severity: exceptions.severity,
        status: exceptions.status,
        createdAt: exceptions.createdAt,
        detailsJson: exceptions.detailsJson,
        orderId: exceptions.orderId,
        inventoryItemId: exceptions.inventoryItemId,
        orderNumber: orders.orderNumber,
        customerName: orders.customerName,
        customerEmail: orders.customerEmail,
        totalAmount: orders.totalAmount,
        fulfillmentStatus: orders.fulfillmentStatus,
        productName: inventoryItems.productName,
        sku: inventoryItems.sku,
        stockQuantity: inventoryItems.stockQuantity,
      })
      .from(exceptions)
      .leftJoin(orders, eq(exceptions.orderId, orders.id))
      .leftJoin(inventoryItems, eq(exceptions.inventoryItemId, inventoryItems.id))
      .where(
        severity
          ? and(
              eq(exceptions.workspaceId, workspaceId),
              eq(exceptions.status, status),
              eq(exceptions.severity, severity)
            )
          : and(
              eq(exceptions.workspaceId, workspaceId),
              eq(exceptions.status, status)
            )
      );

    const results = await query;
    return { success: true, data: results };
  } catch (error) {
    console.error("Failed to fetch exceptions:", error);
    return { success: false, error: "Failed to fetch exceptions" };
  }
}

export async function resolveExceptionAction(exceptionId: string, userId?: string) {
  try {
    await db
      .update(exceptions)
      .set({
        status: "resolved",
        resolvedAt: new Date(),
        resolvedBy: userId || null,
      })
      .where(eq(exceptions.id, exceptionId));

    return { success: true };
  } catch (error) {
    console.error("Failed to resolve exception:", error);
    return { success: false, error: "Failed to resolve exception" };
  }
}

export async function ignoreExceptionAction(exceptionId: string) {
  try {
    await db
      .update(exceptions)
      .set({
        status: "ignored",
      })
      .where(eq(exceptions.id, exceptionId));

    return { success: true };
  } catch (error) {
    console.error("Failed to ignore exception:", error);
    return { success: false, error: "Failed to ignore exception" };
  }
}

export async function bulkResolveExceptionsAction(exceptionIds: string[], userId?: string) {
  try {
    for (const id of exceptionIds) {
      await db
        .update(exceptions)
        .set({
          status: "resolved",
          resolvedAt: new Date(),
          resolvedBy: userId || null,
        })
        .where(eq(exceptions.id, id));
    }
    return { success: true };
  } catch (error) {
    console.error("Failed to bulk resolve exceptions:", error);
    return { success: false, error: "Failed to bulk resolve exceptions" };
  }
}
