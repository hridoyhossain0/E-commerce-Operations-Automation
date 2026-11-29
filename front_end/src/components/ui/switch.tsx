"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";

export interface SwitchProps
  extends React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> {
  label?: string;
  description?: string;
}

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  SwitchProps
>(({ className, label, description, id, ...props }, ref) => {
  const generatedId = React.useId();
  const switchId = id || `switch-${generatedId}`;

  return (
    <div className="flex items-center gap-3">
      <SwitchPrimitive.Root
        ref={ref}
        id={switchId}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full border",
          "bg-[var(--surface-3)] border-[var(--border)]",
          "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "data-[state=checked]:bg-[var(--accent)] data-[state=checked]:border-[var(--accent)]",
          "transition-colors duration-200",
          className
        )}
        {...props}
      >
        <SwitchPrimitive.Thumb
          className={cn(
            "block h-5 w-5 rounded-full bg-[var(--surface)] shadow-[var(--shadow-sm)]",
            "transition-transform duration-200",
            "data-[state=checked]:translate-x-5",
            "data-[state=unchecked]:translate-x-0"
          )}
        />
      </SwitchPrimitive.Root>
      <div className="flex flex-col gap-0.5">
        {label && (
          <label
            htmlFor={switchId}
            className="text-sm font-medium text-[var(--text-primary)] cursor-pointer select-none"
          >
            {label}
          </label>
        )}
        {description && (
          <p className="text-sm text-[var(--text-muted)]">{description}</p>
        )}
      </div>
    </div>
  );
});
Switch.displayName = SwitchPrimitive.Root.displayName;

export { Switch };