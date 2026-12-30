"use client";

import * as React from "react";
import { X } from "@/components/icons";
import { cn } from "@/lib/utils";

export interface DrawerProps {
  open: boolean;
  title: string;
  onClose: () => void;
  widthClass?: string;
  summary?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function Drawer({
  open,
  title,
  onClose,
  widthClass = "max-w-[500px]",
  summary,
  actions,
  children,
}: DrawerProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40">
      <div
        className="absolute inset-0 bg-black/45"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "absolute right-0 top-0 h-full w-full bg-[var(--card)] border-l border-[var(--border)] flex flex-col shadow-2xl",
          widthClass
        )}
      >
        <div className="h-14 px-5 flex items-center justify-between border-b border-[var(--border)] shrink-0">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="h-8 w-8 rounded-md flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--sidebar)] hover:text-[var(--foreground)] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {children}
        </div>

        {(summary || actions) && (
          <div className="px-5 py-3 border-t border-[var(--border)] flex items-center justify-between gap-3 shrink-0 bg-[var(--card)]">
            <div className="min-w-0">{summary}</div>
            <div className="flex items-center gap-2 shrink-0">{actions}</div>
          </div>
        )}
      </aside>
    </div>
  );
}
