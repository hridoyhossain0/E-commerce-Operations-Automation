import { db } from "@/server/db";
import { workspaces, workspaceMembers, orders, orderItems, inventoryItems, exceptions, exceptionRules } from "@/server/db/schema";
import { eq } from "drizzle-orm";

export async function seedSampleData(workspaceId: string) {
  // Check if workspace already has orders
  const existingOrders = await db.select().from(orders).where(eq(orders.workspaceId, workspaceId)).limit(1);
  if (existingOrders.length > 0) {
    return { success: true, message: "Workspace already has data" };
  }

  // Create sample inventory items
  const sampleInventory = [
    { sku: "APL-BLK-S", productName: "Essential Cotton Tee (Black / S)", stockQuantity: 42, safetyStock: 10, status: "healthy", warehouseLocation: "Whse A - Rack 3" },
    { sku: "APL-BLK-M", productName: "Essential Cotton Tee (Black / M)", stockQuantity: 3, safetyStock: 15, status: "low_stock", warehouseLocation: "Whse A - Rack 3" },
    { sku: "APL-BLK-L", productName: "Essential Cotton Tee (Black / L)", stockQuantity: 0, safetyStock: 15, status: "out_of_stock", warehouseLocation: "Whse A - Rack 3" },
    { sku: "APL-WHT-M", productName: "Essential Cotton Tee (White / M)", stockQuantity: -2, safetyStock: 10, status: "negative_stock", warehouseLocation: "Whse A - Rack 4" },
    { sku: "DEN-BLU-32", productName: "Slim Fit Raw Denim Jeans (32x32)", stockQuantity: 18, safetyStock: 8, status: "healthy", warehouseLocation: "Whse B - Rack 1" },
    { sku: "DEN-BLU-34", productName: "Slim Fit Raw Denim Jeans (34x32)", stockQuantity: 4, safetyStock: 8, status: "low_stock", warehouseLocation: "Whse B - Rack 1" },
    { sku: "SHO-LEA-42", productName: "Handcrafted Leather Boots (Sz 42)", stockQuantity: 25, safetyStock: 5, status: "healthy", warehouseLocation: "Whse C - Shelf 2" },
  ];

  const insertedInventory = [];
  for (const item of sampleInventory) {
    const [inserted] = await db.insert(inventoryItems).values({
      workspaceId,
      ...item,
    }).returning();
    insertedInventory.push(inserted);

    // If low stock or negative stock, create an exception
    if (item.status === "low_stock" || item.status === "out_of_stock" || item.status === "negative_stock") {
      await db.insert(exceptions).values({
        workspaceId,
        inventoryItemId: inserted.id,
        type: item.status === "negative_stock" ? "negative_stock" : "low_stock",
        severity: item.status === "negative_stock" ? "critical" : "warning",
        status: "open",
        detailsJson: {
          currentStock: item.stockQuantity,
          safetyStock: item.safetyStock,
          sku: item.sku,
          productName: item.productName,
        },
      });
    }
  }

  // Create 15 sample orders with various exceptions
  const sampleOrders = [
    {
      orderNumber: "#10501",
      customerName: "Eleanor Vance",
      customerEmail: "eleanor.vance@example.com",
      shippingAddress: "Incomplete Address, Apt 4B (Missing Zip Code)",
      totalAmount: 14500, // $145.00
      fulfillmentStatus: "exception",
      paymentStatus: "paid",
      orderDate: new Date(Date.now() - 1000 * 60 * 60 * 5), // 5 hours ago
      exception: {
        type: "missing_address",
        severity: "critical",
        details: { reason: "Zip code missing and street number unverified by carrier API." },
      },
    },
    {
      orderNumber: "#10502",
      customerName: "Marcus Sterling",
      customerEmail: "m.sterling@enterprise.co",
      shippingAddress: "742 Evergreen Terrace, Springfield, OR 97477",
      totalAmount: 62000, // $620.00
      fulfillmentStatus: "pending",
      paymentStatus: "authorized",
      orderDate: new Date(Date.now() - 1000 * 60 * 60 * 52), // 52 hours ago (SLA breach > 48h)
      exception: {
        type: "sla_breach",
        severity: "critical",
        details: { hoursOpen: 52, thresholdHours: 48, carrier: "UPS Ground" },
      },
    },
    {
      orderNumber: "#10503",
      customerName: "Sophia Chen",
      customerEmail: "sophia.chen@gmail.com",
      shippingAddress: "1280 Lexington Ave, New York, NY 10028",
      totalAmount: 28000, // $280.00
      fulfillmentStatus: "processing",
      paymentStatus: "paid",
      orderDate: new Date(Date.now() - 1000 * 60 * 60 * 12),
      exception: {
        type: "duplicate_order",
        severity: "warning",
        details: { matchedOrderNumber: "#10502", similarityScore: 0.98, reason: "Identical items and shipping address within 2 hours." },
      },
    },
    {
      orderNumber: "#10504",
      customerName: "Liam O'Connor",
      customerEmail: "liam.oconnor@outlook.com",
      shippingAddress: "45 Ocean Drive, Miami, FL 33139",
      totalAmount: 8900, // $89.00
      fulfillmentStatus: "pending",
      paymentStatus: "pending",
      orderDate: new Date(Date.now() - 1000 * 60 * 60 * 8),
      exception: {
        type: "customer_confirmation",
        severity: "needs_info",
        details: { reason: "High-risk fraud score (84/100) from MaxMind GeoIP check." },
      },
    },
    {
      orderNumber: "#10505",
      customerName: "Amara Diallo",
      customerEmail: "amara.diallo@dakar.sn",
      shippingAddress: "Corniche Ouest, Dakar, Senegal",
      totalAmount: 34000,
      fulfillmentStatus: "exception",
      paymentStatus: "paid",
      orderDate: new Date(Date.now() - 1000 * 60 * 60 * 20),
      exception: {
        type: "missing_address",
        severity: "critical",
        details: { reason: "International shipping destination requires customs phone number and tax ID." },
      },
    },
    {
      orderNumber: "#10506",
      customerName: "Noah Zimmerman",
      customerEmail: "noah.z@zimmerman.tech",
      shippingAddress: "221B Baker St, London NW1 6XE, UK",
      totalAmount: 125000, // $1,250.00
      fulfillmentStatus: "pending",
      paymentStatus: "authorized",
      orderDate: new Date(Date.now() - 1000 * 60 * 60 * 3),
      exception: null, // Healthy order
    },
    {
      orderNumber: "#10507",
      customerName: "Emma Watson",
      customerEmail: "emma.watson@hogwarts.edu",
      shippingAddress: "4 Privet Drive, Little Whinging, Surrey",
      totalAmount: 5400,
      fulfillmentStatus: "delivered",
      paymentStatus: "refunded",
      orderDate: new Date(Date.now() - 1000 * 60 * 60 * 96),
      exception: {
        type: "unresolved_return",
        severity: "warning",
        details: { returnTracking: "RTN-998231", carrier: "FedEx", reason: "Package returned to sender by recipient." },
      },
    },
    {
      orderNumber: "#10508",
      customerName: "Jackson Vance",
      customerEmail: "jackson@vancemedia.com",
      shippingAddress: "500 Market St, San Francisco, CA 94105",
      totalAmount: 7500,
      fulfillmentStatus: "shipped",
      paymentStatus: "paid",
      orderDate: new Date(Date.now() - 1000 * 60 * 60 * 18),
      exception: null,
    },
    {
      orderNumber: "#10509",
      customerName: "Olivia Taylor",
      customerEmail: "olivia.t@taylor-design.co",
      shippingAddress: "100 King St W, Toronto, ON M5H 1A1",
      totalAmount: 41000,
      fulfillmentStatus: "pending",
      paymentStatus: "paid",
      orderDate: new Date(Date.now() - 1000 * 60 * 60 * 55),
      exception: {
        type: "sla_breach",
        severity: "critical",
        details: { hoursOpen: 55, thresholdHours: 48, carrier: "DHL Express" },
      },
    },
    {
      orderNumber: "#10510",
      customerName: "Lucas Moreau",
      customerEmail: "lucas.moreau@paris.fr",
      shippingAddress: "15 Rue de Rivoli, 75004 Paris, France",
      totalAmount: 19500,
      fulfillmentStatus: "pending",
      paymentStatus: "pending",
      orderDate: new Date(Date.now() - 1000 * 60 * 60 * 4),
      exception: {
        type: "customer_confirmation",
        severity: "needs_info",
        details: { reason: "Payment gateway flagged potential currency mismatch." },
      },
    },
  ];

  for (const ord of sampleOrders) {
    const { exception, ...orderData } = ord;
    const [insertedOrder] = await db.insert(orders).values({
      workspaceId,
      ...orderData,
    }).returning();

    // Add order item
    await db.insert(orderItems).values({
      orderId: insertedOrder.id,
      sku: "APL-BLK-M",
      name: "Essential Cotton Tee (Black / M)",
      quantity: 1,
      price: orderData.totalAmount,
    });

    if (exception) {
      await db.insert(exceptions).values({
        workspaceId,
        orderId: insertedOrder.id,
        type: exception.type,
        severity: exception.severity,
        status: "open",
        detailsJson: exception.details,
      });
    }
  }

  // Create default exception rules
  const defaultRules = [
    { name: "SLA Breach (> 48h)", conditionType: "sla_breach", thresholdValue: 48, severity: "critical", isActive: true },
    { name: "High Order Value Verification", conditionType: "order_total", thresholdValue: 50000, severity: "needs_info", isActive: true },
    { name: "Negative Stock Alert", conditionType: "stock_quantity", thresholdValue: 0, severity: "critical", isActive: true },
    { name: "Incomplete Address Check", conditionType: "address_valid", thresholdValue: 0, severity: "critical", isActive: true },
  ];

  for (const rule of defaultRules) {
    await db.insert(exceptionRules).values({
      workspaceId,
      ...rule,
    });
  }

  return { success: true, message: "Sample dataset loaded successfully (10 orders, 7 inventory items, exceptions & rules)" };
}