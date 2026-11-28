import { auth } from "@/server/auth";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { AppShell } from "@/components/layout/app-shell";
import { Suspense } from "react";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { eq, desc } from "drizzle-orm";
import { getActiveWorkspaceId } from "@/server/db/workspace";

async function getDashboardData() {
  const headList = await headers();
  const session = await auth.api.getSession({ headers: headList });
  
  if (!session) {
    redirect("/auth/login");
  }

  try {
    // Get all workspaces for current user
    const memberships = await db
      .select({
        workspace: schema.workspaces,
        role: schema.workspaceMembers.role,
      })
      .from(schema.workspaceMembers)
      .innerJoin(schema.workspaces, eq(schema.workspaceMembers.workspaceId, schema.workspaces.id))
      .where(eq(schema.workspaceMembers.userId, session.user.id))
      .orderBy(desc(schema.workspaceMembers.joinedAt));

    if (memberships.length === 0) {
      // No workspaces - in a real app, redirect to onboarding/create workspace
      // For now, we'll return a state that allows creating one
      return {
        workspaceName: "No Workspace",
        currentWorkspace: null,
        workspaces: [],
        user: { name: session.user.name, email: session.user.email, image: session.user.image },
      };
    }

    // Identify active workspace ID (from header or first one)
    const activeWorkspaceId = await getActiveWorkspaceId(session.user.id, headList);
    const currentMembership = memberships.find(m => m.workspace.id === activeWorkspaceId) || memberships[0];

    return {
      workspaceName: currentMembership.workspace.name,
      currentWorkspace: { 
        id: currentMembership.workspace.id, 
        name: currentMembership.workspace.name, 
        slug: currentMembership.workspace.slug, 
        role: currentMembership.role 
      },
      workspaces: memberships.map(m => ({
        id: m.workspace.id,
        name: m.workspace.name,
        slug: m.workspace.slug,
        role: m.role
      })),
      user: { name: session.user.name, email: session.user.email, image: session.user.image },
    };
  } catch (error) {
    console.error("Dashboard layout data fetch error:", error);
    // Fallback if DB check fails or no workspace
    return {
      workspaceName: "Loading...",
      currentWorkspace: null,
      workspaces: [],
      user: { name: session.user.name, email: session.user.email, image: session.user.image },
    };
  }
}

function DashboardSkeleton() {
  return (
    <AppShell
      workspaceName="Loading..."
      currentWorkspace={{ id: "", name: "Loading...", slug: "loading", role: "owner" }}
      workspaces={[]}
      user={{ name: undefined, email: undefined, image: undefined }}
    >
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-pulse text-[var(--text-muted)]">Loading dashboard...</div>
      </div>
    </AppShell>
  );
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent>{children}</DashboardContent>
    </Suspense>
  );
}

async function DashboardContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const data = await getDashboardData();

  return (
    <AppShell
      workspaceName={data.workspaceName}
      currentWorkspace={data.currentWorkspace}
      workspaces={data.workspaces}
      user={data.user}
    >
      {children}
    </AppShell>
  );
}