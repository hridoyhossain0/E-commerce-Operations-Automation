"use server";

import { auth } from "@/server/auth";
import { headers } from "next/headers";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { eq, and, desc, or, ilike, count, sql, type SQL } from "drizzle-orm";
import { getActiveWorkspaceId, requireRole } from "@/server/db";
import type { ExceptionRule, WorkspaceRole } from "@/server/db/schema";

export type ActionResult<T> = { success: true; data: T } | { success: false; error: string };

export interface RuleFilters {
  isActive?: boolean;
  severity?: string[];
  search?: string;
  limit?: number;
  offset?: number;
}

export interface PaginatedRules {
  rules: ExceptionRule[];
  total: number;
  hasMore: boolean;
}

async function getWorkspaceId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return getActiveWorkspaceId(session.user.id, await headers());
}

async function getUserRole(): Promise<WorkspaceRole | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const workspaceId = await getWorkspaceId();
  const role = await db
    .select({ role: schema.workspaceMembers.role })
    .from(schema.workspaceMembers)
    .where(and(eq(schema.workspaceMembers.workspaceId, workspaceId), eq(schema.workspaceMembers.userId, session.user.id)))
    .limit(1);
  return (role[0]?.role as WorkspaceRole) ?? null;
}

/**
 * Get rules for the current workspace
 */
export async function getRulesAction(
  filters: RuleFilters = {}
): Promise<ActionResult<PaginatedRules>> {
  try {
    const workspaceId = await getWorkspaceId();

    const { isActive, severity, search, limit = 50, offset = 0 } = filters;

    const conditions: (SQL | undefined)[] = [eq(schema.exceptionRules.workspaceId, workspaceId)];

    if (isActive !== undefined) {
      conditions.push(eq(schema.exceptionRules.isActive, isActive));
    }
    if (severity && severity.length > 0) {
      conditions.push(or(...severity.map(s => eq(schema.exceptionRules.severity, s))));
    }
    if (search) {
      conditions.push(
        or(
          ilike(schema.exceptionRules.name, `%${search}%`),
          ilike(schema.exceptionRules.conditionType, `%${search}%`)
        )
      );
    }

    const whereClause = and(...conditions);

    const [rules, totalResult] = await Promise.all([
      db
        .select()
        .from(schema.exceptionRules)
        .where(whereClause)
        .orderBy(desc(schema.exceptionRules.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: count() })
        .from(schema.exceptionRules)
        .where(whereClause),
    ]);

    const total = totalResult[0]?.count ?? 0;

    return {
      success: true,
      data: {
        rules,
        total,
        hasMore: offset + limit < total,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch rules",
    };
  }
}

/**
 * Get a single rule by ID
 */
export async function getRuleAction(
  ruleId: string
): Promise<ActionResult<ExceptionRule>> {
  try {
    const workspaceId = await getWorkspaceId();

    const rule = await db
      .select()
      .from(schema.exceptionRules)
      .where(and(eq(schema.exceptionRules.id, ruleId), eq(schema.exceptionRules.workspaceId, workspaceId)))
      .limit(1);

    if (rule.length === 0) {
      return { success: false, error: "Rule not found" };
    }

    return { success: true, data: rule[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch rule",
    };
  }
}

/**
 * Create a new rule
 */
export async function createRuleAction(
  input: {
    name: string;
    description?: string;
    conditionType: string;
    thresholdValue?: number;
    configJson?: Record<string, unknown>;
    severity: string;
    isActive?: boolean;
  }
): Promise<ActionResult<ExceptionRule>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const workspaceId = await getWorkspaceId();
    const userRole = await getUserRole();
    requireRole(userRole, "admin", "create rules");

    const created = await db
      .insert(schema.exceptionRules)
      .values({
        workspaceId,
        name: input.name,
        conditionType: input.conditionType,
        thresholdValue: input.thresholdValue,
        severity: input.severity,
        isActive: input.isActive ?? true,
        createdBy: session.user.id,
      })
      .returning();

    return { success: true, data: created[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create rule",
    };
  }
}

/**
 * Update a rule
 */
export async function updateRuleAction(
  ruleId: string,
  input: Partial<{
    name: string;
    description: string;
    conditionType: string;
    thresholdValue: number;
    configJson: Record<string, unknown>;
    severity: string;
    isActive: boolean;
  }>
): Promise<ActionResult<ExceptionRule>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const workspaceId = await getWorkspaceId();
    const userRole = await getUserRole();
    requireRole(userRole, "admin", "update rules");

    const updated = await db
      .update(schema.exceptionRules)
      .set(input)
      .where(and(eq(schema.exceptionRules.id, ruleId), eq(schema.exceptionRules.workspaceId, workspaceId)))
      .returning();

    if (updated.length === 0) {
      return { success: false, error: "Rule not found" };
    }

    return { success: true, data: updated[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update rule",
    };
  }
}

