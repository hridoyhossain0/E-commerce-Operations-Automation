"use client";

import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { ChevronDown, Building2, Plus, Settings, LogOut, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Workspace {
  id: string;
  name: string;
  slug: string;
  role: "owner" | "admin" | "operator";
}

interface WorkspaceSwitcherProps {
  currentWorkspace: Workspace | null;
  workspaces: Workspace[];
  onSwitchWorkspace: (workspaceId: string) => void;
  onCreateWorkspace: () => void;
  onManageWorkspaces: () => void;
  user?: { name?: string | null; email?: string; image?: string | null } | null;
  onSignOut: () => void;
}

export function WorkspaceSwitcher({
  currentWorkspace,
  workspaces,
  onSwitchWorkspace,
  onCreateWorkspace,
  onManageWorkspaces,
  user,
  onSignOut,
}: WorkspaceSwitcherProps) {
  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-9 gap-2 px-3 min-w-[200px] justify-between"
          aria-label="Switch workspace"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Building2 className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
            <span className="truncate text-sm font-medium text-[var(--text-primary)]">
              {currentWorkspace?.name || "Select workspace"}
            </span>
            {currentWorkspace && (
              <Badge variant="muted" size="sm" className="capitalize">
                {currentWorkspace.role}
              </Badge>
            )}
          </div>
          <ChevronDown className="h-4 w-4 text-[var(--text-muted)] flex-shrink-0" aria-hidden="true" />
        </Button>
      </DropdownMenuPrimitive.Trigger>

      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          className="z-50 min-w-[280px] bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-md)] shadow-[var(--shadow-lg)] p-1"
          sideOffset={8}
          align="end"
        >
          {/* Current User */}
          {user && (
            <div className="px-3 py-2 border-b border-[var(--border)]">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-[var(--accent-bg)] flex items-center justify-center">
                  {user.image ? (
                    // Avatar URLs come from arbitrary OAuth providers, so a
                    // static remotePatterns allow-list in next.config.ts would
                    // not cover them. Keep a plain <img> for this case.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.image} alt="" className="h-8 w-8 rounded-full" />
                  ) : (
                    <User className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                    {user.name || "User"}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] truncate">{user.email}</p>
                </div>
              </div>
            </div>
          )}

          {/* Workspace List */}
          <div className="max-h-60 overflow-y-auto">
            {workspaces.length === 0 ? (
              <div className="px-3 py-4 text-center">
                <p className="text-sm text-[var(--text-muted)] mb-2">No workspaces yet</p>
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    onCreateWorkspace();
                  }}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Create Workspace
                </Button>
              </div>
            ) : (
              <>
                {workspaces.map((workspace) => (
                  <DropdownMenuPrimitive.Item
                    key={workspace.id}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-sm)] text-sm",
                      "focus:bg-[var(--surface-3)] focus:text-[var(--text-primary)]",
                      "transition-colors",
                      currentWorkspace?.id === workspace.id
                        ? "bg-[var(--accent-bg)] text-[var(--accent)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-3)] hover:text-[var(--text-primary)]"
                    )}
                    onSelect={() => onSwitchWorkspace(workspace.id)}
                    disabled={currentWorkspace?.id === workspace.id}
                  >
                    <Building2
                      className={cn(
                        "h-4 w-4 flex-shrink-0",
                        currentWorkspace?.id === workspace.id
                          ? "text-[var(--accent)]"
                          : "text-[var(--text-muted)]"
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate flex-1 font-medium">{workspace.name}</span>
                    <Badge variant="muted" size="sm" className="capitalize flex-shrink-0">
                      {workspace.role}
                    </Badge>
                    {currentWorkspace?.id === workspace.id && (
                      <span className="text-[var(--accent)]" aria-hidden="true">✓</span>
                    )}
                  </DropdownMenuPrimitive.Item>
                ))}
                <DropdownMenuPrimitive.Separator className="my-1" />
                <DropdownMenuPrimitive.Item
                  onSelect={onCreateWorkspace}
                  className="flex items-center gap-2 px-3 py-2.5 text-sm text-[var(--accent)] hover:bg-[var(--accent-bg)] rounded-[var(--radius-sm)]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create new workspace
                </DropdownMenuPrimitive.Item>
                <DropdownMenuPrimitive.Item
                  onSelect={onManageWorkspaces}
                  className="flex items-center gap-2 px-3 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-3)] rounded-[var(--radius-sm)]"
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  Manage workspaces
                </DropdownMenuPrimitive.Item>
              </>
            )}
          </div>

          <DropdownMenuPrimitive.Separator className="my-1" />

          {/* Sign Out */}
          <DropdownMenuPrimitive.Item
            onSelect={onSignOut}
            className="flex items-center gap-2 px-3 py-2.5 text-sm text-[var(--critical)] hover:bg-[var(--critical-bg)] rounded-[var(--radius-sm)]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </DropdownMenuPrimitive.Item>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}