"use client";

import { cn } from "@/lib/utils";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "circular" | "rectangular";
}

export function Skeleton({ className, variant = "text", ...props }: SkeletonProps) {
  const baseStyles = "animate-pulse bg-[var(--surface-3)] rounded-[var(--radius-sm)]";
  
  const variantStyles = {
    text: "h-4 w-full",
    circular: "h-10 w-10 rounded-full",
    rectangular: "h-16 w-full rounded-[var(--radius-md)]",
  };

  return (
    <div
      className={cn(baseStyles, variantStyles[variant], className)}
      {...props}
      aria-hidden="true"
    />
  );
}

/**
 * Table row skeleton for loading states
 */
export function TableRowSkeleton({ columns = 6 }: { columns?: number }) {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <Skeleton variant={i === 0 ? "text" : "text"} className={i === columns - 1 ? "w-20" : "w-full"} />
        </td>
      ))}
    </tr>
  );
}

/**
 * Card skeleton for loading states
 */
export function CardSkeleton() {
  return (
    <div className="animate-pulse space-y-3 p-4">
      <Skeleton variant="text" className="w-1/4" />
      <Skeleton variant="text" className="w-full" />
      <Skeleton variant="text" className="w-3/4" />
    </div>
  );
}

/**
 * Drawer skeleton for loading states
 */
export function DrawerSkeleton() {
  return (
    <div className="animate-pulse space-y-4 p-4">
      <Skeleton variant="text" className="w-1/2" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton variant="rectangular" />
        <Skeleton variant="rectangular" />
      </div>
      <Skeleton variant="text" className="w-full" />
      <Skeleton variant="text" className="w-3/4" />
    </div>
  );
}