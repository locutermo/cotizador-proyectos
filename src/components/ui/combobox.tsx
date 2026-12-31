"use client";

import * as React from "react";
import { CaretDown, Check, Plus } from "@/components/icons";
import { cn, normalizeText } from "@/lib/utils";

export interface ComboboxOption {
  id: string;
  label: string;
  sub?: string;
}

export interface ComboboxProps {
  id?: string;
  value: string;
  displayValue: string;
  options: ComboboxOption[];
  placeholder?: string;
  emptyText?: string;
  creatable?: boolean;
  createPrefix?: string;
  unitOptions?: readonly string[];
  defaultUnit?: string;
  invalid?: boolean;
  onSelect: (option: ComboboxOption) => void;
  onClear?: () => void;
  onCreate?: (name: string, unit: string) => void;
  className?: string;
}

export function Combobox({
  id,
  value,
  displayValue,
  options,
  placeholder = "Buscar...",
  emptyText = "Sin resultados",
  creatable = false,
  createPrefix = "Agregar",
  unitOptions,
  defaultUnit = "unid",
  invalid = false,
  onSelect,
  onClear,
  onCreate,
  className,
}: ComboboxProps) {
  const reactId = React.useId();
  const listboxId = `${id ?? reactId}-listbox`;
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [highlighted, setHighlighted] = React.useState(0);
  const [selectedUnit, setSelectedUnit] = React.useState(defaultUnit);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  const normalizedQuery = normalizeText(query);

  const { matches, canCreate } = React.useMemo(() => {
    const filtered = normalizedQuery
      ? options.filter((opt) =>
          normalizeText(`${opt.label} ${opt.sub ?? ""}`).includes(normalizedQuery)
        )
      : options;

    const hasExact = normalizedQuery
      ? options.some((opt) => normalizeText(opt.label) === normalizedQuery)
      : true;

    return {
      matches: filtered.slice(0, 60),
      canCreate: Boolean(creatable && onCreate && query.trim() && !hasExact),
    };
  }, [options, normalizedQuery, creatable, onCreate, query]);

  const totalItems = matches.length + (canCreate ? 1 : 0);
  const activeIdx = Math.min(highlighted, Math.max(0, totalItems - 1));

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  React.useEffect(() => {
    if (open && menuRef.current) {
      menuRef.current.scrollIntoView({ block: "nearest" });
    }
  }, [open]);

  const handlePick = (option: ComboboxOption) => {
    setOpen(false);
    setQuery("");
    onSelect(option);
  };

  const handleCreate = () => {
    const trimmed = query.trim();
    if (!trimmed || !onCreate) return;
    setOpen(false);
    setQuery("");
    onCreate(trimmed, selectedUnit);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        setQuery("");
      }
      return;
    }

    if (!open) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (totalItems > 0) setHighlighted((prev) => (prev + 1) % totalItems);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (totalItems > 0)
        setHighlighted((prev) => (prev - 1 + totalItems) % totalItems);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeIdx < matches.length && matches[activeIdx]) {
        handlePick(matches[activeIdx]);
      } else if (canCreate) {
        handleCreate();
      }
    }
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-controls={listboxId}
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        placeholder={placeholder}
        value={open ? query : displayValue}
        onFocus={(e) => {
          setQuery(displayValue);
          setOpen(true);
          setHighlighted(0);
          requestAnimationFrame(() => e.target.select());
        }}
        onClick={() => {
          if (!open) {
            setQuery(displayValue);
            setOpen(true);
            setHighlighted(0);
          }
        }}
        onChange={(e) => {
          const next = e.target.value;
          setQuery(next);
          setOpen(true);
          setHighlighted(0);
          if (!next.trim() && onClear) onClear();
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          "w-full h-10 sm:h-9 pl-2.5 pr-7 rounded-md border bg-[var(--input-bg)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/75 text-base sm:text-[13px] transition-shadow focus:outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-soft)]",
          invalid
            ? "border-[var(--error)] ring-2 ring-[var(--error)]/15"
            : "border-[var(--input-border)] hover:border-[var(--muted-foreground)]"
        )}
      />
      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] flex">
        <CaretDown size={14} />
      </span>

      {open && (
        <div
          ref={menuRef}
          className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 rounded-lg border border-[var(--border)] bg-[var(--popover)] shadow-xl overflow-hidden"
        >
          <div id={listboxId} role="listbox" className="max-h-56 overflow-y-auto p-1">
            {matches.length > 0 ? (
              matches.map((opt, idx) => {
                const isSelected = opt.id === value;
                const isHi = idx === activeIdx;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlighted(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handlePick(opt);
                    }}
                    className={cn(
                      "w-full min-h-9 sm:min-h-8 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-[13px] text-left cursor-pointer transition-colors",
                      isHi && "bg-[var(--surface-hover)]",
                      isSelected
                        ? "text-[var(--brand)] font-medium"
                        : "text-[var(--foreground)]"
                    )}
                  >
                    <span className="truncate flex items-center gap-1.5">
                      {isSelected ? (
                        <Check size={13} weight="bold" className="shrink-0 text-[var(--brand)]" />
                      ) : null}
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {opt.sub && (
                      <span className="text-xs text-[var(--muted-foreground)] shrink-0 tabular-nums">
                        {opt.sub}
                      </span>
                    )}
                  </button>
                );
              })
            ) : !canCreate ? (
              <div className="px-3 py-4 text-xs text-[var(--muted-foreground)] text-center">
                {emptyText}
              </div>
            ) : null}
          </div>

          {canCreate && (
            <div className="border-t border-[var(--border)] bg-[var(--sidebar)] p-1.5 space-y-1.5">
              {unitOptions && unitOptions.length > 0 && (
                <div className="flex items-center gap-1 px-1.5 flex-wrap">
                  <span className="text-xs text-[var(--muted-foreground)] mr-1">
                    Unidad:
                  </span>
                  {unitOptions.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSelectedUnit(u);
                      }}
                      className={cn(
                        "text-xs px-2 py-0.5 rounded border cursor-pointer transition-colors",
                        selectedUnit === u
                          ? "border-[var(--brand)] text-[var(--brand)] bg-[var(--brand-soft)] font-medium"
                          : "border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      )}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleCreate();
                }}
                className={cn(
                  "w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[13px] font-medium text-[var(--brand)] text-left cursor-pointer",
                  activeIdx === matches.length
                    ? "bg-[var(--brand-soft)]"
                    : "hover:bg-[var(--brand-soft)]"
                )}
              >
                <Plus size={14} className="shrink-0" />
                <span className="truncate">
                  {createPrefix} &ldquo;{query.trim()}&rdquo;
                  {unitOptions ? ` (${selectedUnit})` : ""}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
