import { auth } from "@/server/auth";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { AppShell } from "@/components/layout/app-shell";
import { Suspense } from "react";

async function getDashboardData() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/auth/login");
  }

  // Get the first workspace the user belongs to
  // In a real app, we'd get this from a session cookie or workspace context
  const workspaceId = session.user.id; // placeholder - we need workspace logic

  return {
    workspaceName: "Acme Apparel",
    currentWorkspace: { id: workspaceId, name: "Acme Apparel", slug: "acme-apparel", role: "owner" },
    workspaces: [{ id: workspaceId, name: "Acme Apparel", slug: "acme-apparel", role: "owner" }],
    user: { name: session.user.name, email: session.user.email, image: session.user.image },
  };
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