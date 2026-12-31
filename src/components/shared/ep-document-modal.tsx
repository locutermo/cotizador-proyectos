"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Printer, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  calculateProjectEpSummary,
  formatMoney,
  formatQty,
  formatShortDate,
  formatShortDateWithYear,
  groupServicesForEp,
  serviceSubtotal,
} from "@/domain/finance";
import type { AppSettings, Client, Project } from "@/domain/types";

function epUnitDisplay(unit: string): string {
  if (unit === "m²") return "M2";
  if (unit === "ml") return "ML";
  if (unit === "unid") return "UN";
  if (unit === "peldaño") return "PELD";
  if (unit === "global") return "GL";
  return unit.toUpperCase();
}

function splitSectionHeading(section: string): { num: string; title: string } {
  const match = section.trim().match(/^([0-9A-Za-z]+)[.\s-]+(.+)$/);
  if (match && /^\d+$/.test(match[1])) {
    return { num: match[1], title: match[2].trim() };
  }
  return { num: "", title: section.trim() };
}

function buildEpPlainText({
  project,
  client,
  settings,
}: {
  project: Project;
  client?: Client;
  settings: AppSettings;
}): string {
  const eps = project.eps ?? [];
  const blocks = groupServicesForEp(project.services, eps);
  const summary = calculateProjectEpSummary(project);
  const lines: string[] = [];

  lines.push(`EJECUCIÓN DEL PROYECTO (EP) — ${project.title.toUpperCase()}`);
  if (client) lines.push(`Contratista: ${client.fullName}`);
  if (project.address || project.commune) {
    lines.push(
      `Obra: ${[project.address, project.commune].filter(Boolean).join(", ")}`
    );
  }
  lines.push(`Ejecutor: ${settings.contractorName}`);
  lines.push(
    `Avance: ${Math.round(summary.progressPct)}% (${formatMoney(summary.totalExecuted)} de ${formatMoney(summary.totalContracted)})`
  );
  lines.push("");

  for (const block of blocks) {
    lines.push(`${block.area.toUpperCase()} — Total Neto: ${formatMoney(block.totalNet)}`);
    const blockEpLine = eps
      .filter((ep) => (block.epTotals[ep.id] ?? 0) > 0)
      .map((ep) => `${ep.label}: ${formatMoney(block.epTotals[ep.id] ?? 0)}`)
      .join(" | ");
    if (blockEpLine) {
      lines.push(`  ${blockEpLine}`);
    }
  }

  lines.push("");
  lines.push("RESUMEN POR ESTADO DE PAGO");
  for (const ep of eps) {
    lines.push(
      `- ${ep.label} (${formatShortDate(ep.date)}): ${formatMoney(summary.epTotals[ep.id] ?? 0)}`
    );
  }
  lines.push(`Total contratado: ${formatMoney(summary.totalContracted)}`);
  lines.push(`Total ejecutado: ${formatMoney(summary.totalExecuted)}`);
  lines.push(`Saldo por ejecutar: ${formatMoney(summary.totalRemaining)}`);

  return lines.join("\n");
}

