"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { CaretDown, Check } from "@/components/icons";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  options?: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  compact?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children?: React.ReactNode;
}

interface MenuRect {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
}

function extractText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

function parseOptionChildren(children: React.ReactNode): SelectOption[] {
  const out: SelectOption[] = [];
  React.Children.forEach(children, (child) => {
    if (
      !React.isValidElement<{
        value?: string | number;
        disabled?: boolean;
        children?: React.ReactNode;
      }>(child)
    ) {
      return;
    }
    if (child.type === "option") {
      const label = extractText(child.props.children);
      const value =
        child.props.value !== undefined ? String(child.props.value) : label;
      out.push({ value, label, disabled: Boolean(child.props.disabled) });
    } else if (child.type === React.Fragment) {
      out.push(...parseOptionChildren(child.props.children));
    }
  });
  return out;
}

function computeMenuRect(trigger: HTMLButtonElement): MenuRect {
  const rect = trigger.getBoundingClientRect();
  const viewportW = window.innerWidth;
  const viewportH = window.innerHeight;
  const margin = 8;
  const spaceBelow = viewportH - rect.bottom - margin;
  const spaceAbove = rect.top - margin;
  const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;
  const width = Math.min(Math.max(rect.width, 160), viewportW - margin * 2);
  const left = Math.max(margin, Math.min(rect.left, viewportW - width - margin));
  const maxHeight = Math.max(
    120,
    Math.min(280, (openUpward ? spaceAbove : spaceBelow) - 6)
  );

  return openUpward
    ? { left, width, bottom: viewportH - rect.top + 4, maxHeight }
    : { left, width, top: rect.bottom + 4, maxHeight };
}

