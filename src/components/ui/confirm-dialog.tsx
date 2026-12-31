"use client";

import * as React from "react";
import { Warning } from "@/components/icons";
import { Button } from "@/components/ui/button";

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "default";
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  variant = "danger",
  onConfirm,
  onCancel,
}: ConfirmOptions & {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelBtnRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) return;
    cancelBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/50 dark:bg-black/70 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby={description ? "confirm-dialog-desc" : undefined}
        className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--popover)] shadow-2xl overflow-hidden"
      >
        <div className="p-5 flex items-start gap-3.5">
          {variant === "danger" ? (
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--warning-soft)",
                color: "var(--error)",
              }}
            >
              <Warning size={19} weight="duotone" />
            </div>
          ) : null}
          <div className="min-w-0">
            <h2
              id="confirm-dialog-title"
              className="text-[15px] font-semibold text-[var(--foreground)]"
            >
              {title}
            </h2>
            {description ? (
              <p
                id="confirm-dialog-desc"
                className="mt-1.5 text-[13px] leading-relaxed text-[var(--muted-foreground)]"
              >
                {description}
              </p>
            ) : null}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--sidebar)]/50 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button
            ref={cancelBtnRef}
            variant="outline"
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            className="w-full sm:w-auto"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
