"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export function Label({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="label"
      className={cn(
        "text-xs text-[var(--text-muted)] font-medium",
        className
      )}
      {...props}
    />
  )
}

export default Label