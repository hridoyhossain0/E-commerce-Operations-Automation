"use server";

import { auth } from "@/server/auth";
import { headers } from "next/headers";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { getActiveWorkspaceId, verifyWorkspaceAccess, requireRole, getWorkspaceRole } from "@/server/db";
import type { Workspace, WorkspaceMember, WorkspaceRole } from "@/server/db/schema";

export type ActionResult<T> = { success: true; data: T } | { success: false; error: string };

/**
 * Get current workspace with members
 */
export async function getCurrentWorkspaceAction(): Promise<ActionResult<Workspace & { members: (WorkspaceMember & { user: { id: string; name: string | null; email: string; image: string | null } })[] }>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const workspaceId = await getActiveWorkspaceId(session.user.id, await headers());

    const [workspace, members] = await Promise.all([
      db.select().from(schema.workspaces).where(eq(schema.workspaces.id, workspaceId)).limit(1),
      db
        .select({
          id: schema.workspaceMembers.id,
          workspaceId: schema.workspaceMembers.workspaceId,
          userId: schema.workspaceMembers.userId,
          role: schema.workspaceMembers.role,
          joinedAt: schema.workspaceMembers.joinedAt,
          user: {
            id: schema.users.id,
            name: schema.users.name,
            email: schema.users.email,
            image: schema.users.image,
          },
        })
        .from(schema.workspaceMembers)
        .innerJoin(schema.users, eq(schema.workspaceMembers.userId, schema.users.id))
        .where(eq(schema.workspaceMembers.workspaceId, workspaceId)),
    ]);

    if (workspace.length === 0) {
      return { success: false, error: "Workspace not found" };
    }

    return { success: true, data: { ...workspace[0], members } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch workspace",
    };
  }
}

/**
 * Get all workspaces for current user
 */
export async function getUserWorkspacesAction(): Promise<ActionResult<Array<Workspace & { role: WorkspaceRole }>>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const memberships = await db
      .select({
        workspace: schema.workspaces,
        role: schema.workspaceMembers.role,
      })
      .from(schema.workspaceMembers)
      .innerJoin(schema.workspaces, eq(schema.workspaceMembers.workspaceId, schema.workspaces.id))
      .where(eq(schema.workspaceMembers.userId, session.user.id))
      .orderBy(desc(schema.workspaceMembers.joinedAt));

    return {
      success: true,
      data: memberships.map(m => ({ ...m.workspace, role: m.role as WorkspaceRole })),
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch workspaces",
    };
  }
}

/**
 * Create a new workspace
 */
export async function createWorkspaceAction(
  input: { name: string; slug: string }
): Promise<ActionResult<Workspace>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    // Check if slug is taken
    const existing = await db
      .select({ id: schema.workspaces.id })
      .from(schema.workspaces)
      .where(eq(schema.workspaces.slug, input.slug.toLowerCase()))
      .limit(1);

    if (existing.length > 0) {
      return { success: false, error: "Workspace slug already taken" };
    }

    // Create workspace and add user as owner in a transaction
    const workspace = await db.transaction(async (tx) => {
      const [ws] = await tx
        .insert(schema.workspaces)
        .values({
          name: input.name,
          slug: input.slug.toLowerCase(),
          ownerId: session.user.id,
        })
        .returning();

      await tx.insert(schema.workspaceMembers).values({
        workspaceId: ws.id,
        userId: session.user.id,
        role: "owner",
      });

      return ws;
    });

    return { success: true, data: workspace };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create workspace",
    };
  }
}

/**
 * Update workspace settings
 */
export async function updateWorkspaceAction(
  workspaceId: string,
  input: Partial<{ name: string; currency: string; timezone: string }>
): Promise<ActionResult<Workspace>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const userRole = await getWorkspaceRole(session.user.id, workspaceId);
    requireRole(userRole, "admin", "update workspace settings");

    const hasAccess = await verifyWorkspaceAccess(session.user.id, workspaceId);
    if (!hasAccess) return { success: false, error: "Access denied" };

    const updated = await db
      .update(schema.workspaces)
      .set(input)
      .where(eq(schema.workspaces.id, workspaceId))
      .returning();

    if (updated.length === 0) {
      return { success: false, error: "Workspace not found" };
    }

    return { success: true, data: updated[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update workspace",
    };
  }
}

/**
 * Invite a member to workspace
 */
