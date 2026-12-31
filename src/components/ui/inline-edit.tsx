"use client";

import * as React from "react";
import { formatMoney, formatQty } from "@/domain/finance";
import { cn } from "@/lib/utils";

const BASE_INLINE_CELL =
  "rounded border border-transparent bg-transparent transition-colors " +
  "hover:border-[var(--input-border)] hover:bg-[var(--input-bg)] " +
  "focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--input-bg)] focus:ring-2 focus:ring-[var(--brand-soft)]";

export function InlineTextCell({
  value,
  ariaLabel,
  placeholder = "",
  onCommit,
  className,
}: {
  value: string;
  ariaLabel: string;
  placeholder?: string;
  onCommit: (next: string) => void;
  className?: string;
}) {
  const [draft, setDraft] = React.useState<string | null>(null);
  const shown = draft ?? value;

  const commit = (val: string) => {
    const clean = val.trim();
    if (clean && clean !== value) {
      onCommit(clean);
    }
  };

  return (
    <input
      type="text"
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={shown}
      onClick={(e) => e.stopPropagation()}
      onFocus={() => setDraft(value)}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== null) commit(draft);
        setDraft(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          setDraft(null);
          e.currentTarget.blur();
        }
      }}
      className={cn(
        BASE_INLINE_CELL,
        "w-full min-w-[140px] h-7 px-1.5 -mx-1.5 text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60",
        className
      )}
    />
  );
}

export function InlineNumberCell({
  value,
  ariaLabel,
  unit,
  allowZero = false,
  onCommit,
  className,
}: {
  value: number;
  ariaLabel: string;
  unit?: string;
  allowZero?: boolean;
  onCommit: (next: number) => void;
  className?: string;
}) {
  const [draft, setDraft] = React.useState<string | null>(null);
  const focused = draft !== null;

  const commit = (raw: string) => {
    const parsed = parseFloat(raw.replace(/\s/g, "").replace(",", "."));
    if (!Number.isFinite(parsed)) return;
    const clean = Math.max(0, parsed);
    if (!allowZero && clean <= 0) return;
    if (clean !== value) {
      onCommit(clean);
    }
  };

  return (
    <div
      className={cn("inline-flex items-center justify-end gap-1", className)}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        value={focused ? draft : formatQty(value)}
        onFocus={(e) => {
          setDraft(String(value).replace(".", ","));
          window.requestAnimationFrame(() => e.target.select());
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft !== null) commit(draft);
          setDraft(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.currentTarget.blur();
          } else if (e.key === "Escape") {
            setDraft(null);
            e.currentTarget.blur();
          }
        }}
        className={cn(
          BASE_INLINE_CELL,
          "w-[64px] h-7 px-1.5 text-right tabular-nums text-[13px] text-[var(--foreground)]"
        )}
      />
      {unit ? (
        <span className="text-xs text-[var(--muted-foreground)] shrink-0">
          {unit}
        </span>
      ) : null}
    </div>
  );
}

export function InlineMoneyCell({
  value,
  ariaLabel,
  placeholder = "—",
  bold = false,
  mutedWhenZero = true,
  onCommit,
  className,
}: {
  value: number;
  ariaLabel: string;
  placeholder?: string;
  bold?: boolean;
  mutedWhenZero?: boolean;
  onCommit: (next: number) => void;
  className?: string;
}) {
  const [draft, setDraft] = React.useState<number | null>(null);
  const focused = draft !== null;
  const shown = draft ?? value;

  const commit = (val: number) => {
    const clean = Math.max(0, Math.round(val || 0));
    if (clean !== value) {
      onCommit(clean);
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={
        focused
          ? shown > 0
            ? String(shown)
            : ""
          : shown > 0
            ? formatMoney(shown)
            : ""
      }
      onClick={(e) => e.stopPropagation()}
      onFocus={(e) => {
        setDraft(value);
        window.requestAnimationFrame(() => e.target.select());
      }}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, "");
        setDraft(digits ? Number(digits) : 0);
      }}
      onBlur={() => {
        if (draft !== null) commit(draft);
        setDraft(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          setDraft(null);
          e.currentTarget.blur();
        }
      }}
      className={cn(
        BASE_INLINE_CELL,
        "w-[92px] h-7 px-1.5 text-right tabular-nums text-[13px]",
        bold && "font-medium",
        shown > 0 || !mutedWhenZero
          ? "text-[var(--foreground)]"
          : "text-[var(--muted-foreground)]/65",
        className
      )}
    />
  );
}
