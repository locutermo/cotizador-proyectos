"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { CheckCircle, Warning, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/primitives";
import {
  daysBetween,
  formatMoney,
  type ProjectEpSummary,
} from "@/domain/finance";
import type { Project, ProjectFinancials } from "@/domain/types";
import { todayIsoDate } from "@/lib/utils";

export function CloseProjectModal({
  open,
  onClose,
  project,
  fin,
  epSummary,
  onConfirmClose,
}: {
  open: boolean;
  onClose: () => void;
  project: Project;
  fin: ProjectFinancials;
  epSummary: ProjectEpSummary | null;
  onConfirmClose: (params: {
    workedDays: number;
    actualEndDate: string;
  }) => Promise<void>;
}) {
  const defaultEnd = project.actualEndDate || todayIsoDate();
  const suggestedDays =
    project.workedDays > 0
      ? project.workedDays
      : Math.max(1, daysBetween(project.startDate, defaultEnd));

  const [actualEndDate, setActualEndDate] = React.useState(defaultEnd);
  const [workedDays, setWorkedDays] = React.useState(suggestedDays);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const isEp = Boolean(epSummary);
  const effectiveNet = epSummary ? epSummary.totalExecuted : fin.subtotalNet;
  const effectiveReserve = Math.round(
    effectiveNet * ((project.reservePct || 0) / 100)
  );
  const effectiveProfit = effectiveNet - fin.totalExpenses - effectiveReserve;
  const effectiveMarginPct =
    effectiveNet > 0 ? (effectiveProfit / effectiveNet) * 100 : 0;
  const profitPerDay = workedDays > 0 ? effectiveProfit / workedDays : 0;
  const pendingCollect = epSummary
    ? Math.max(0, epSummary.totalExecuted - fin.paidByClient)
    : fin.pendingToCollect;

  const warnings: string[] = [];
  if (fin.pendingServicesCount > 0) {
    warnings.push(
      `Aún quedan ${fin.pendingServicesCount} ${
        fin.pendingServicesCount === 1 ? "partida" : "partidas"
      } sin marcar como Hecho.`
    );
  }
  if (pendingCollect > 0) {
    warnings.push(
      `Falta cobrar ${formatMoney(pendingCollect)} (${
        isEp ? "de EPs ejecutados" : "saldo del cliente"
      }).`
    );
  }
  if (fin.totalExpenses === 0) {
    warnings.push(
      "No hay gastos registrados en esta obra (materiales, mano de obra o traslados)."
    );
  }

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await onConfirmClose({
        workedDays: Math.max(0, workedDays),
        actualEndDate,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/55 dark:bg-black/75 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="close-project-title"
        className="w-full max-w-md rounded-lg border border-[var(--border)] bg-[var(--popover)] text-[var(--foreground)] shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle
              size={18}
              weight="duotone"
              style={{ color: "var(--success)" }}
              className="shrink-0"
            />
            <h2
              id="close-project-title"
              className="text-sm font-semibold truncate"
            >
              Cerrar obra
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-4 space-y-4 text-[13px]">
          <div className="text-xs text-[var(--muted-foreground)]">
            Confirma los días reales trabajados y revisa el resultado final de{" "}
            <strong className="text-[var(--foreground)]">{project.title}</strong>.
          </div>

          {warnings.length > 0 ? (
            <div
              className="rounded-md border border-[var(--warning)]/35 p-3 space-y-1.5 text-xs"
              style={{ backgroundColor: "var(--warning-soft)" }}
            >
              <div
                className="font-semibold flex items-center gap-1.5"
                style={{ color: "var(--warning)" }}
              >
                <Warning size={14} weight="duotone" />
                Antes de cerrar, revisa esto:
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-[var(--foreground)]/90">
                {warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <Field id="cl-days" label="Días reales trabajados">
              <TextInput
                id="cl-days"
                type="number"
                min={0}
                step={0.5}
                value={workedDays}
                onChange={(e) =>
                  setWorkedDays(Math.max(0, Number(e.target.value) || 0))
                }
                className="tabular-nums"
              />
            </Field>
            <Field id="cl-end-date" label="Fecha de término">
              <TextInput
                id="cl-end-date"
                type="date"
                value={actualEndDate}
                onChange={(e) => setActualEndDate(e.target.value)}
              />
            </Field>
          </div>

          <div className="rounded-md border border-[var(--border)] bg-[var(--card)] p-3.5 space-y-1.5">
            <div className="flex justify-between gap-2">
              <span className="text-[var(--muted-foreground)]">
                {isEp ? "Ejecutado en EPs" : "Acordado (neto)"}
              </span>
              <span className="tabular-nums font-medium">
                {formatMoney(effectiveNet)}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-[var(--muted-foreground)]">
              <span>Total gastado</span>
              <span className="tabular-nums">
                {formatMoney(-fin.totalExpenses)}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-[var(--muted-foreground)]">
              <span>Reserva para arreglos ({project.reservePct}%)</span>
              <span className="tabular-nums">
                {formatMoney(-effectiveReserve)}
              </span>
            </div>
            <div className="flex justify-between items-baseline gap-2 pt-2 border-t border-[var(--border)]">
              <span className="font-semibold">Te quedó</span>
              <span
                className="tabular-nums text-lg font-semibold"
                style={{
                  color:
                    effectiveProfit >= 0 ? "var(--success)" : "var(--error)",
                }}
              >
                {formatMoney(effectiveProfit)}
              </span>
            </div>
            <div className="flex justify-between text-xs text-[var(--muted-foreground)] tabular-nums">
              <span>Margen {effectiveMarginPct.toFixed(0)}%</span>
              <span>
                {workedDays > 0
                  ? `${formatMoney(profitPerDay)} por día`
                  : "Ingresa los días para ver ganancia diaria"}
              </span>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-[var(--border)] bg-[var(--sidebar)]/50 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={saving} onClick={handleConfirm}>
            <CheckCircle size={15} />
            Confirmar cierre
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
