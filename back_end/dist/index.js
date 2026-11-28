import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { auth } from "./auth/index.js";
import { db } from "./db/index.js";
import { exceptions, orders, inventoryItems } from "./db/schema.js";
import { eq } from "drizzle-orm";
const app = new Hono();
// Middleware
app.use("*", logger());
app.use("*", cors({
    origin: (origin) => origin,
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
    credentials: true,
}));
// Auth handler for Better Auth
app.on(["POST", "GET"], "/api/auth/**", (c) => {
    return auth.handler(c.req.raw);
});
// Middleware to check session
app.use("/api/*", async (c, next) => {
    if (c.req.path.startsWith("/api/auth")) {
        return next();
    }
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (!session) {
        return c.json({ error: "Unauthorized" }, 401);
    }
    c.session = session;
    await next();
});
// Routes
const api = new Hono();
// Exceptions
api.get("/exceptions", async (c) => {
    const workspaceId = c.req.query("workspaceId");
    if (!workspaceId)
        return c.json({ error: "Missing workspaceId" }, 400);
    const data = await db.select().from(exceptions).where(eq(exceptions.workspaceId, workspaceId));
    return c.json({ success: true, data });
});
api.post("/exceptions/:id/resolve", async (c) => {
    const id = c.req.param("id");
    const session = c.session;
    await db.update(exceptions)
        .set({
        status: "resolved",
        resolvedAt: new Date(),
        resolvedBy: session.user.id
    })
        .where(eq(exceptions.id, id));
    return c.json({ success: true });
});
// Orders
api.get("/orders", async (c) => {
    const workspaceId = c.req.query("workspaceId");
    if (!workspaceId)
        return c.json({ error: "Missing workspaceId" }, 400);
    const data = await db.select().from(orders).where(eq(orders.workspaceId, workspaceId));
    return c.json({ success: true, data });
});
// Inventory
api.get("/inventory", async (c) => {
    const workspaceId = c.req.query("workspaceId");
    if (!workspaceId)
        return c.json({ error: "Missing workspaceId" }, 400);
    const data = await db.select().from(inventoryItems).where(eq(inventoryItems.workspaceId, workspaceId));
    return c.json({ success: true, data });
});
app.route("/api", api);
const port = process.env.PORT || 3001;
console.log(`Server is running on port ${port}`);
export default {
    port,
    fetch: app.fetch,
};
