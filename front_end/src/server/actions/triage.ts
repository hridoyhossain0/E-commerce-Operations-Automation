"use server";

import { auth } from "@/server/auth";
import { headers } from "next/headers";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { eq, and, desc, or, ilike, count, sql, type SQL } from "drizzle-orm";
import { verifyWorkspaceAccess, getActiveWorkspaceId } from "@/server/db";
import type { Exception, ExceptionSeverity, ExceptionStatus, ExceptionType } from "@/server/db/schema";

export type ActionResult<T> = { success: true; data: T } | { success: false; error: string };

export interface ExceptionFilters {
  severity?: ExceptionSeverity[];
  status?: ExceptionStatus[];
  type?: ExceptionType[];
  search?: string;
  limit?: number;
  offset?: number;
}

export interface PaginatedExceptions {
  exceptions: Exception[];
  total: number;
  hasMore: boolean;
}

async function getWorkspaceId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return getActiveWorkspaceId(session.user.id, await headers());
}

/**
 * Get exceptions for the current workspace with filters and pagination
 */
export async function getExceptionsAction(
  filters: ExceptionFilters = {}
): Promise<ActionResult<PaginatedExceptions>> {
  try {
    const workspaceId = await getWorkspaceId();
    
    const { severity, status, type, search, limit = 50, offset = 0 } = filters;

    const conditions: (SQL | undefined)[] = [eq(schema.exceptions.workspaceId, workspaceId)];

    if (severity && severity.length > 0) {
      conditions.push(or(...severity.map(s => eq(schema.exceptions.severity, s))));
    }
    if (status && status.length > 0) {
      conditions.push(or(...status.map(s => eq(schema.exceptions.status, s))));
    }
    if (type && type.length > 0) {
      conditions.push(or(...type.map(t => eq(schema.exceptions.type, t))));
    }
    if (search) {
      conditions.push(
        or(
          ilike(schema.exceptions.id, `%${search}%`),
          sql`${schema.exceptions.detailsJson}::text ILIKE ${`%${search}%`}`
        )
      );
    }

    const whereClause = and(...conditions);

    const [exceptions, totalResult] = await Promise.all([
      db
        .select()
        .from(schema.exceptions)
        .where(whereClause)
        .orderBy(desc(schema.exceptions.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: count() })
        .from(schema.exceptions)
        .where(whereClause),
    ]);

    const total = totalResult[0]?.count ?? 0;

    return {
      success: true,
      data: {
        exceptions,
        total,
        hasMore: offset + limit < total,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch exceptions",
    };
  }
}

/**
 * Get a single exception by ID
 */
export async function getExceptionAction(
  exceptionId: string
): Promise<ActionResult<Exception>> {
  try {
    const workspaceId = await getWorkspaceId();

    const exception = await db
      .select()
      .from(schema.exceptions)
      .where(and(eq(schema.exceptions.id, exceptionId), eq(schema.exceptions.workspaceId, workspaceId)))
      .limit(1);

    if (exception.length === 0) {
      return { success: false, error: "Exception not found" };
    }

    return { success: true, data: exception[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch exception",
    };
  }
}

/**
 * Resolve an exception
 */
export async function resolveExceptionAction(
  exceptionId: string,
  note?: string
): Promise<ActionResult<Exception>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const workspaceId = await getWorkspaceId();

    const hasAccess = await verifyWorkspaceAccess(session.user.id, workspaceId);
    if (!hasAccess) return { success: false, error: "Access denied" };

    const updated = await db
      .update(schema.exceptions)
      .set({
        status: "resolved",
        resolvedAt: new Date(),
        resolvedBy: session.user.id,
        detailsJson: sql`jsonb_set(${schema.exceptions.detailsJson}, '{resolutionNote}', ${JSON.stringify(note ?? "")})`,
      })
      .where(and(eq(schema.exceptions.id, exceptionId), eq(schema.exceptions.workspaceId, workspaceId)))
      .returning();

    if (updated.length === 0) {
      return { success: false, error: "Exception not found" };
    }

    return { success: true, data: updated[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to resolve exception",
    };
  }
}

/**
 * Snooze an exception (set status to ignored with snooze metadata)
 */
export async function snoozeExceptionAction(
  exceptionId: string,
  durationHours: number = 24
): Promise<ActionResult<Exception>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const workspaceId = await getWorkspaceId();
    const snoozeUntil = new Date(Date.now() + durationHours * 60 * 60 * 1000);

    const updated = await db
      .update(schema.exceptions)
      .set({
        status: "ignored",
        detailsJson: sql`jsonb_set(${schema.exceptions.detailsJson}, '{snoozedUntil}', ${JSON.stringify(snoozeUntil.toISOString())}, true)`,
      })
      .where(and(eq(schema.exceptions.id, exceptionId), eq(schema.exceptions.workspaceId, workspaceId)))
      .returning();

    if (updated.length === 0) {
      return { success: false, error: "Exception not found" };
    }

    return { success: true, data: updated[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to snooze exception",
    };
  }
}

