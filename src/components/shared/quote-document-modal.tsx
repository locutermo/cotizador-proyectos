"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Printer, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  calculateMeasurementGroup,
  calculateProjectFinancials,
  formatMoney,
  formatQty,
  formatShortDateWithYear,
  groupServicesBySection,
  serviceSubtotal,
} from "@/domain/finance";
import type { AppSettings, Client, Expense, Payment, Project } from "@/domain/types";

function unitDisplay(unit: string): string {
  if (unit === "m²") return "M2";
  if (unit === "ml") return "Ml";
  if (unit === "unid") return "Unid";
  if (unit === "peldaño") return "Peld.";
  return unit.toUpperCase();
}

function buildQuotePlainText({
  project,
  client,
  settings,
  fin,
}: {
  project: Project;
  client?: Client;
  settings: AppSettings;
  fin: ReturnType<typeof calculateProjectFinancials>;
}): string {
  const lines: string[] = [];
  lines.push(project.quoteTitle || settings.defaultQuoteTitle);
  lines.push("");
  if (client) lines.push(`Cliente: ${client.fullName}`);
  if (client?.rut) lines.push(`RUT: ${client.rut}`);
  if (project.address || project.commune) {
    lines.push(
      `Dirección: ${[project.address, project.commune].filter(Boolean).join(", ")}`
    );
  }
  lines.push(`Contratista: ${settings.contractorName}`);
  lines.push("");

  const sections = groupServicesBySection(project.services);
  for (const sec of sections) {
    lines.push(`${sec.section.toUpperCase()}`);
    for (const srv of sec.services) {
      const sub = formatMoney(serviceSubtotal(srv));
      if (srv.unit === "global") {
        lines.push(`- ${srv.name}: ${sub}`);
      } else {
        lines.push(
          `- ${srv.name} (${formatQty(srv.qty)} ${srv.unit} × ${formatMoney(srv.unitPrice)}): ${sub}`
        );
      }
    }
    if (sections.length > 1) {
      lines.push(`Sub-total ${sec.section}: ${formatMoney(sec.subtotal)}`);
    }
    lines.push("");
  }

  if (project.measurements.length > 0) {
    lines.push("DETALLES DE MEDICIÓN");
    for (const grp of project.measurements) {
      const calc = calculateMeasurementGroup(grp);
      lines.push(
        `- ${grp.title.toUpperCase()}: ${formatQty(calc.total)} ${grp.unit} (incluye ${grp.wastePct}% pérdida)`
      );
    }
    lines.push("");
  }

  if (project.includeIva) {
    lines.push(`Neto: ${formatMoney(fin.subtotalNet)}`);
    lines.push(`IVA (${project.ivaPct}%): ${formatMoney(fin.ivaAmount)}`);
    lines.push(`TOTAL: ${formatMoney(fin.totalCharged)}`);
  } else {
    lines.push(`Sin IVA (${project.ivaPct}%)`);
    lines.push(`TOTAL: ${formatMoney(fin.totalCharged)}`);
  }

  const rawConditions =
    project.quoteConditions.length > 0
      ? project.quoteConditions
      : settings.defaultQuoteConditions;
  const conditions = rawConditions.map((c) => c.trim()).filter(Boolean);
  if (conditions.length > 0) {
    lines.push("");
    lines.push("Condiciones:");
    conditions.forEach((cond, idx) => {
      lines.push(`${idx + 1}.- ${cond}`);
    });
  }

  return lines.join("\n");
}

