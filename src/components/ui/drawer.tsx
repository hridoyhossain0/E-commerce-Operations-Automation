"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  title?: string;
  description?: string;
  size?: "sm" | "md" | "lg" | "full";
  showClose?: boolean;
}

const Drawer = ({
  open,
  onOpenChange,
  children,
  title,
  description,
  size = "md",
  showClose = true,
}: DrawerProps) => {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={cn(
            "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
          )}
        />
        <DialogPrimitive.Content
          className={cn(
            "fixed right-0 top-0 z-50 grid h-full w-full",
            "bg-[var(--surface)] border-l border-[var(--border)] shadow-[var(--shadow-xl)]",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right",
            size === "sm" && "max-w-[320px]",
            size === "md" && "max-w-[420px]",
            size === "lg" && "max-w-[560px]",
            size === "full" && "max-w-[90vw]"
          )}
        >
          <div className="flex flex-col h-full">
            {(title || showClose) && (
              <div className="flex items-start justify-between gap-4 p-4 border-b border-[var(--border)] bg-[var(--surface)] sticky top-0 z-10">
                <div className="flex-1 min-w-0">
                  {title && (
                    <DialogPrimitive.Title className="text-lg font-semibold text-[var(--text-primary)]">
                      {title}
                    </DialogPrimitive.Title>
                  )}
                  {description && (
                    <DialogPrimitive.Description className="text-sm text-[var(--text-secondary)] mt-0.5">
                      {description}
                    </DialogPrimitive.Description>
                  )}
                </div>
                {showClose && (
                  <DialogPrimitive.Close
                    className="flex-shrink-0 rounded-[var(--radius-sm)] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-3)] hover:text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--focus-ring)] transition-colors"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                    <span className="sr-only">Close drawer</span>
                  </DialogPrimitive.Close>
                )}
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-4">
              {children}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

Drawer.displayName = "Drawer";

export { Drawer };