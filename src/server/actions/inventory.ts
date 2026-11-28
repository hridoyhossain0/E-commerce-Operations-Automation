import { db } from "@/server/db";
import { inventoryItems } from "@/server/db/schema";
import { eq } from "drizzle-orm";

export async function getInventoryAction(workspaceId: string, status?: string) {
  try {
    const results = await db
      .select()
      .from(inventoryItems)
      .where(eq(inventoryItems.workspaceId, workspaceId));

    let filtered = results;
    if (status && status !== "all") {
      filtered = filtered.filter((i) => i.status === status);
    }

    return { success: true, data: filtered };
  } catch (error) {
    console.error("Failed to fetch inventory:", error);
    return { success: false, error: "Failed to fetch inventory ledger" };
  }
}

export async function adjustInventoryStockAction(itemId: string, newStock: number) {
  try {
    let status = "healthy";
    if (newStock < 0) status = "negative_stock";
    else if (newStock === 0) status = "out_of_stock";
    else if (newStock <= 5) status = "low_stock";

    await db
      .update(inventoryItems)
      .set({
        stockQuantity: newStock,
        status,
        lastUpdated: new Date(),
      })
      .where(eq(inventoryItems.id, itemId));

    return { success: true };
  } catch (error) {
    console.error("Failed to adjust inventory stock:", error);
    return { success: false, error: "Failed to update stock quantity" };
  }
}
