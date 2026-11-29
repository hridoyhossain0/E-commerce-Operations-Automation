"use server";

import { auth } from "@/server/auth";
import { headers } from "next/headers";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { eq, and } from "drizzle-orm";
import { getActiveWorkspaceId } from "@/server/db";

export type ActionResult<T> = { success: true; data: T } | { success: false; error: string };

export interface WorkspaceSettings {
  name: string;
  currency: string;
  timezone: string;
  // dateFormat and language not in DB yet
  dateFormat?: string;
  language?: string;
  notificationPrefs?: {
    exceptionAlerts: boolean;
    dailyDigest: boolean;
    weeklyReport: boolean;
    marketing: boolean;
  };
}

export interface UpdateSettingsInput {
  general?: Partial<WorkspaceSettings>;
  notificationPrefs?: WorkspaceSettings["notificationPrefs"];
}

async function getWorkspaceId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return getActiveWorkspaceId(session.user.id, await headers());
}

export async function getWorkspaceSettingsAction(): Promise<ActionResult<WorkspaceSettings>> {
  try {
    const workspaceId = await getWorkspaceId();

    const workspace = await db
      .select()
      .from(schema.workspaces)
      .where(eq(schema.workspaces.id, workspaceId))
      .limit(1);

    if (workspace.length === 0) {
      return { success: false, error: "Workspace not found" };
    }

    return {
      success: true,
      data: {
        name: workspace[0].name,
        currency: workspace[0].currency || "USD",
        timezone: workspace[0].timezone || "America/New_York",
        dateFormat: "MM/DD/YYYY",
        language: "en",
        notificationPrefs: workspace[0].notificationPrefs as WorkspaceSettings["notificationPrefs"],
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch settings",
    };
  }
}

export async function updateWorkspaceSettingsAction(input: UpdateSettingsInput): Promise<ActionResult<WorkspaceSettings>> {
  try {
    const workspaceId = await getWorkspaceId();

    const updateData: Partial<typeof schema.workspaces.$inferInsert> = {};

    if (input.general) {
      updateData.name = input.general.name;
      updateData.currency = input.general.currency;
      updateData.timezone = input.general.timezone;
      // dateFormat and language not in DB yet - would need migration
    }

    if (input.notificationPrefs) {
      updateData.notificationPrefs = input.notificationPrefs;
    }

    if (Object.keys(updateData).length > 0) {
      await db
        .update(schema.workspaces)
        .set(updateData)
        .where(eq(schema.workspaces.id, workspaceId));
    }

    // Return updated settings
    const updated = await getWorkspaceSettingsAction();
    return updated;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update settings",
    };
  }
}