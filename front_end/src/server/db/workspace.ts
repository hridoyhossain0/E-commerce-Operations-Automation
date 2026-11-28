import { db } from "./index";
import * as schema from "./schema";
import { eq, and } from "drizzle-orm";

/**
 * Get the active workspace ID for the current request.
 * Checks for explicit workspace header first, then falls back to user's first workspace.
 * Throws if no workspace is found or user is not a member.
 */
export async function getActiveWorkspaceId(
  userId: string,
  headers: Headers
): Promise<string> {
  // First check for explicit workspace header (for multi-workspace support)
  const workspaceHeader = headers.get("x-workspace-id");
  if (workspaceHeader) {
    // Verify user is member of this workspace
    const membership = await db
      .select({ workspaceId: schema.workspaceMembers.workspaceId })
      .from(schema.workspaceMembers)
      .where(
        and(
          eq(schema.workspaceMembers.workspaceId, workspaceHeader),
          eq(schema.workspaceMembers.userId, userId)
        )
      )
      .limit(1);

    if (membership.length > 0) {
      return membership[0].workspaceId;
    }
    throw new Error("Access denied: Not a member of specified workspace");
  }

  // Fallback: get user's first workspace
  const membership = await db
    .select({ workspaceId: schema.workspaceMembers.workspaceId })
    .from(schema.workspaceMembers)
    .where(eq(schema.workspaceMembers.userId, userId))
    .limit(1);

  if (membership.length === 0) {
    throw new Error("No workspace found. Create or join a workspace first.");
  }

  return membership[0].workspaceId;
}

/**
 * Wrapper for Server Actions that require workspace context.
 * Ensures all queries are scoped to the user's active workspace.
 */
export async function withWorkspace<T>(
  userId: string,
  headers: Headers,
  fn: (workspaceId: string, db: typeof import("./index").db) => Promise<T>
): Promise<T> {
  const workspaceId = await getActiveWorkspaceId(userId, headers);
  return fn(workspaceId, db);
}

/**
 * Verify user has access to a specific workspace.
 */
export async function verifyWorkspaceAccess(
  userId: string,
  workspaceId: string
): Promise<boolean> {
  const membership = await db
    .select({ id: schema.workspaceMembers.id })
    .from(schema.workspaceMembers)
    .where(
      and(
        eq(schema.workspaceMembers.workspaceId, workspaceId),
        eq(schema.workspaceMembers.userId, userId)
      )
    )
    .limit(1);

  return membership.length > 0;
}

/**
 * Get user's workspace role.
 */
export async function getWorkspaceRole(
  userId: string,
  workspaceId: string
): Promise<schema.WorkspaceRole | null> {
  const membership = await db
    .select({ role: schema.workspaceMembers.role })
    .from(schema.workspaceMembers)
    .where(
      and(
        eq(schema.workspaceMembers.workspaceId, workspaceId),
        eq(schema.workspaceMembers.userId, userId)
      )
    )
    .limit(1);

  return (membership[0]?.role as schema.WorkspaceRole) ?? null;
}

/**
 * Check if user has required role (owner > admin > operator).
 */
export function hasRole(
  userRole: schema.WorkspaceRole | null,
  requiredRole: schema.WorkspaceRole
): boolean {
  if (!userRole) return false;
  const hierarchy: Record<schema.WorkspaceRole, number> = {
    owner: 3,
    admin: 2,
    operator: 1,
  };
  return hierarchy[userRole] >= hierarchy[requiredRole];
}

/**
 * Require a minimum role, throw if not met.
 */
export function requireRole(
  userRole: schema.WorkspaceRole | null,
  requiredRole: schema.WorkspaceRole,
  action: string = "perform this action"
): void {
  if (!hasRole(userRole, requiredRole)) {
    throw new Error(`Insufficient permissions: ${requiredRole} role required to ${action}`);
  }
}