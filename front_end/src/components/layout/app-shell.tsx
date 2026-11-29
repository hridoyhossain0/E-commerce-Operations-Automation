"use client";

import * as React from "react";
import { useState } from "react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: React.ReactNode;
  workspaceName?: string;
  currentWorkspace?: { id: string; name: string; slug: string; role: string } | null;
  workspaces?: { id: string; name: string; slug: string; role: string }[];
  onSwitchWorkspace?: (workspaceId: string) => void;
  onCreateWorkspace?: () => void;
  onManageWorkspaces?: () => void;
  user?: { name?: string | null; email?: string; image?: string | null } | null;
  onSignOut?: () => void;
  unreadNotifications?: number;
}

export function AppShell({
  children,
  workspaceName,
  currentWorkspace,
  workspaces = [],
  onSwitchWorkspace,
  onCreateWorkspace,
  onManageWorkspaces,
  user,
  onSignOut,
  unreadNotifications = 0,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Client-only flag: `false` on the server snapshot, `true` once hydrated.
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  // Track viewport without a state-setting effect.
  const isMobile = React.useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia("(max-width: 1023px)");
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(max-width: 1023px)").matches,
    () => false
  );

  const toggleSidebar = () => {
    if (isMobile) {
      setMobileSidebarOpen(!mobileSidebarOpen);
    } else {
      setSidebarCollapsed(!sidebarCollapsed);
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[var(--surface-2)]" aria-hidden="true">
        <div className="fixed inset-0 z-40 bg-[var(--surface)] lg:hidden" />
        <aside className="fixed inset-y-0 left-0 z-40 w-64 bg-[var(--surface)] border-r border-[var(--border)] lg:translate-x-0" />
        <header className="sticky top-0 z-20 h-16 bg-[var(--surface)]/80 backdrop-blur-md border-b border-[var(--border)] lg:ml-64" />
        <main className="min-h-screen pt-16 lg:ml-64" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--surface-2)]">
      {/* Mobile Sidebar Overlay */}
      {isMobile && mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed || isMobile}
        onToggleCollapse={toggleSidebar}
        workspaceName={workspaceName}
      />

      {/* Header */}
      <Header
        onToggleSidebar={toggleSidebar}
        sidebarCollapsed={sidebarCollapsed || isMobile}
        workspaceName={workspaceName}
        currentWorkspace={currentWorkspace}
        workspaces={workspaces}
        onSwitchWorkspace={onSwitchWorkspace}
        onCreateWorkspace={onCreateWorkspace}
        onManageWorkspaces={onManageWorkspaces}
        user={user}
        onSignOut={onSignOut}
        unreadNotifications={unreadNotifications}
      />

      {/* Main Content */}
      <main
        id="main-content"
        className={cn(
          "min-h-screen pt-16 transition-all duration-200",
          "flex flex-col",
          sidebarCollapsed ? "lg:ml-16" : "lg:ml-64"
        )}
        tabIndex={-1}
      >
        <div className="flex-1 w-full max-w-[1440px] mx-auto px-6 py-6">
          {children}
        </div>

        {/* Footer */}
        <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-4 px-6">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between text-sm text-[var(--text-muted)]">
            <p>CommerceOps — E-commerce Operations Exception Center</p>
            <div className="flex items-center gap-4">
              <a href="/docs" className="hover:text-[var(--text-primary)] transition-colors">Documentation</a>
              <a href="/changelog" className="hover:text-[var(--text-primary)] transition-colors">Changelog</a>
              <a href="/privacy" className="hover:text-[var(--text-primary)] transition-colors">Privacy</a>
              <a href="/terms" className="hover:text-[var(--text-primary)] transition-colors">Terms</a>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}