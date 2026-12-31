"use client";

import * as React from "react";
import { formatMoney, formatQty } from "@/domain/finance";
import { cn } from "@/lib/utils";

const DISPLAY_BTN_BASE =
  "rounded border border-transparent transition-colors cursor-text " +
  "hover:border-[var(--input-border)] hover:bg-[var(--surface-hover)]";

const ACTIVE_INPUT_BASE =
  "rounded border border-[var(--brand)] bg-[var(--input-bg)] text-[var(--foreground)] " +
  "focus:outline-none focus:ring-2 focus:ring-[var(--brand-soft)]";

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
  const editing = draft !== null;

  const commit = (val: string) => {
    const clean = val.trim();
    if (clean && clean !== value) {
      onCommit(clean);
    }
  };

  if (editing) {
    return (
      <input
        type="text"
        autoFocus
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={draft}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          commit(draft);
          setDraft(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.currentTarget.blur();
          } else if (e.key === "Escape") {
            setDraft(null);
          }
        }}
        className={cn(
          ACTIVE_INPUT_BASE,
          "w-full h-7 px-1.5 -mx-1.5 text-[13px]",
          className
        )}
      />
    );
  }

  return (
    <button
      type="button"
      title="Clic para editar"
      onClick={(e) => {
        e.stopPropagation();
        setDraft(value);
      }}
      className={cn(
        DISPLAY_BTN_BASE,
        "block w-full text-left px-1.5 py-0.5 -mx-1.5 -my-0.5 text-[13px] leading-snug text-[var(--foreground)] whitespace-normal break-words",
        className
      )}
    >
      {value || (
        <span className="text-[var(--muted-foreground)]/60">{placeholder}</span>
      )}
    </button>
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
  const editing = draft !== null;

  const commit = (raw: string) => {
    const parsed = parseFloat(raw.replace(/\s/g, "").replace(",", "."));
    if (!Number.isFinite(parsed)) return;
    const clean = Math.max(0, parsed);
    if (!allowZero && clean <= 0) return;
    if (clean !== value) {
      onCommit(clean);
    }
  };

  if (editing) {
    return (
      <div
        className={cn("inline-flex items-center justify-end gap-1", className)}
        onClick={(e) => e.stopPropagation()}
      >
        <input
          type="text"
          inputMode="decimal"
          autoFocus
          aria-label={ariaLabel}
          value={draft}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            commit(draft);
            setDraft(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.currentTarget.blur();
            } else if (e.key === "Escape") {
              setDraft(null);
            }
          }}
          className={cn(
            ACTIVE_INPUT_BASE,
            "w-[58px] h-7 px-1.5 text-right tabular-nums text-[13px]"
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

  return (
    <button
      type="button"
      title="Clic para editar cantidad"
      onClick={(e) => {
        e.stopPropagation();
        setDraft(String(value).replace(".", ","));
      }}
      className={cn(
        DISPLAY_BTN_BASE,
        "inline-flex items-center justify-end gap-1 px-1.5 py-0.5 -mx-1.5 tabular-nums text-[13px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] whitespace-nowrap",
        className
      )}
    >
      <span>{formatQty(value)}</span>
      {unit ? <span className="text-xs">{unit}</span> : null}
    </button>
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
  const editing = draft !== null;

  const commit = (val: number) => {
    const clean = Math.max(0, Math.round(val || 0));
    if (clean !== value) {
      onCommit(clean);
    }
  };

  if (editing) {
    return (
      <input
        type="text"
        inputMode="numeric"
        autoFocus
        aria-label={ariaLabel}
        value={draft > 0 ? String(draft) : ""}
        onClick={(e) => e.stopPropagation()}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "");
          setDraft(digits ? Number(digits) : 0);
        }}
        onBlur={() => {
          commit(draft);
          setDraft(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.currentTarget.blur();
          } else if (e.key === "Escape") {
            setDraft(null);
          }
        }}
        className={cn(
          ACTIVE_INPUT_BASE,
          "w-[84px] h-7 px-1.5 text-right tabular-nums text-[13px]",
          bold && "font-medium",
          className
        )}
      />
    );
  }

  return (
    <button
      type="button"
      title="Clic para editar monto"
      onClick={(e) => {
        e.stopPropagation();
        setDraft(value);
      }}
      className={cn(
        DISPLAY_BTN_BASE,
        "inline-block px-1.5 py-0.5 -mx-1.5 text-right tabular-nums text-[13px] whitespace-nowrap",
        bold && "font-medium",
        value > 0 || !mutedWhenZero
          ? "text-[var(--foreground)]"
          : "text-[var(--muted-foreground)]/70",
        className
      )}
    >
      {value > 0 ? formatMoney(value) : placeholder}
    </button>
  );
}
