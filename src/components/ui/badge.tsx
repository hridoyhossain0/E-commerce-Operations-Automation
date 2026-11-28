"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "critical" | "warning" | "info" | "success" | "muted";
  size?: "sm" | "md";
  dot?: boolean;
}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "default", size = "sm", dot = false, children, ...props }, ref) => {
    const variantStyles = {
      default:
        "bg-[var(--surface-3)] text-[var(--text-secondary)] border border-[var(--border)]",
      critical:
        "bg-[var(--critical-bg)] text-[var(--critical-text)] border border-[var(--critical-border)]",
      warning:
        "bg-[var(--warning-bg)] text-[var(--warning-text)] border border-[var(--warning-border)]",
      info:
        "bg-[var(--info-bg)] text-[var(--info-text)] border border-[var(--info-border)]",
      success:
        "bg-[var(--success-bg)] text-[var(--success-text)] border border-[var(--success-border)]",
      muted:
        "bg-[var(--surface-3)] text-[var(--text-muted)] border border-[var(--border)]",
    };

    const sizeStyles = {
      sm: "px-2 py-0.5 text-[0.625rem] leading-none",
      md: "px-2.5 py-1 text-[0.6875rem] leading-none",
    };

    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center gap-1.5 font-medium rounded-full border",
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className={cn(
              "relative flex-shrink-0 w-1.5 h-1.5 rounded-full",
              variant === "critical" && "bg-[var(--critical)]",
              variant === "warning" && "bg-[var(--warning)]",
              variant === "info" && "bg-[var(--info)]",
              variant === "success" && "bg-[var(--success)]",
              variant === "default" && "bg-[var(--text-muted)]",
              variant === "muted" && "bg-[var(--text-muted)]"
            )}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    );
  }
);

Badge.displayName = "Badge";

export { Badge };