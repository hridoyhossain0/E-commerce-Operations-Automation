"use client";

import * as React from "react";
import { Search, Bell, HelpCircle, Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WorkspaceSwitcher } from "./workspace-switcher";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";

interface HeaderProps {
  onToggleSidebar?: () => void;
  sidebarCollapsed?: boolean;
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

export function Header({
  onToggleSidebar,
  sidebarCollapsed = false,
  currentWorkspace,
  workspaces = [],
  onSwitchWorkspace,
  onCreateWorkspace,
  onManageWorkspaces,
  user,
  onSignOut,
  unreadNotifications = 0,
}: HeaderProps) {
  const { setTheme, resolvedTheme } = useTheme();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [showSearch, setShowSearch] = React.useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navigate to search results or filter current page
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-30 h-16 border-b border-[var(--border)] bg-[var(--surface)]",
        "flex items-center gap-4 px-4",
        "transition-all duration-200",
        sidebarCollapsed ? "left-16" : "left-64"
      )}
      role="banner"
    >
      {/* Mobile Menu Toggle */}
      <Button
        variant="ghost"
        size="sm"
        className="lg:hidden h-9 w-9"
        onClick={onToggleSidebar}
        aria-label="Toggle menu"
        aria-expanded={!sidebarCollapsed}
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </Button>

      {/* Search */}
      <div className={cn("flex-1 max-w-md lg:max-w-lg", showSearch && "max-w-xl")}>
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
          <Input
            type="search"
            placeholder="Search orders, inventory, exceptions... (⌘K)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setShowSearch(true)}
            onBlur={() => setTimeout(() => setShowSearch(false), 200)}
            className="pl-9 h-9 text-sm"
            aria-label="Search"
            autoComplete="off"
          />
          {searchQuery && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </Button>
          )}
        </form>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="h-9 w-9"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={resolvedTheme === "dark" ? "Light mode" : "Dark mode"}
        >
          {resolvedTheme === "dark" ? (
            <Sun className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Moon className="h-5 w-5" aria-hidden="true" />
          )}
        </Button>

        {/* Notifications */}
        <Button
          variant="ghost"
          size="sm"
          className="h-9 w-9 relative"
          aria-label={unreadNotifications > 0 ? `${unreadNotifications} unread notifications` : "Notifications"}
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unreadNotifications > 0 && (
            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-[var(--critical)] text-[var(--critical-text)] text-[10px] font-medium flex items-center justify-center">
              {unreadNotifications > 9 ? "9+" : unreadNotifications}
            </span>
          )}
        </Button>

        {/* Help */}
        <Button
          variant="ghost"
          size="sm"
          className="h-9 w-9 lg:hidden"
          aria-label="Help"
        >
          <HelpCircle className="h-5 w-5" aria-hidden="true" />
        </Button>

        {/* Workspace Switcher */}
        {currentWorkspace && (
          <WorkspaceSwitcher
            currentWorkspace={
              currentWorkspace
                ? {
                    ...currentWorkspace,
                    role: (currentWorkspace.role || "operator") as "owner" | "admin" | "operator",
                  }
                : null
            }
            workspaces={workspaces.map((w) => ({
              ...w,
              role: (w.role || "operator") as "owner" | "admin" | "operator",
            }))}
            onSwitchWorkspace={onSwitchWorkspace || (() => {})}
            onCreateWorkspace={onCreateWorkspace || (() => {})}
            onManageWorkspaces={onManageWorkspaces || (() => {})}
            user={user}
            onSignOut={onSignOut || (() => {})}
          />
        )}
      </div>
    </header>
  );
}