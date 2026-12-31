"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function Panel({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none",
        className
      )}
    >
      {children}
    </div>
  );
}

export function PanelHeader({
  title,
  right,
}: {
  title: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div className="px-4 h-12 flex items-center justify-between gap-3 border-b border-[var(--border)]">
      <h2 className="text-[13px] font-semibold">{title}</h2>
      {right ? <div className="flex items-center gap-2">{right}</div> : null}
    </div>
  );
}

export function PageHeader({
  title,
  actions,
  breadcrumb,
  meta,
}: {
  title: string;
  actions?: React.ReactNode;
  breadcrumb?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <div className="mb-5 sm:mb-6">
      {breadcrumb ? (
        <div className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] mb-1.5 sm:mb-2">
          {breadcrumb}
        </div>
      ) : null}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-lg sm:text-xl font-semibold tracking-tight min-w-0 leading-snug">
          {title}
        </h1>
        {actions ? (
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {actions}
          </div>
        ) : null}
      </div>
      {meta ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-1.5 text-xs sm:text-[13px] text-[var(--muted-foreground)]">
          {meta}
        </div>
      ) : null}
    </div>
  );
}

export interface StatItem {
  label: string;
  value: string;
  sub?: string;
  accentColor?: string;
}

export function StatGrid({
  items,
  colsClass = "grid-cols-2 lg:grid-cols-4",
}: {
  items: StatItem[];
  colsClass?: string;
}) {
  return (
    <Panel className="overflow-hidden">
      <div className={cn("grid gap-px bg-[var(--border)]", colsClass)}>
        {items.map((item) => (
          <div key={item.label} className="bg-[var(--card)] p-3.5 sm:p-4 min-w-0">
            <div className="text-xs text-[var(--muted-foreground)] truncate">
              {item.label}
            </div>
            <div
              className="mt-1 text-lg sm:text-[22px] leading-6 sm:leading-7 font-semibold tabular-nums tracking-tight truncate"
              style={item.accentColor ? { color: item.accentColor } : undefined}
            >
              {item.value}
            </div>
            {item.sub ? (
              <div className="mt-1 text-xs text-[var(--muted-foreground)] truncate">
                {item.sub}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function StatusDot({
  label,
  color,
}: {
  label: string;
  color: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  );
}

export function MarginText({ marginPct }: { marginPct: number }) {
  const color =
    marginPct >= 35
      ? "var(--success)"
      : marginPct >= 20
        ? "var(--warning)"
        : "var(--error)";
  return (
    <span className="tabular-nums font-medium" style={{ color }}>
      {marginPct.toFixed(0)}%
    </span>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: React.ReactNode; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex max-w-full overflow-x-auto p-0.5 border border-[var(--border)] rounded-[7px] bg-[var(--background)]">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "h-7 sm:h-[26px] px-2.5 text-xs rounded-[5px] whitespace-nowrap cursor-pointer transition-colors shrink-0",
              active
                ? "bg-[var(--popover)] text-[var(--foreground)] font-medium shadow-[0_1px_2px_rgba(15,23,42,0.06),0_0_0_1px_var(--border)]"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            )}
          >
            {opt.label}
            {opt.count !== undefined ? (
              <span className="tabular-nums text-[var(--muted-foreground)] ml-1.5">
                {opt.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  text,
  action,
}: {
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-10 px-4 text-center">
      <div className="text-[13px] text-[var(--muted-foreground)]">{text}</div>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function Field({
  id,
  label,
  optional = false,
  hint,
  error,
  children,
}: {
  id?: string;
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-medium mb-1.5 text-[var(--foreground)]"
      >
        {label}
        {optional ? (
          <span className="text-[var(--muted-foreground)] font-normal">
            {" "}
            (opcional)
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <div className="text-xs text-[var(--error)] mt-1">{error}</div>
      ) : hint ? (
        <div className="text-xs text-[var(--muted-foreground)] mt-1">{hint}</div>
      ) : null}
    </div>
  );
}

export const TextInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
>(({ className, invalid, ...props }, ref) => (
  <input
    ref={ref}
    aria-invalid={invalid || undefined}
    className={cn(
      "w-full h-10 sm:h-9 px-2.5 rounded-md border bg-[var(--input-bg)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/75 text-base sm:text-[13px] transition-shadow focus:outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-soft)]",
      invalid
        ? "border-[var(--error)] ring-2 ring-[var(--error)]/15"
        : "border-[var(--input-border)]",
      className
    )}
    {...props}
  />
));
TextInput.displayName = "TextInput";
