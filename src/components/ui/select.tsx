"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
  compact?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, invalid, compact = false, children, ...props }, ref) => (
    <select
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        "w-full rounded-md border bg-[var(--background)] text-[var(--foreground)] transition-shadow cursor-pointer focus:outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-soft)]",
        compact
          ? "h-9 sm:h-8 px-2 text-sm sm:text-xs"
          : "h-10 sm:h-9 px-2.5 text-base sm:text-[13px]",
        invalid
          ? "border-[var(--error)] ring-2 ring-[var(--error)]/15"
          : "border-[var(--border)]",
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = "Select";