/**
 * Toggle rule active status
 */
export async function toggleRuleAction(
  ruleId: string
): Promise<ActionResult<ExceptionRule>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const workspaceId = await getWorkspaceId();
    const userRole = await getUserRole();
    requireRole(userRole, "admin", "toggle rules");

    const current = await db
      .select({ isActive: schema.exceptionRules.isActive })
      .from(schema.exceptionRules)
      .where(and(eq(schema.exceptionRules.id, ruleId), eq(schema.exceptionRules.workspaceId, workspaceId)))
      .limit(1);

    if (current.length === 0) {
      return { success: false, error: "Rule not found" };
    }

    const updated = await db
      .update(schema.exceptionRules)
      .set({ isActive: !current[0].isActive })
      .where(and(eq(schema.exceptionRules.id, ruleId), eq(schema.exceptionRules.workspaceId, workspaceId)))
      .returning();

    return { success: true, data: updated[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to toggle rule",
    };
  }
}

/**
 * Delete a rule
 */
export async function deleteRuleAction(
  ruleId: string
): Promise<ActionResult<void>> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { success: false, error: "Unauthorized" };

    const workspaceId = await getWorkspaceId();
    const userRole = await getUserRole();
    requireRole(userRole, "admin", "delete rules");

    const deleted = await db
      .delete(schema.exceptionRules)
      .where(and(eq(schema.exceptionRules.id, ruleId), eq(schema.exceptionRules.workspaceId, workspaceId)))
      .returning({ id: schema.exceptionRules.id });

    if (deleted.length === 0) {
      return { success: false, error: "Rule not found" };
    }

    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete rule",
    };
  }
}

/**
 * Test a rule (dry run)
 */
export async function testRuleAction(
  ruleId: string
): Promise<ActionResult<{ matchedCount: number; sampleMatches: Array<{ id: string; type: string }> }>> {
  try {
    const workspaceId = await getWorkspaceId();

    const rule = await db
      .select()
      .from(schema.exceptionRules)
      .where(and(eq(schema.exceptionRules.id, ruleId), eq(schema.exceptionRules.workspaceId, workspaceId)))
      .limit(1);

    if (rule.length === 0) {
      return { success: false, error: "Rule not found" };
    }

    const r = rule[0];

    // This is a simplified test - in reality you'd evaluate the rule condition
    // against actual data. For now, return mock results based on condition type.
    let matchedCount = 0;
    const sampleMatches: Array<{ id: string; type: string }> = [];

    switch (r.conditionType) {
      case "threshold":
        // Count exceptions matching threshold
        if (r.thresholdValue) {
          const countResult = await db
            .select({ count: count() })
            .from(schema.exceptions)
            .where(and(
              eq(schema.exceptions.workspaceId, workspaceId),
              sql`(${schema.exceptions.detailsJson}->>'value')::int >= ${r.thresholdValue}`
            ));
          matchedCount = countResult[0]?.count ?? 0;
        }
        break;
      case "pattern":
        // Pattern matching would go here
        break;
      case "missing-field":
        // Missing field check would go here
        break;
      case "cross-ref":
        // Cross-reference check would go here
        break;
    }

    return { success: true, data: { matchedCount, sampleMatches } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to test rule",
    };
  }
}