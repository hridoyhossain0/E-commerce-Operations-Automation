"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Box,
  Upload,
  Settings,
  BarChart,
  BookOpen,
  AlertCircle,
  AlertTriangle,
  Info,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  badgeVariant?: "critical" | "warning" | "info";
  children?: NavItem[];
}

const NAV_ITEMS: NavItem[] = [
  { href: "/inbox", label: "Exception Inbox", icon: LayoutDashboard, badge: "3", badgeVariant: "critical" },
  { href: "/orders", label: "All Orders", icon: Package },
  { href: "/inventory", label: "Inventory", icon: Box, badge: "2", badgeVariant: "warning" },
  { href: "/import", label: "CSV Import", icon: Upload },
  { href: "/rules", label: "Rules Engine", icon: Settings },
  { href: "/analytics", label: "Analytics", icon: BarChart },
  { href: "/playbook", label: "Playbook", icon: BookOpen },
];

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  workspaceName?: string;
}

export function Sidebar({ collapsed = false, onToggleCollapse, workspaceName }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-full border-r border-[var(--border)] bg-[var(--surface-2)]",
        "transition-all duration-200 ease-in-out",
        "flex flex-col",
        collapsed ? "w-16" : "w-64"
      )}
      aria-label="Main navigation"
    >
      {/* Workspace Header */}
      <div className={cn("flex items-center justify-between h-16 px-3 border-b border-[var(--border)]", collapsed && "justify-center")}>
        {!collapsed && (
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="h-8 w-8 rounded-[var(--radius-md)] bg-[var(--accent)] flex items-center justify-center flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                CommerceOps
              </h1>
              {workspaceName && (
                <p className="text-xs text-[var(--text-muted)] truncate">{workspaceName}</p>
              )}
            </div>
          </div>
        )}
        {collapsed && (
          <div className="h-8 w-8 rounded-[var(--radius-md)] bg-[var(--accent)] flex items-center justify-center">
            <AlertCircle className="h-5 w-5 text-white" aria-hidden="true" />
          </div>
        )}
        {!collapsed && onToggleCollapse && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            aria-expanded={!collapsed}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
        {collapsed && onToggleCollapse && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            aria-expanded={!collapsed}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1" role="navigation" aria-label="Main">
        <ul className="space-y-0.5" role="list">
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <NavLink
                href={item.href}
                label={item.label}
                icon={item.icon}
                badge={item.badge}
                badgeVariant={item.badgeVariant}
                isActive={pathname === item.href || pathname.startsWith(item.href + "/")}
                collapsed={collapsed}
              />
            </li>
          ))}
        </ul>
      </nav>

      {/* Bottom Section */}
      <div className={cn("p-3 border-t border-[var(--border)]", collapsed && "px-2")}>
        {!collapsed && (
          <div className="text-xs text-[var(--text-muted)] text-center">
            <kbd className="bg-[var(--surface-3)] px-1.5 py-0.5 rounded border border-[var(--border)] font-mono">
              ⌘K
            </kbd>
            <span className="mx-2">Command palette</span>
          </div>
        )}
      </div>
    </aside>
  );
}

interface NavLinkProps {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  badgeVariant?: "critical" | "warning" | "info";
  isActive: boolean;
  collapsed: boolean;
}

function NavLink({ href, label, icon: Icon, badge, badgeVariant, isActive, collapsed }: NavLinkProps) {
  const badgeStyles = {
    critical: "bg-[var(--critical-bg)] text-[var(--critical-text)] border border-[var(--critical-border)]",
    warning: "bg-[var(--warning-bg)] text-[var(--warning-text)] border border-[var(--warning-border)]",
    info: "bg-[var(--info-bg)] text-[var(--info-text)] border border-[var(--info-border)]",
  };

  return (
    <a
      href={href}
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-md)]",
        "transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--focus-ring-offset)]",
        isActive
          ? "bg-[var(--accent-bg)] text-[var(--accent)]"
          : "text-[var(--text-secondary)] hover:bg-[var(--surface-3)] hover:text-[var(--text-primary)]",
        collapsed && "justify-center px-2"
      )}
      aria-current={isActive ? "page" : undefined}
      title={collapsed ? label : undefined}
    >
      <Icon className={cn("h-5 w-5 flex-shrink-0", isActive && "text-[var(--accent)]")} aria-hidden="true" />
      {!collapsed && (
        <>
          <span className="truncate font-medium">{label}</span>
          {badge && (
            <Badge variant={badgeVariant || "default"} size="sm" className="ml-auto">
              {badge}
            </Badge>
          )}
        </>
      )}
    </a>
  );
}