export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      id,
      value,
      defaultValue,
      options: explicitOptions,
      placeholder = "Seleccionar...",
      disabled = false,
      invalid = false,
      compact = false,
      className,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      onChange,
      children,
    },
    ref
  ) => {
    const reactId = React.useId();
    const listboxId = `${id ?? reactId}-listbox`;

    const options = React.useMemo(
      () => explicitOptions ?? parseOptionChildren(children),
      [explicitOptions, children]
    );

    const [uncontrolledValue, setUncontrolledValue] = React.useState(
      () => defaultValue ?? options[0]?.value ?? ""
    );
    const currentValue = value !== undefined ? value : uncontrolledValue;

    const [open, setOpen] = React.useState(false);
    const [menuRect, setMenuRect] = React.useState<MenuRect | null>(null);
    const [highlighted, setHighlighted] = React.useState(0);

    const triggerRef = React.useRef<HTMLButtonElement>(null);
    const menuRef = React.useRef<HTMLDivElement>(null);

    React.useImperativeHandle(
      ref,
      () => triggerRef.current as HTMLButtonElement
    );

    const selectedIndex = options.findIndex((o) => o.value === currentValue);
    const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;
    const activeIdx = Math.min(highlighted, Math.max(0, options.length - 1));

    const openMenu = () => {
      if (disabled || !triggerRef.current) return;
      setMenuRect(computeMenuRect(triggerRef.current));
      setHighlighted(selectedIndex >= 0 ? selectedIndex : 0);
      setOpen(true);
    };

    const closeMenu = React.useCallback((returnFocus = false) => {
      setOpen(false);
      if (returnFocus) {
        triggerRef.current?.focus();
      }
    }, []);

    const pickOption = (opt: SelectOption) => {
      if (opt.disabled) return;
      if (value === undefined) {
        setUncontrolledValue(opt.value);
      }
      onChange?.({
        target: { value: opt.value },
        currentTarget: { value: opt.value },
      } as React.ChangeEvent<HTMLSelectElement>);
      closeMenu(true);
    };

    React.useEffect(() => {
      if (!open) return;

      const onPointerDown = (event: MouseEvent | TouchEvent) => {
        const target = event.target as Node;
        if (
          triggerRef.current?.contains(target) ||
          menuRef.current?.contains(target)
        ) {
          return;
        }
        setOpen(false);
      };

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          closeMenu(true);
        }
      };

      const onResizeOrScroll = (event: Event) => {
        if (
          event.type === "scroll" &&
          menuRef.current &&
          event.target instanceof Node &&
          menuRef.current.contains(event.target)
        ) {
          return;
        }
        if (triggerRef.current) {
          setMenuRect(computeMenuRect(triggerRef.current));
        }
      };

      document.addEventListener("mousedown", onPointerDown);
      document.addEventListener("touchstart", onPointerDown, { passive: true });
      window.addEventListener("keydown", onKeyDown, true);
      window.addEventListener("resize", onResizeOrScroll);
      window.addEventListener("scroll", onResizeOrScroll, true);

      return () => {
        document.removeEventListener("mousedown", onPointerDown);
        document.removeEventListener("touchstart", onPointerDown);
        window.removeEventListener("keydown", onKeyDown, true);
        window.removeEventListener("resize", onResizeOrScroll);
        window.removeEventListener("scroll", onResizeOrScroll, true);
      };
    }, [open, closeMenu]);

    const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (!open) {
        if (
          e.key === "ArrowDown" ||
          e.key === "ArrowUp" ||
          e.key === "Enter" ||
          e.key === " "
        ) {
          e.preventDefault();
          openMenu();
        }
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (options.length > 0) {
          setHighlighted((prev) => (prev + 1) % options.length);
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (options.length > 0) {
          setHighlighted((prev) => (prev - 1 + options.length) % options.length);
        }
      } else if (e.key === "Home") {
        e.preventDefault();
        setHighlighted(0);
      } else if (e.key === "End") {
        e.preventDefault();
        if (options.length > 0) setHighlighted(options.length - 1);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const opt = options[activeIdx];
        if (opt) pickOption(opt);
      }
    };

    const portalMenu =
      open && menuRect && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              id={listboxId}
              role="listbox"
              aria-label={ariaLabel}
              style={{
                position: "fixed",
                left: `${menuRect.left}px`,
                width: `${menuRect.width}px`,
                top: menuRect.top !== undefined ? `${menuRect.top}px` : undefined,
                bottom:
                  menuRect.bottom !== undefined
                    ? `${menuRect.bottom}px`
                    : undefined,
                maxHeight: `${menuRect.maxHeight}px`,
              }}
              className="z-[70] overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--popover)] p-1 shadow-xl"
            >
              {options.map((opt, idx) => {
                const isSelected = opt.value === currentValue;
                const isHighlighted = idx === activeIdx;
                return (
                  <button
                    key={`${opt.value}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onMouseEnter={() => setHighlighted(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      pickOption(opt);
                    }}
                    className={cn(
                      "w-full min-h-9 sm:min-h-8 px-2.5 py-1.5 rounded-md text-[13px] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
                      isHighlighted && "bg-[var(--surface-hover)]",
                      isSelected
                        ? "text-[var(--brand)] font-medium"
                        : "text-[var(--foreground)]"
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected ? (
                      <Check
                        size={14}
                        weight="bold"
                        className="shrink-0 text-[var(--brand)]"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>,
            document.body
          )
        : null;

    return (
      <>
        <button
          ref={triggerRef}
          id={id}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          onClick={() => (open ? closeMenu(false) : openMenu())}
          onKeyDown={handleTriggerKeyDown}
          className={cn(
            "w-full inline-flex items-center justify-between gap-2 rounded-md border bg-[var(--input-bg)] text-[var(--foreground)] text-left transition-shadow cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-soft)]",
            compact
              ? "h-9 sm:h-8 px-2.5 text-sm sm:text-xs"
              : "h-10 sm:h-9 px-2.5 text-base sm:text-[13px]",
            invalid
              ? "border-[var(--error)] ring-2 ring-[var(--error)]/15"
              : "border-[var(--input-border)] hover:border-[var(--muted-foreground)]",
            className
          )}
        >
          <span
            className={cn(
              "truncate",
              !selectedOption && "text-[var(--muted-foreground)]"
            )}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <CaretDown
            size={14}
            className={cn(
              "shrink-0 text-[var(--muted-foreground)] transition-transform duration-150",
              open && "rotate-180"
            )}
          />
        </button>
        {portalMenu}
      </>
    );
  }
);
Select.displayName = "Select";