export async function inviteMemberAction(
  workspaceId: string,
  input: { email: string; role: WorkspaceRole }
): Promise<ActionResult<WorkspaceMember>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const userRole = await getWorkspaceRole(session.user.id, workspaceId);
    requireRole(userRole, "admin", "invite members");

    // Check if user exists
    const user = await db
      .select({ id: schema.users.id, email: schema.users.email })
      .from(schema.users)
      .where(eq(schema.users.email, input.email.toLowerCase()))
      .limit(1);

    if (user.length === 0) {
      return { success: false, error: "User not found. They must sign up first." };
    }

    // Check if already a member
    const existing = await db
      .select({ id: schema.workspaceMembers.id })
      .from(schema.workspaceMembers)
      .where(and(eq(schema.workspaceMembers.workspaceId, workspaceId), eq(schema.workspaceMembers.userId, user[0].id)))
      .limit(1);

    if (existing.length > 0) {
      return { success: false, error: "User is already a member of this workspace" };
    }

    const member = await db
      .insert(schema.workspaceMembers)
      .values({
        workspaceId,
        userId: user[0].id,
        role: input.role,
      })
      .returning();

    // TODO: Send invitation email

    return { success: true, data: member[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to invite member",
    };
  }
}

/**
 * Update member role
 */
export async function updateMemberRoleAction(
  workspaceId: string,
  memberId: string,
  role: WorkspaceRole
): Promise<ActionResult<WorkspaceMember>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const userRole = await getWorkspaceRole(session.user.id, workspaceId);
    requireRole(userRole, "admin", "update member roles");

    // Can't change owner role
    const member = await db
      .select({ role: schema.workspaceMembers.role })
      .from(schema.workspaceMembers)
      .where(and(eq(schema.workspaceMembers.id, memberId), eq(schema.workspaceMembers.workspaceId, workspaceId)))
      .limit(1);

    if (member.length === 0) {
      return { success: false, error: "Member not found" };
    }

    if (member[0].role === "owner") {
      return { success: false, error: "Cannot change owner role" };
    }

    // Can't promote someone above your own role
    const hierarchy: Record<WorkspaceRole, number> = { owner: 3, admin: 2, operator: 1 };
    if (hierarchy[role] >= hierarchy[userRole!]) {
      return { success: false, error: "Cannot assign role equal or higher than your own" };
    }

    const updated = await db
      .update(schema.workspaceMembers)
      .set({ role })
      .where(and(eq(schema.workspaceMembers.id, memberId), eq(schema.workspaceMembers.workspaceId, workspaceId)))
      .returning();

    return { success: true, data: updated[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update member role",
    };
  }
}

/**
 * Remove member from workspace
 */
export async function removeMemberAction(
  workspaceId: string,
  memberId: string
): Promise<ActionResult<void>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const userRole = await getWorkspaceRole(session.user.id, workspaceId);
    requireRole(userRole, "admin", "remove members");

    const member = await db
      .select({ role: schema.workspaceMembers.role, userId: schema.workspaceMembers.userId })
      .from(schema.workspaceMembers)
      .where(and(eq(schema.workspaceMembers.id, memberId), eq(schema.workspaceMembers.workspaceId, workspaceId)))
      .limit(1);

    if (member.length === 0) {
      return { success: false, error: "Member not found" };
    }

    if (member[0].role === "owner") {
      return { success: false, error: "Cannot remove workspace owner" };
    }

    // Can't remove someone with higher or equal role
    const hierarchy: Record<WorkspaceRole, number> = { owner: 3, admin: 2, operator: 1 };
    const memberRole = member[0].role as WorkspaceRole;
    if ((hierarchy[memberRole] ?? 0) >= (hierarchy[userRole!] ?? 0)) {
      return { success: false, error: "Cannot remove member with role equal or higher than your own" };
    }

    await db
      .delete(schema.workspaceMembers)
      .where(and(eq(schema.workspaceMembers.id, memberId), eq(schema.workspaceMembers.workspaceId, workspaceId)));

    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to remove member",
    };
  }
}

/**
 * Switch active workspace (sets cookie/header)
 */
export async function switchWorkspaceAction(
  workspaceId: string
): Promise<ActionResult<{ workspaceId: string }>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const hasAccess = await verifyWorkspaceAccess(session.user.id, workspaceId);
    if (!hasAccess) return { success: false, error: "Access denied" };

    // In a real app, you'd set a cookie or update session
    // For now, just verify access and return success
    return { success: true, data: { workspaceId } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to switch workspace",
    };
  }
}

/**
 * Delete workspace (dangerous - owner only)
 */
export async function deleteWorkspaceAction(
  workspaceId: string,
  confirmationName: string
): Promise<ActionResult<void>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const workspace = await db
      .select({ name: schema.workspaces.name, ownerId: schema.workspaces.ownerId })
      .from(schema.workspaces)
      .where(eq(schema.workspaces.id, workspaceId))
      .limit(1);

    if (workspace.length === 0) {
      return { success: false, error: "Workspace not found" };
    }

    if (workspace[0].ownerId !== session.user.id) {
      return { success: false, error: "Only workspace owner can delete workspace" };
    }

    if (workspace[0].name !== confirmationName) {
      return { success: false, error: "Workspace name confirmation does not match" };
    }

    // Delete workspace (cascades to members, orders, inventory, exceptions, rules, imports)
    await db.delete(schema.workspaces).where(eq(schema.workspaces.id, workspaceId));

    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete workspace",
    };
  }
}