"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { DotsThree, type PhosphorIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

export interface ActionMenuItem {
  id: string;
  label: string;
  icon?: PhosphorIcon;
  variant?: "default" | "danger";
  dividerBefore?: boolean;
  onSelect: () => void;
}

export function ActionMenu({
  items,
  ariaLabel = "Más acciones",
}: {
  items: ActionMenuItem[];
  ariaLabel?: string;
}) {
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  const [pos, setPos] = React.useState<{ top: number; left: number } | null>(
    null
  );

  const updatePos = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = 216;
    const left = Math.max(
      12,
      Math.min(rect.right - width, window.innerWidth - width - 12)
    );
    setPos({ top: rect.bottom + 6, left });
  }, []);

  React.useEffect(() => {
    if (!open) return;
    updatePos();
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, true);
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos, true);
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, updatePos]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        title={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "h-10 sm:h-9 w-10 sm:w-9 rounded-md border inline-flex items-center justify-center transition-colors cursor-pointer shrink-0",
          open
            ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--foreground)]"
            : "border-[var(--input-border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
        )}
      >
        <DotsThree size={18} weight="bold" />
      </button>

      {open && pos && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              style={{
                position: "fixed",
                top: pos.top,
                left: pos.left,
                width: 216,
              }}
              className="z-[85] rounded-lg border border-[var(--border)] bg-[var(--popover)] text-[var(--foreground)] shadow-2xl p-1.5"
            >
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <React.Fragment key={item.id}>
                    {item.dividerBefore ? (
                      <div className="my-1 border-t border-[var(--border)]" />
                    ) : null}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpen(false);
                        item.onSelect();
                      }}
                      className={cn(
                        "w-full px-2.5 h-9 sm:h-8 rounded-md flex items-center gap-2.5 text-[13px] text-left transition-colors cursor-pointer",
                        item.variant === "danger"
                          ? "text-[var(--error)] hover:bg-[var(--error)]/10"
                          : "text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
                      )}
                    >
                      {Icon ? (
                        <Icon
                          size={15}
                          className={
                            item.variant === "danger"
                              ? "text-[var(--error)] shrink-0"
                              : "text-[var(--muted-foreground)] shrink-0"
                          }
                        />
                      ) : null}
                      <span className="truncate">{item.label}</span>
                    </button>
                  </React.Fragment>
                );
              })}
            </div>,
            document.body
          )
        : null}
    </>
  );
}
