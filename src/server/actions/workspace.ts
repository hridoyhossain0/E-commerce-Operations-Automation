import { db } from "@/server/db";
import { workspaces, workspaceMembers, users } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { seedSampleData } from "@/server/db/seed";

// Server Action to initialize a new user workspace with sample data
export async function initializeWorkspaceAction(userId: string, email: string, name: string, workspaceName = "Acme Apparel") {
  try {
    // 1. Ensure user exists in our users table
    const existingUser = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (existingUser.length === 0) {
      await db.insert(users).values({
        id: userId,
        email,
        name,
        emailVerified: true,
      });
    }

    // 2. Check if user already has a workspace
    const existingMember = await db.select().from(workspaceMembers).where(eq(workspaceMembers.userId, userId)).limit(1);
    if (existingMember.length > 0) {
      return { success: true, workspaceId: existingMember[0].workspaceId };
    }

    // 3. Create workspace
    const slug = workspaceName.toLowerCase().replace(/[^a-z0-9]/g, "-") + "-" + Math.random().toString(36).slice(2, 6);
    const [workspace] = await db.insert(workspaces).values({
      name: workspaceName,
      slug,
      ownerId: userId,
      currency: "USD",
      timezone: "America/New_York",
    }).returning();

    // 4. Create workspace membership as owner
    await db.insert(workspaceMembers).values({
      workspaceId: workspace.id,
      userId,
      role: "owner",
    });

    // 5. Seed sample dataset
    await seedSampleData(workspace.id);

    return { success: true, workspaceId: workspace.id, slug: workspace.slug };
  } catch (error) {
    console.error("Failed to initialize workspace:", error);
    return { success: false, error: error instanceof Error ? error.message : "Failed to initialize workspace" };
  }
}
