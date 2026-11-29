"use server";

import { auth } from "@/server/auth";
import { headers } from "next/headers";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { eq, and, desc, count, sql } from "drizzle-orm";
import { getActiveWorkspaceId } from "@/server/db";

export type ActionResult<T> = { success: true; data: T } | { success: false; error: string };

export interface AnalyticsFilters {
  period?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface AnalyticsData {
  label: string;
  value: number;
}

export interface PaginatedAnalytics {
  data: AnalyticsData[];
  total: number;
}

async function getWorkspaceId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return getActiveWorkspaceId(session.user.id, await headers());
}

export async function getAnalyticsAction(
  period: string = "30d",
  search: string = ""
): Promise<ActionResult<PaginatedAnalytics>> {
  try {
    const workspaceId = await getWorkspaceId();

    // Compute date range based on period
    const now = new Date();
    let startDate: Date;
    switch (period) {
      case "90d":
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case "1y":
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      case "30d":
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const conditions: (string | undefined)[] = [
      `workspace_id = '${workspaceId}'`,
    ];

    if (search) {
      conditions.push(`lower(id::text) LIKE '%${search.toLowerCase()}%'` );
    }

    // Query exceptions grouped by type for top offenders
    const exceptionsData = await db
      .select({
        type: schema.exceptions.type,
        count: count(),
      })
      .from(schema.exceptions)
      .where(
        and(
          eq(schema.exceptions.workspaceId, workspaceId),
          desc(schema.exceptions.createdAt),
          sql`${schema.exceptions.createdAt} >= ${startDate.toISOString()}`
        )
      )
      .groupBy(schema.exceptions.type)
      .orderBy(desc(count()))
      .limit(10);

    const data: AnalyticsData[] = exceptionsData.map((row) => ({
      label: row.type,
      value: Number(row.count) || 0,
    }));

    const total = data.length;

    return {
      success: true,
      data: {
        data,
        total,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch analytics",
    };
  }
}