export function EpDocumentModal({
  open,
  onClose,
  project,
  client,
  settings,
}: {
  open: boolean;
  onClose: () => void;
  project: Project;
  client?: Client;
  settings: AppSettings;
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

  const eps = project.eps ?? [];
  const blocks = groupServicesForEp(project.services, eps);
  const summary = calculateProjectEpSummary(project);
  const latestEp = eps[eps.length - 1];

  const handleCopy = async () => {
    const text = buildEpPlainText({ project, client, settings });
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
      id="ep-print-overlay"
      className="fixed inset-0 z-[90] flex flex-col bg-black/60 dark:bg-black/75 backdrop-blur-[1px] overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Switch print page to landscape while EP document modal is open */}
      <style media="print">{`@page { size: letter landscape; margin: 8mm; }`}</style>

      {/* Top Toolbar (hidden on print) */}
      <div className="print:hidden sticky top-0 z-10 px-4 py-3 bg-[var(--card)] border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold truncate">
            Ejecución del proyecto (EP) · {project.code}
          </div>
          <div className="text-xs text-[var(--muted-foreground)] truncate">
            {client?.fullName ?? project.title} · Ejecutado{" "}
            {formatMoney(summary.totalExecuted)} de{" "}
            {formatMoney(summary.totalContracted)} (
            {Math.round(summary.progressPct)}%)
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copiado" : "Copiar resumen"}
          </Button>
          <Button variant="primary" size="sm" onClick={() => window.print()}>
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

      {/* Printable Landscape Sheet (Always crisp white paper) */}
      <div className="flex-1 py-5 px-3 sm:px-6 flex justify-center items-start">
        <article
          id="ep-print-sheet"
          className="w-full max-w-[1160px] bg-white text-[#11161b] rounded-md shadow-2xl p-5 sm:p-8 space-y-5 text-[11px] leading-tight"
        >
          {/* Compact Document Header */}
          <div className="border-b-2 border-[#1e293b] pb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                Estado de Pago · Ejecución del Proyecto
                {latestEp ? ` · ${latestEp.label}` : ""}
              </div>
              <h1 className="text-base font-bold uppercase tracking-tight text-[#0f172a] mt-0.5">
                {project.title}
              </h1>
              <div className="text-[11px] text-[#334155] mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
                {client ? (
                  <span>
                    <strong className="font-semibold">Contratista:</strong>{" "}
                    {client.fullName}
                  </span>
                ) : null}
                <span>
                  <strong className="font-semibold">Ejecutor:</strong>{" "}
                  {settings.contractorName}
                </span>
                {project.address || project.commune ? (
                  <span>
                    <strong className="font-semibold">Obra:</strong>{" "}
                    {[project.address, project.commune].filter(Boolean).join(", ")}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="text-right text-[11px] tabular-nums space-y-0.5">
              <div>
                <span className="text-[#475569]">Código:</span>{" "}
                <strong className="font-semibold">{project.code}</strong>
              </div>
              <div>
                <span className="text-[#475569]">Fecha:</span>{" "}
                {formatShortDateWithYear(latestEp?.date ?? project.startDate)}
              </div>
              <div>
                <span className="text-[#475569]">Avance:</span>{" "}
                <strong className="font-semibold">
                  {Math.round(summary.progressPct)}%
                </strong>
              </div>
            </div>
          </div>

          {/* Area Blocks */}
          <div className="space-y-5">
            {blocks.map((block) => (
              <div key={block.area} className="overflow-x-auto">
                <table className="w-full border-collapse border border-[#1e293b] text-[10.5px]">
                  <thead>
                    <tr className="bg-[#f8fafc] text-[#0f172a]">
                      <th className="border border-[#475569] py-1 px-1.5 text-center font-bold w-11">
                        Código
                      </th>
                      <th className="border border-[#475569] py-1 px-2 text-left font-bold min-w-[210px]">
                        Descripción
                      </th>
                      <th className="border border-[#475569] py-1 px-1.5 text-center font-bold w-16">
                        CANTIDAD
                      </th>
                      <th className="border border-[#475569] py-1 px-1 text-center font-bold w-9">
                        UD
                      </th>
                      <th className="border border-[#475569] py-1 px-1.5 text-right font-bold w-20">
                        PU
                      </th>
                      <th className="border border-[#475569] py-1 px-1.5 text-right font-bold w-22">
                        Total
                      </th>
                      {eps.map((ep) => (
                        <th
                          key={ep.id}
                          className="border border-[#475569] py-1 px-1 text-center font-bold bg-[#dbe4f0] w-[72px]"
                        >
                          {ep.label}
                        </th>
                      ))}
                    </tr>
                    <tr>
                      <th
                        colSpan={6}
                        className="border border-[#475569] py-1 px-2 text-center font-bold uppercase tracking-wide bg-[#1e293b] text-white"
                      >
                        {block.area}
                      </th>
                      {eps.map((ep) => (
                        <th
                          key={ep.id}
                          className="border border-[#475569] py-1 px-1 text-center font-normal text-[9.5px] text-[#334155] bg-[#eef2f7]"
                        >
                          {formatShortDate(ep.date)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.sections.map((sec) => {
                      const heading = splitSectionHeading(sec.section);
                      return (
                        <React.Fragment key={`${block.area}-${sec.section}`}>
                          <tr className="bg-[#f1f5f9]">
                            <td className="border border-[#64748b] py-1 px-1.5 text-center font-bold">
                              {heading.num}
                            </td>
                            <td
                              colSpan={5}
                              className="border border-[#64748b] py-1 px-2 text-center font-bold uppercase tracking-wide text-[#0f172a]"
                            >
                              {heading.title}
                            </td>
                            {eps.map((ep) => (
                              <td
                                key={ep.id}
                                className="border border-[#64748b] py-1 px-1"
                              />
                            ))}
                          </tr>
                          {sec.services.map((srv) => {
                            const total = serviceSubtotal(srv);
                            return (
                              <tr key={srv.id}>
                                <td className="border border-[#64748b] py-0.5 px-1.5 text-center tabular-nums">
                                  {srv.itemCode ?? ""}
                                </td>
                                <td className="border border-[#64748b] py-0.5 px-2 uppercase">
                                  {srv.name}
                                </td>
                                <td className="border border-[#64748b] py-0.5 px-1.5 text-center tabular-nums">
                                  {formatQty(srv.unit === "global" ? 1 : srv.qty)}
                                </td>
                                <td className="border border-[#64748b] py-0.5 px-1 text-center">
                                  {epUnitDisplay(srv.unit)}
                                </td>
                                <td className="border border-[#64748b] py-0.5 px-1.5 text-right tabular-nums whitespace-nowrap">
                                  {formatMoney(srv.unitPrice)}
                                </td>
                                <td className="border border-[#64748b] py-0.5 px-1.5 text-right tabular-nums font-medium whitespace-nowrap bg-[#fef08a]">
                                  {total > 0 ? formatMoney(total) : "$ -"}
                                </td>
                                {eps.map((ep) => {
                                  const alloc = Math.max(
                                    0,
                                    Math.round(
                                      Number(srv.epAllocations?.[ep.id]) || 0
                                    )
                                  );
                                  return (
                                    <td
                                      key={ep.id}
                                      className="border border-[#64748b] py-0.5 px-1.5 text-right tabular-nums whitespace-nowrap"
                                    >
                                      {alloc > 0 ? formatMoney(alloc) : ""}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#f8fafc] font-bold">
                      <td
                        colSpan={5}
                        className="border border-[#1e293b] py-1 px-2 text-left"
                      >
                        Total Neto
                      </td>
                      <td className="border border-[#1e293b] py-1 px-1.5 text-right tabular-nums whitespace-nowrap">
                        {formatMoney(block.totalNet)}
                      </td>
                      {eps.map((ep) => {
                        const val = block.epTotals[ep.id] ?? 0;
                        return (
                          <td
                            key={ep.id}
                            className="border border-[#1e293b] py-1 px-1.5 text-right tabular-nums whitespace-nowrap"
                          >
                            {val > 0 ? formatMoney(val) : "$ -"}
                          </td>
                        );
                      })}
                    </tr>
                  </tfoot>
                </table>
              </div>
            ))}
          </div>

          {/* Consolidated EP Summary Bar */}
          <div className="pt-1 break-inside-avoid overflow-x-auto">
            <table className="w-full border-collapse border border-[#1e293b] text-[10.5px]">
              <thead>
                <tr className="bg-[#1e293b] text-white">
                  <th className="border border-[#1e293b] py-1 px-2 text-left font-bold">
                    RESUMEN CONSOLIDADO
                  </th>
                  {eps.map((ep) => (
                    <th
                      key={ep.id}
                      className="border border-[#475569] py-1 px-1.5 text-right font-bold whitespace-nowrap"
                    >
                      {ep.label}
                    </th>
                  ))}
                  <th className="border border-[#475569] py-1 px-2 text-right font-bold whitespace-nowrap">
                    Total Ejecutado
                  </th>
                  <th className="border border-[#475569] py-1 px-2 text-right font-bold whitespace-nowrap">
                    Total Contrato
                  </th>
                  <th className="border border-[#475569] py-1 px-2 text-right font-bold whitespace-nowrap">
                    Saldo
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="font-bold">
                  <td className="border border-[#1e293b] py-1.5 px-2 bg-[#f8fafc]">
                    Total Neto por EP
                  </td>
                  {eps.map((ep) => {
                    const val = summary.epTotals[ep.id] ?? 0;
                    return (
                      <td
                        key={ep.id}
                        className="border border-[#1e293b] py-1.5 px-1.5 text-right tabular-nums whitespace-nowrap bg-[#fef08a]"
                      >
                        {val > 0 ? formatMoney(val) : "$ -"}
                      </td>
                    );
                  })}
                  <td className="border border-[#1e293b] py-1.5 px-2 text-right tabular-nums whitespace-nowrap bg-[#dcfce7]">
                    {formatMoney(summary.totalExecuted)}
                  </td>
                  <td className="border border-[#1e293b] py-1.5 px-2 text-right tabular-nums whitespace-nowrap bg-[#f8fafc]">
                    {formatMoney(summary.totalContracted)}
                  </td>
                  <td className="border border-[#1e293b] py-1.5 px-2 text-right tabular-nums whitespace-nowrap bg-[#f8fafc]">
                    {formatMoney(summary.totalRemaining)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </div>,
    document.body
  );
}
