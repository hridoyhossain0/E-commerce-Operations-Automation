import { db } from "@/server/db";
import { orders, orderItems } from "@/server/db/schema";
import { eq, and, sql, ilike, or } from "drizzle-orm";

export async function getOrdersAction(workspaceId: string, search?: string, status?: string) {
  try {
    let query = db.select().from(orders).where(eq(orders.workspaceId, workspaceId));

    const results = await db.select().from(orders).where(eq(orders.workspaceId, workspaceId));
    
    // Filter in memory or via SQL depending on search
    let filtered = results;
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerEmail.toLowerCase().includes(q)
      );
    }
    if (status && status !== "all") {
      filtered = filtered.filter((o) => o.fulfillmentStatus === status);
    }

    return { success: true, data: filtered };
  } catch (error) {
    console.error("Failed to fetch orders:", error);
    return { success: false, error: "Failed to fetch orders" };
  }
}

export async function updateOrderAddressAction(orderId: string, newAddress: string) {
  try {
    await db
      .update(orders)
      .set({
        shippingAddress: newAddress,
        fulfillmentStatus: "processing",
      })
      .where(eq(orders.id, orderId));

    return { success: true };
  } catch (error) {
    console.error("Failed to update order address:", error);
    return { success: false, error: "Failed to update address" };
  }
}
