"use client";

import * as React from "react";
import { formatNumber } from "@/domain/finance";
import { cn } from "@/lib/utils";

export interface MoneyInputProps {
  id?: string;
  value: number;
  onChange: (amount: number) => void;
  placeholder?: string;
  invalid?: boolean;
  size?: "sm" | "md" | "lg";
  align?: "left" | "right";
  className?: string;
  inputClassName?: string;
  ariaLabel?: string;
  autoFocus?: boolean;
}

export const MoneyInput = React.forwardRef<HTMLInputElement, MoneyInputProps>(
  (
    {
      id,
      value,
      onChange,
      placeholder = "0",
      invalid = false,
      size = "md",
      align = "left",
      className,
      inputClassName,
      ariaLabel,
      autoFocus,
    },
    ref
  ) => {
    const formatted = value > 0 ? formatNumber(value) : "";

    return (
      <div className={cn("relative", className)}>
        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[13px] text-[var(--muted-foreground)]">
          $
        </span>
        <input
          ref={ref}
          id={id}
          type="text"
          inputMode="numeric"
          autoFocus={autoFocus}
          aria-label={ariaLabel}
          aria-invalid={invalid || undefined}
          placeholder={placeholder}
          value={formatted}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "");
            onChange(digits ? Number(digits) : 0);
          }}
          className={cn(
            "w-full rounded-md border bg-[var(--input-bg)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/75 tabular-nums pl-6 pr-2.5 transition-shadow focus:outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-soft)]",
            size === "sm" && "h-9 sm:h-8 text-sm sm:text-[13px]",
            size === "md" && "h-10 sm:h-9 text-base sm:text-[13px]",
            size === "lg" && "h-11 text-lg font-semibold",
            align === "right" && "text-right",
            invalid
              ? "border-[var(--error)] ring-2 ring-[var(--error)]/15"
              : "border-[var(--input-border)]",
            inputClassName
          )}
        />
      </div>
    );
  }
);
MoneyInput.displayName = "MoneyInput";