export function QuoteDocumentModal({
  open,
  onClose,
  project,
  client,
  settings,
  expenses,
  payments,
}: {
  open: boolean;
  onClose: () => void;
  project: Project;
  client?: Client;
  settings: AppSettings;
  expenses: Expense[];
  payments: Payment[];
}) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const fin = calculateProjectFinancials(project, expenses, payments);
  const sections = groupServicesBySection(project.services);
  const titleText = project.quoteTitle || settings.defaultQuoteTitle;
  const rawConditions =
    project.quoteConditions.length > 0
      ? project.quoteConditions
      : settings.defaultQuoteConditions;
  const conditions = rawConditions.map((c) => c.trim()).filter(Boolean);

  const handleCopy = async () => {
    const text = buildQuotePlainText({ project, client, settings, fin });
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard restriction
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  return createPortal(
    <div
      id="quote-print-overlay"
      className="fixed inset-0 z-[90] flex flex-col bg-black/60 dark:bg-black/75 backdrop-blur-[1px] overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Top Toolbar (hidden on print) */}
      <div className="print:hidden sticky top-0 z-10 px-4 py-3 bg-[var(--card)] border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold truncate">
            Vista previa de presupuesto · {project.code}
          </div>
          <div className="text-xs text-[var(--muted-foreground)] truncate">
            {client?.fullName ?? project.title} · {formatMoney(fin.totalCharged)}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copiado" : "Copiar texto"}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer size={14} />
            Imprimir / PDF
          </Button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Printable Document Sheet (Always light paper for PDF fidelity) */}
      <div className="flex-1 py-5 px-3 sm:px-6 flex justify-center items-start">
        <article
          id="quote-print-sheet"
          className="w-full max-w-[800px] bg-white text-[#11161b] rounded-md shadow-2xl p-6 sm:p-10 space-y-6 text-[13px] leading-snug"
        >
          {/* Document Header Banner */}
          <div className="bg-[#c9cdd2] text-[#11161b] text-center font-bold uppercase tracking-wide py-2 px-4 text-xs sm:text-[13px]">
            {titleText}
          </div>

          {/* Client & Contractor Details */}
          <div className="grid grid-cols-12 gap-y-2.5 gap-x-3 items-center text-xs">
            <div className="col-span-3 sm:col-span-2 uppercase tracking-wide text-[#334155] font-medium">
              Cliente
            </div>
            <div className="col-span-9 sm:col-span-10 border border-[#94a3b8] px-2.5 py-1.5 font-medium italic">
              {client?.fullName || "—"}
            </div>

            <div className="col-span-3 sm:col-span-2 uppercase tracking-wide text-[#334155] font-medium">
              RUT
            </div>
            <div className="col-span-9 sm:col-span-3 border border-[#94a3b8] px-2.5 py-1.5 tabular-nums min-h-[30px]">
              {client?.rut || ""}
            </div>
            <div className="col-span-3 sm:col-span-2 uppercase tracking-wide text-[#334155] font-medium sm:text-right">
              Teléfono
            </div>
            <div className="col-span-9 sm:col-span-5 border border-[#94a3b8] px-2.5 py-1.5 tabular-nums min-h-[30px]">
              {client?.phone || ""}
            </div>

            <div className="col-span-3 sm:col-span-2 uppercase tracking-wide text-[#334155] font-medium">
              Dirección
            </div>
            <div className="col-span-9 sm:col-span-10 border border-[#94a3b8] px-2.5 py-1.5 italic">
              {[project.address, project.commune].filter(Boolean).join(", ") ||
                "—"}
            </div>

            <div className="col-span-3 sm:col-span-2 uppercase tracking-wide text-[#334155] font-medium">
              Contratista
            </div>
            <div className="col-span-9 sm:col-span-6 border border-[#94a3b8] px-2.5 py-1.5 italic">
              {settings.contractorName}
            </div>
            <div className="col-span-3 sm:col-span-1 uppercase tracking-wide text-[#334155] font-medium sm:text-right">
              Fecha
            </div>
            <div className="col-span-9 sm:col-span-3 border border-[#94a3b8] px-2.5 py-1.5 tabular-nums">
              {formatShortDateWithYear(project.startDate)}
            </div>
          </div>

          {/* Grouped Service Sections */}
          <div className="space-y-6">
            {sections.map((sec) => (
              <div key={sec.section} className="space-y-2">
                <div className="flex justify-center">
                  <div className="bg-[#e2e5e9] px-8 py-1 text-xs font-semibold uppercase tracking-wide text-[#1e293b]">
                    {sec.section}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-[#64748b] text-xs">
                    <thead>
                      <tr className="bg-[#f8fafc] text-[#334155]">
                        <th className="border border-[#64748b] py-1.5 px-2.5 text-left font-medium w-[48%]">
                          Descripción
                        </th>
                        <th className="border border-[#64748b] py-1.5 px-2 text-center font-medium w-[10%]">
                          UNIDAD
                        </th>
                        <th className="border border-[#64748b] py-1.5 px-2 text-center font-medium w-[12%]">
                          CANTIDAD
                        </th>
                        <th className="border border-[#64748b] py-1.5 px-2 text-right font-medium w-[15%]">
                          P. UNITARIO
                        </th>
                        <th className="border border-[#64748b] py-1.5 px-2 text-right font-medium w-[15%]">
                          TOTAL
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sec.services.map((srv) => {
                        const isGlobal = srv.unit === "global";
                        return (
                          <tr key={srv.id}>
                            <td className="border border-[#64748b] py-1.5 px-2.5">
                              {srv.name}
                            </td>
                            <td className="border border-[#64748b] py-1.5 px-2 text-center">
                              {isGlobal ? "" : unitDisplay(srv.unit)}
                            </td>
                            <td className="border border-[#64748b] py-1.5 px-2 text-center tabular-nums">
                              {isGlobal ? "" : formatQty(srv.qty)}
                            </td>
                            <td className="border border-[#64748b] py-1.5 px-2 text-right tabular-nums">
                              {isGlobal ? "" : formatMoney(srv.unitPrice)}
                            </td>
                            <td className="border border-[#64748b] py-1.5 px-2 text-right tabular-nums font-medium">
                              {formatMoney(serviceSubtotal(srv))}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end">
                  <div className="grid grid-cols-2 w-60 text-xs">
                    <div className="bg-[#eceff2] px-3 py-1.5 italic text-[#334155]">
                      Sub - total
                    </div>
                    <div className="border border-[#64748b] px-2.5 py-1.5 text-right tabular-nums font-semibold">
                      {formatMoney(sec.subtotal)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Measurements / Detalles por sector (when present) */}
          {project.measurements.length > 0 ? (
            <div className="space-y-4 pt-2">
              <div className="flex justify-center">
                <div className="bg-[#e2e5e9] px-10 py-1 text-xs font-semibold uppercase tracking-wide text-[#1e293b]">
                  DETALLES
                </div>
              </div>

              {project.measurements.map((grp) => {
                const calc = calculateMeasurementGroup(grp);
                return (
                  <div key={grp.id}>
                    <table className="w-full border-collapse border border-[#64748b] text-xs">
                      <thead>
                        <tr className="bg-[#f1f5f9] text-[#1e293b]">
                          <th className="border border-[#64748b] py-1.5 px-2.5 text-center font-semibold uppercase w-[55%]">
                            {grp.title}
                          </th>
                          <th className="border border-[#64748b] py-1.5 px-2 text-center font-medium w-[15%]">
                            UNIDAD
                          </th>
                          <th className="border border-[#64748b] py-1.5 px-2 text-center font-medium w-[30%]">
                            CANTIDAD
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {grp.items.map((item) => (
                          <tr key={item.id}>
                            <td className="border border-[#64748b] py-1 px-2.5">
                              {item.label}
                            </td>
                            <td className="border border-[#64748b] py-1 px-2 text-center">
                              {unitDisplay(grp.unit)}
                            </td>
                            <td className="border border-[#64748b] py-1 px-2 text-center tabular-nums">
                              {formatQty(item.quantity)}
                            </td>
                          </tr>
                        ))}
                        {grp.wastePct > 0 ? (
                          <tr>
                            <td className="border border-[#64748b] py-1 px-2.5">
                              {grp.wastePct}% de pérdida
                            </td>
                            <td className="border border-[#64748b] py-1 px-2 text-center">
                              {unitDisplay(grp.unit)}
                            </td>
                            <td className="border border-[#64748b] py-1 px-2 text-center tabular-nums">
                              {formatQty(calc.wasteAmount)}
                            </td>
                          </tr>
                        ) : null}
                      </tbody>
                    </table>
                    <div className="flex justify-end mt-1">
                      <div className="grid grid-cols-2 w-60 text-xs">
                        <div className="px-3 py-1 italic text-right text-[#334155]">
                          Total
                        </div>
                        <div className="bg-[#f1f5f9] border border-[#cbd5e1] px-2.5 py-1 text-center tabular-nums font-semibold">
                          {formatQty(calc.total)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* Final IVA / Total Summary */}
          <div className="flex justify-end pt-2">
            <div className="w-72 border-t border-[#cbd5e1] pt-2 space-y-1 text-xs">
              {project.includeIva ? (
                <>
                  <div className="flex justify-between px-2 py-0.5 text-[#334155]">
                    <span>Sub - total neto</span>
                    <span className="tabular-nums">
                      {formatMoney(fin.subtotalNet)}
                    </span>
                  </div>
                  <div className="flex justify-between px-2 py-0.5 text-[#334155]">
                    <span>IVA ({project.ivaPct}%)</span>
                    <span className="tabular-nums">
                      {formatMoney(fin.ivaAmount)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between px-2 py-0.5 bg-[#eceff2] text-[#334155] italic">
                  <span>Sin IVA ({project.ivaPct}%)</span>
                  <span />
                </div>
              )}
              <div className="flex justify-between px-2 py-1.5 bg-[#eceff2] font-bold text-sm text-[#11161b]">
                <span>TOTAL</span>
                <span className="tabular-nums">
                  {formatMoney(fin.totalCharged)}
                </span>
              </div>
            </div>
          </div>

          {/* Conditions & Signatures */}
          <div className="pt-6 border-t border-[#e2e8f0] space-y-8 break-inside-avoid">
            {conditions.length > 0 ? (
              <div className="space-y-1 text-xs italic text-[#1e293b]">
                <div className="font-semibold not-italic">Condiciones</div>
                {conditions.map((cond, idx) => (
                  <div key={idx}>
                    {idx + 1}.- {cond}
                  </div>
                ))}
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-10 pt-10 text-center text-xs italic text-[#334155]">
              <div>
                <div className="border-t border-[#11161b] pt-1.5">
                  Firma recepción de cliente
                </div>
              </div>
              <div>
                <div className="border-t border-[#11161b] pt-1.5">
                  Firma del contratista
                </div>
              </div>
            </div>

            {settings.quoteFooterSlogan ? (
              <div className="text-center text-xs font-semibold italic tracking-wide text-[#1e293b] pt-2">
                {settings.quoteFooterSlogan}
              </div>
            ) : null}
          </div>
        </article>
      </div>
    </div>,
    document.body
  );
}
