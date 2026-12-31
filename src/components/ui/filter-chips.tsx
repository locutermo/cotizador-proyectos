"use client";

import type { PhosphorIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

export interface FilterChipOption<T extends string> {
  value: T;
  label: string;
  icon?: PhosphorIcon;
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  layout = "scroll",
  className,
}: {
  options: readonly FilterChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layout?: "scroll" | "grid";
  className?: string;
}) {
  return (
    <div
      className={cn(
        layout === "scroll"
          ? "flex gap-1.5 overflow-x-auto pb-0.5 -mb-0.5"
          : "grid grid-cols-2 sm:grid-cols-3 gap-1.5",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "h-9 sm:h-8 px-2.5 rounded-md border text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors",
              layout === "grid" && "text-left",
              active
                ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)] font-medium"
                : "border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--foreground)] hover:bg-[var(--surface-hover)] hover:border-[var(--muted-foreground)]"
            )}
          >
            {Icon ? (
              <Icon
                size={15}
                weight={active ? "duotone" : "regular"}
                className="shrink-0"
              />
            ) : null}
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
