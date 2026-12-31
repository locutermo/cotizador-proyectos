"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "outline", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]",
          size === "md" && "h-9 sm:h-8 px-3 text-[13px]",
          size === "sm" && "h-8 sm:h-7 px-2.5 text-xs",
          size === "icon" && "h-9 w-9 sm:h-8 sm:w-8 p-0",
          variant === "primary" &&
            "bg-[var(--brand-solid)] text-white border border-[var(--brand-solid)] hover:bg-[var(--brand-hover)] hover:border-[var(--brand-hover)]",
          variant === "outline" &&
            "bg-[var(--card)] text-[var(--foreground)] border border-[var(--input-border)] hover:bg-[var(--surface-hover)] hover:border-[var(--muted-foreground)]",
          variant === "ghost" &&
            "bg-transparent text-[var(--muted-foreground)] border border-transparent hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]",
          variant === "danger" &&
            "bg-transparent text-[var(--error)] border border-[var(--border)] hover:bg-[var(--error)]/10 hover:border-[var(--error)]",
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
