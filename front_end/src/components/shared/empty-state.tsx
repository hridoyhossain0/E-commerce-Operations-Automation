"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Inbox, Package, Box, Search, BookOpen, AlertCircle } from "lucide-react";

type IllustrationType = "inbox" | "order" | "box" | "search" | "book" | "alert";

interface EmptyStateProps {
  illustration?: IllustrationType;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

const illustrations: Record<IllustrationType, React.ComponentType<{ className?: string }>> = {
  inbox: Inbox,
  order: Package,
  box: Box,
  search: Search,
  book: BookOpen,
  alert: AlertCircle,
};

export function EmptyState({
  illustration = "search",
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  const Icon = illustrations[illustration];

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-12 px-4 text-center animate-fade-in",
        className
      )}
    >
      <div className="mb-6 rounded-full bg-[var(--surface-3)] p-6 text-[var(--text-muted)]" aria-hidden="true">
        <Icon className="h-12 w-12" strokeWidth={1.5} />
      </div>
      <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-[var(--text-secondary)] max-w-sm mb-8 leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