/**
 * Assign an exception to a user
 */
export async function assignExceptionAction(
  exceptionId: string,
  assigneeId: string
): Promise<ActionResult<Exception>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const workspaceId = await getWorkspaceId();
    const hasAccess = await verifyWorkspaceAccess(session.user.id, workspaceId);
    if (!hasAccess) return { success: false, error: "Access denied" };

    // Verify assignee is a workspace member
    const assigneeMember = await db
      .select({ id: schema.workspaceMembers.id })
      .from(schema.workspaceMembers)
      .where(and(eq(schema.workspaceMembers.workspaceId, workspaceId), eq(schema.workspaceMembers.userId, assigneeId)))
      .limit(1);

    if (assigneeMember.length === 0) {
      return { success: false, error: "Assignee is not a member of this workspace" };
    }

    const updated = await db
      .update(schema.exceptions)
      .set({
        detailsJson: sql`jsonb_set(${schema.exceptions.detailsJson}, '{assigneeId}', ${JSON.stringify(assigneeId)}, true)`,
      })
      .where(and(eq(schema.exceptions.id, exceptionId), eq(schema.exceptions.workspaceId, workspaceId)))
      .returning();

    if (updated.length === 0) {
      return { success: false, error: "Exception not found" };
    }

    return { success: true, data: updated[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to assign exception",
    };
  }
}

/**
 * Get exception statistics for dashboard
 */
export async function getExceptionStatsAction(): Promise<ActionResult<{
  total: number;
  critical: number;
  warning: number;
  needsInfo: number;
  resolvedToday: number;
}>> {
  try {
    const workspaceId = await getWorkspaceId();

    const [total, critical, warning, needsInfo, resolvedToday] = await Promise.all([
      db.select({ count: count() }).from(schema.exceptions).where(eq(schema.exceptions.workspaceId, workspaceId)),
      db.select({ count: count() }).from(schema.exceptions).where(and(eq(schema.exceptions.workspaceId, workspaceId), eq(schema.exceptions.severity, "critical"))),
      db.select({ count: count() }).from(schema.exceptions).where(and(eq(schema.exceptions.workspaceId, workspaceId), eq(schema.exceptions.severity, "warning"))),
      db.select({ count: count() }).from(schema.exceptions).where(and(eq(schema.exceptions.workspaceId, workspaceId), eq(schema.exceptions.severity, "needs_info"))),
      db.select({ count: count() }).from(schema.exceptions).where(and(eq(schema.exceptions.workspaceId, workspaceId), eq(schema.exceptions.status, "resolved"), sql`${schema.exceptions.resolvedAt} >= CURRENT_DATE`)),
    ]);

    return {
      success: true,
      data: {
        total: total[0]?.count ?? 0,
        critical: critical[0]?.count ?? 0,
        warning: warning[0]?.count ?? 0,
        needsInfo: needsInfo[0]?.count ?? 0,
        resolvedToday: resolvedToday[0]?.count ?? 0,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch exception stats",
    };
  }
}