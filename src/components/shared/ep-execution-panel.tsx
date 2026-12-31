"use client";

import * as React from "react";
import {
  Check,
  CreditCard,
  FileText,
  List,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Table,
  Trash,
  X,
} from "@/components/icons";
import { InlineServiceAdder } from "@/components/shared/inline-service-adder";
import { InlineServiceEditor } from "@/components/shared/inline-service-editor";
import { ServiceStatusPicker } from "@/components/shared/service-status-picker";
import { Button } from "@/components/ui/button";
import { EmptyState, Panel, PanelHeader, SegmentedControl } from "@/components/ui/primitives";
import { ProgressBar } from "@/components/ui/progress-bar";
import {
  calculateProjectEpSummary,
  formatMoney,
  formatNumber,
  formatQty,
  formatShortDate,
  groupServicesForEp,
  serviceEpExecuted,
  serviceSubtotal,
} from "@/domain/finance";
import type {
  Payment,
  Project,
  ProjectEp,
  ProjectService,
  ServiceCatalogItem,
  ServiceStatus,
  Worker,
} from "@/domain/types";
import { cn, normalizeText } from "@/lib/utils";
import type { ProjectServiceInput } from "@/lib/validation";

function epUnitDisplay(unit: string): string {
  if (unit === "m²") return "M2";
  if (unit === "ml") return "ML";
  if (unit === "unid") return "UN";
  if (unit === "peldaño") return "PELD";
  if (unit === "global") return "GL";
  return unit.toUpperCase();
}

function isEpCollected(ep: ProjectEp, payments: Payment[]): boolean {
  const target = normalizeText(ep.label);
  const compact = target.replace(/\s+/g, "");
  return payments.some((p) => {
    const note = normalizeText(p.note);
    if (!note) return false;
    const noteCompact = note.replace(/\s+/g, "");
    const regex = new RegExp(`(^|[^a-z0-9])${target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`);
    const compactRegex = new RegExp(`(^|[^a-z0-9])${compact.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`);
    return regex.test(note) || compactRegex.test(noteCompact);
  });
}

function EpAmountInput({
  value,
  ariaLabel,
  onCommit,
  compact = false,
}: {
  value: number;
  ariaLabel: string;
  onCommit: (nextAmount: number) => void;
  compact?: boolean;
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

  if (compact) {
    return (
      <input
        type="text"
        inputMode="numeric"
        aria-label={ariaLabel}
        value={
          focused
            ? shown > 0
              ? String(shown)
              : ""
            : shown > 0
              ? formatMoney(shown)
              : ""
        }
        placeholder="—"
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
          "w-full min-w-[78px] h-7 px-1.5 rounded text-right tabular-nums text-xs transition-colors",
          "border border-transparent hover:border-[var(--input-border)] hover:bg-[var(--input-bg)]",
          "focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--input-bg)] focus:ring-2 focus:ring-[var(--brand-soft)]",
          shown > 0
            ? "text-[var(--foreground)] font-medium"
            : "text-[var(--muted-foreground)]/60"
        )}
      />
    );
  }

  return (
    <div className="relative w-[124px] sm:w-[132px]">
      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)]">
        $
      </span>
      <input
        type="text"
        inputMode="numeric"
        aria-label={ariaLabel}
        placeholder="0"
        value={shown > 0 ? formatNumber(shown) : ""}
        onFocus={() => setDraft(value)}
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
          "w-full h-9 sm:h-8 rounded-md border bg-[var(--input-bg)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 tabular-nums text-right pl-6 pr-2.5 text-sm sm:text-xs transition-shadow focus:outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-soft)]",
          shown > 0
            ? "border-[var(--brand)]/60 font-medium"
            : "border-[var(--input-border)]"
        )}
      />
    </div>
  );
}

export interface EpExecutionPanelProps {
  project: Project;
  payments: Payment[];
  workers: Worker[];
  catalog: ServiceCatalogItem[];
  onAddEp: () => Promise<ProjectEp>;
  onUpdateEp: (
    epId: string,
    patch: Partial<Pick<ProjectEp, "label" | "date" | "note">>
  ) => Promise<void>;
  onDeleteEp: (ep: ProjectEp) => Promise<void>;
  onUpdateAllocation: (
    service: ProjectService,
    epId: string,
    amount: number
  ) => Promise<void>;
  onStatusChange: (
    serviceId: string,
    status: ServiceStatus,
    assignedWorkerId: string | null
  ) => Promise<void> | void;
  onCreateWorker: (fullName: string) => Promise<Worker>;
  onCreateCatalogItem: (input: {
    name: string;
    defaultSection?: string;
    unit: string;
  }) => Promise<ServiceCatalogItem>;
  onAddService: (input: ProjectServiceInput) => Promise<void> | void;
  onInlineUpdateService: (
    serviceId: string,
    patch: Partial<ProjectServiceInput>
  ) => Promise<void> | void;
  onDeleteService: (service: ProjectService) => void;
  onCollectEp: (ep: ProjectEp, amount: number) => void;
  onOpenPdf: () => void;
}

export function EpExecutionPanel({
  project,
  payments,
  workers,
  catalog,
  onAddEp,
  onUpdateEp,
  onDeleteEp,
  onUpdateAllocation,
  onStatusChange,
  onCreateWorker,
  onCreateCatalogItem,
  onAddService,
  onInlineUpdateService,
  onDeleteService,
  onCollectEp,
  onOpenPdf,
}: EpExecutionPanelProps) {
  const eps = React.useMemo(() => project.eps ?? [], [project.eps]);
  const [viewMode, setViewMode] = React.useState<"por_ep" | "matriz">("por_ep");
  const [selectedEpId, setSelectedEpId] = React.useState<string>(
    () => eps[eps.length - 1]?.id ?? ""
  );
  const [editingServiceId, setEditingServiceId] = React.useState<string | null>(
    null
  );
  const [addingService, setAddingService] = React.useState(false);
  const [areaFilter, setAreaFilter] = React.useState<string>("all");
  const [itemFilter, setItemFilter] = React.useState<"all" | "active_ep" | "pending">("all");
  const [search, setSearch] = React.useState("");
  const [addingEp, setAddingEp] = React.useState(false);

  const validEpIds = React.useMemo(() => new Set(eps.map((e) => e.id)), [eps]);
  const summary = React.useMemo(() => calculateProjectEpSummary(project), [project]);
  const allBlocks = React.useMemo(
    () => groupServicesForEp(project.services, eps),
    [project.services, eps]
  );

  const areaNames = React.useMemo(() => allBlocks.map((b) => b.area), [allBlocks]);
  const existingSections = React.useMemo(
    () =>
      Array.from(
        new Set(project.services.map((s) => s.section).filter(Boolean) as string[])
      ),
    [project.services]
  );
  const activeEp = eps.find((e) => e.id === selectedEpId) ?? eps[eps.length - 1];
  const activeEpTotal = activeEp ? summary.epTotals[activeEp.id] ?? 0 : 0;
  const activeEpPaid = activeEp ? isEpCollected(activeEp, payments) : false;

  const normalizedSearch = normalizeText(search);

  const filteredBlocks = React.useMemo(() => {
    return allBlocks
      .filter((block) => areaFilter === "all" || block.area === areaFilter)
      .map((block) => {
        const sections = block.sections
          .map((sec) => {
            const services = sec.services.filter((srv) => {
              if (normalizedSearch) {
                const hay = normalizeText(
                  `${srv.itemCode ?? ""} ${srv.name} ${sec.section} ${block.area}`
                );
                if (!hay.includes(normalizedSearch)) return false;
              }
              if (viewMode === "por_ep" && activeEp) {
                if (itemFilter === "active_ep") {
                  return (srv.epAllocations?.[activeEp.id] ?? 0) > 0;
                }
                if (itemFilter === "pending") {
                  const sub = serviceSubtotal(srv);
                  const exec = serviceEpExecuted(srv, validEpIds);
                  return sub > 0 && exec < sub;
                }
              }
              return true;
            });
            return { ...sec, services };
          })
          .filter((sec) => sec.services.length > 0);
        return { ...block, sections };
      })
      .filter((block) => block.sections.length > 0);
  }, [
    allBlocks,
    areaFilter,
    normalizedSearch,
    viewMode,
    activeEp,
    itemFilter,
    validEpIds,
  ]);

  const handleAddEp = async () => {
    setAddingEp(true);
    try {
      const created = await onAddEp();
      setSelectedEpId(created.id);
      if (itemFilter === "active_ep") {
        setItemFilter("all");
      }
    } finally {
      setAddingEp(false);
    }
  };

  return (
    <Panel className="overflow-hidden">
      <PanelHeader
        title="Ejecución del proyecto (EP)"
        right={
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <SegmentedControl
              value={viewMode}
              onChange={setViewMode}
              options={[
                {
                  value: "por_ep",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <List size={13} />
                      Por EP
                    </span>
                  ),
                },
                {
                  value: "matriz",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Table size={13} />
                      Matriz
                    </span>
                  ),
                },
              ]}
            />
            <Button variant="outline" size="sm" onClick={onOpenPdf}>
              <FileText size={14} />
              <span className="hidden sm:inline">PDF EP</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setAddingService((prev) => !prev)}
            >
              <Plus size={13} />
              Partida
            </Button>
          </div>
        }
      />

      {addingService ? (
        <InlineServiceAdder
          catalog={catalog}
          showEpFields
          existingAreas={areaNames}
          existingSections={existingSections}
          defaultArea={
            areaFilter !== "all"
              ? areaFilter
              : areaNames[areaNames.length - 1] ?? "Primer Piso"
          }
          defaultSection={
            existingSections[existingSections.length - 1] ?? "1. Tabiquería"
          }
          onCreateCatalogItem={onCreateCatalogItem}
          onAdd={onAddService}
          onCancel={() => setAddingService(false)}
        />
      ) : null}

      {/* Top Execution Progress Strip */}
      <div className="px-4 py-3.5 border-b border-[var(--border)] bg-[var(--sidebar)]/35 space-y-3">
        <div className="grid grid-cols-3 gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
              Contratado
            </div>
            <div className="text-sm sm:text-base font-semibold tabular-nums mt-0.5">
              {formatMoney(summary.totalContracted)}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
              Ejecutado ({Math.round(summary.progressPct)}%)
            </div>
            <div
              className="text-sm sm:text-base font-semibold tabular-nums mt-0.5"
              style={{ color: "var(--brand)" }}
            >
              {formatMoney(summary.totalExecuted)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
              Por ejecutar
            </div>
            <div className="text-sm sm:text-base font-semibold tabular-nums mt-0.5 text-[var(--muted-foreground)]">
              {formatMoney(summary.totalRemaining)}
            </div>
          </div>
        </div>
        <ProgressBar percent={summary.progressPct} color="var(--brand)" />
      </div>

      {/* EP Selector Strip */}
      <div className="px-4 py-3 border-b border-[var(--border)] space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mb-1">
          {eps.map((ep) => {
            const epTotal = summary.epTotals[ep.id] ?? 0;
            const collected = isEpCollected(ep, payments);
            const active = viewMode === "por_ep" && activeEp?.id === ep.id;
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => {
                  setSelectedEpId(ep.id);
                  if (viewMode !== "por_ep") setViewMode("por_ep");
                }}
                className={cn(
                  "shrink-0 px-2.5 py-1.5 rounded-md border text-left transition-colors cursor-pointer",
                  active
                    ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--foreground)]"
                    : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
                )}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <span>{ep.label}</span>
                  {collected ? (
                    <span
                      title="Cobro registrado"
                      className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full"
                      style={{
                        backgroundColor: "color-mix(in srgb, var(--success) 18%, transparent)",
                        color: "var(--success)",
                      }}
                    >
                      <Check size={9} weight="bold" />
                    </span>
                  ) : null}
                </div>
                <div className="text-[11px] tabular-nums opacity-85">
                  {formatMoney(epTotal)}
                </div>
              </button>
            );
          })}

          <Button
            variant="outline"
            size="sm"
            disabled={addingEp}
            onClick={handleAddEp}
            className="shrink-0 h-[44px] border-dashed"
          >
            <Plus size={14} />
            Nuevo EP
          </Button>
        </div>

        {/* Active EP Action Banner (only in Por EP mode when an EP exists) */}
        {viewMode === "por_ep" && activeEp ? (
          <div className="rounded-md border border-[var(--border)] bg-[var(--sidebar)]/50 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[var(--brand-soft)] text-[var(--brand)]">
                {activeEp.label}
              </span>
              <input
                type="date"
                aria-label={`Fecha de ${activeEp.label}`}
                value={activeEp.date}
                onChange={(e) =>
                  onUpdateEp(activeEp.id, { date: e.target.value })
                }
                className="h-8 px-2 rounded-md border border-[var(--input-border)] bg-[var(--input-bg)] text-xs text-[var(--foreground)] tabular-nums"
              />
              <div className="text-xs text-[var(--muted-foreground)]">
                Total período:{" "}
                <span className="font-semibold text-[var(--foreground)] tabular-nums">
                  {formatMoney(activeEpTotal)}
                </span>
              </div>
              {activeEpPaid ? (
                <span
                  className="inline-flex items-center gap-1 text-xs font-medium"
                  style={{ color: "var(--success)" }}
                >
                  <Check size={13} weight="bold" />
                  Cobrado
                </span>
              ) : activeEpTotal > 0 ? (
                <span
                  className="text-xs font-medium"
                  style={{ color: "var(--warning)" }}
                >
                  Por cobrar
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5">
              {activeEpTotal > 0 ? (
                <Button
                  variant={activeEpPaid ? "outline" : "primary"}
                  size="sm"
                  onClick={() => onCollectEp(activeEp, activeEpTotal)}
                >
                  <CreditCard size={14} />
                  {activeEpPaid
                    ? `Registrar cobro ${activeEp.label}`
                    : `Cobrar ${activeEp.label}`}
                </Button>
              ) : null}
              <Button
                variant="danger"
                size="icon"
                aria-label={`Eliminar ${activeEp.label}`}
                title={`Eliminar ${activeEp.label}`}
                onClick={() => onDeleteEp(activeEp)}
              >
                <Trash size={14} />
              </Button>
            </div>
          </div>
        ) : null}

        {/* Area Filter, Quick Filter & Search */}
        {project.services.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {areaNames.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAreaFilter("all")}
                    className={cn(
                      "h-7 px-2.5 rounded-full text-xs border transition-colors cursor-pointer",
                      areaFilter === "all"
                        ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--foreground)] font-medium"
                        : "border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    )}
                  >
                    Todos ({project.services.length})
                  </button>
                  {allBlocks.map((b) => (
                    <button
                      key={b.area}
                      type="button"
                      onClick={() => setAreaFilter(b.area)}
                      className={cn(
                        "h-7 px-2.5 rounded-full text-xs border transition-colors cursor-pointer",
                        areaFilter === b.area
                          ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--foreground)] font-medium"
                          : "border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      )}
                    >
                      {b.area}
                    </button>
                  ))}
                </>
              ) : null}
            </div>

            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
              {viewMode === "por_ep" && activeEp ? (
                <div className="inline-flex rounded-md border border-[var(--border)] p-0.5 bg-[var(--sidebar)]/60 text-xs">
                  {(
                    [
                      ["all", "Todas"],
                      ["active_ep", `En ${activeEp.label}`],
                      ["pending", "Con saldo"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setItemFilter(key)}
                      className={cn(
                        "h-6 px-2 rounded transition-colors cursor-pointer whitespace-nowrap",
                        itemFilter === key
                          ? "bg-[var(--card)] text-[var(--foreground)] font-medium shadow-xs"
                          : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="relative flex-1 sm:w-52 sm:flex-none">
                <MagnifyingGlass
                  size={13}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar código o partida..."
                  className="w-full h-7 pl-7 pr-7 rounded-md border border-[var(--input-border)] bg-[var(--input-bg)] text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/75 focus:outline-none focus:border-[var(--brand)]"
                />
                {search ? (
                  <button
                    type="button"
                    aria-label="Limpiar búsqueda"
                    onClick={() => setSearch("")}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                  >
                    <X size={11} />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Body Content */}
      {project.services.length === 0 ? (
        <EmptyState
          text="Aún no hay partidas cargadas en este encargo."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAddingService(true)}
            >
              <Plus size={14} />
              Agregar primera partida
            </Button>
          }
        />
      ) : eps.length === 0 ? (
        <EmptyState
          text="Crea el primer Estado de Pago (EP 1) para registrar avances de obra."
          action={
            <Button variant="primary" size="sm" onClick={handleAddEp}>
              <Plus size={14} />
              Crear EP 1
            </Button>
          }
        />
      ) : filteredBlocks.length === 0 ? (
        <EmptyState
          text="Ninguna partida coincide con el filtro actual."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setAreaFilter("all");
                setItemFilter("all");
                setSearch("");
              }}
            >
              Mostrar todas
            </Button>
          }
        />
      ) : viewMode === "por_ep" && activeEp ? (
        /* ───────── VISTA POR EP (Mobile-first & Desktop friendly) ───────── */
        <div className="divide-y divide-[var(--border)]">
          {filteredBlocks.map((block) => {
            const blockPct =
              block.totalNet > 0
                ? Math.min(100, Math.round((block.executedTotal / block.totalNet) * 100))
                : 0;
            const blockActiveEpTotal = block.epTotals[activeEp.id] ?? 0;

            return (
              <div key={block.area}>
                {/* Area Header */}
                <div className="px-4 py-2.5 bg-[var(--sidebar)] border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-bold uppercase tracking-wide text-[var(--foreground)]">
                      {block.area}
                    </span>
                    <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
                      {blockPct}% ejecutado
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs tabular-nums">
                    <span className="text-[var(--muted-foreground)]">
                      Neto{" "}
                      <span className="font-semibold text-[var(--foreground)]">
                        {formatMoney(block.totalNet)}
                      </span>
                    </span>
                    <span style={{ color: "var(--brand)" }} className="font-semibold">
                      {activeEp.label}: {formatMoney(blockActiveEpTotal)}
                    </span>
                  </div>
                </div>

                {/* Sections inside Area */}
                {block.sections.map((sec) => (
                  <div key={`${block.area}-${sec.section}`}>
                    <div className="px-4 py-1.5 bg-[var(--sidebar)]/40 border-b border-[var(--border)] flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[var(--muted-foreground)] uppercase tracking-wide">
                        {sec.section}
                      </span>
                      <span className="tabular-nums text-[var(--muted-foreground)]">
                        {formatMoney(sec.subtotal)}
                      </span>
                    </div>

                    <div className="divide-y divide-[var(--border)]">
                      {sec.services.map((srv) => {
                        if (editingServiceId === srv.id) {
                          return (
                            <InlineServiceEditor
                              key={srv.id}
                              service={srv}
                              showEpFields
                              existingAreas={areaNames}
                              existingSections={existingSections}
                              onSave={async (patch) => {
                                await onInlineUpdateService(srv.id, patch);
                                setEditingServiceId(null);
                              }}
                              onCancel={() => setEditingServiceId(null)}
                            />
                          );
                        }
                        const total = serviceSubtotal(srv);
                        const activeVal = Math.max(
                          0,
                          Math.round(Number(srv.epAllocations?.[activeEp.id]) || 0)
                        );
                        const executed = serviceEpExecuted(srv, validEpIds);
                        const otherEpsExecuted = Math.max(0, executed - activeVal);
                        const remaining = Math.max(0, total - executed);
                        const maxForActive = Math.max(0, total - otherEpsExecuted);
                        const exceedsTotal = total > 0 && executed > total;
                        const isComplete = total > 0 && executed >= total;
                        const otherEps = eps.filter(
                          (e) =>
                            e.id !== activeEp.id &&
                            (srv.epAllocations?.[e.id] ?? 0) > 0
                        );

                        return (
                          <div
                            key={srv.id}
                            className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-[var(--surface-hover)]/45 transition-colors"
                          >
                            {/* Left info */}
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-start gap-2">
                                {srv.itemCode ? (
                                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-[var(--sidebar)] border border-[var(--border)] font-mono text-[11px] font-medium text-[var(--muted-foreground)] tabular-nums">
                                    {srv.itemCode}
                                  </span>
                                ) : null}
                                <span className="text-[13px] font-medium leading-snug">
                                  {srv.name}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[var(--muted-foreground)] tabular-nums">
                                <span>
                                  {formatQty(srv.unit === "global" ? 1 : srv.qty)}{" "}
                                  {epUnitDisplay(srv.unit)} × {formatMoney(srv.unitPrice)} ={" "}
                                  <span className="font-medium text-[var(--foreground)]">
                                    {formatMoney(total)}
                                  </span>
                                </span>

                                {total === 0 ? (
                                  <span>· Sin monto</span>
                                ) : exceedsTotal ? (
                                  <span style={{ color: "var(--warning)" }} className="font-medium">
                                    · Supera partida ({formatMoney(executed)})
                                  </span>
                                ) : isComplete ? (
                                  <span
                                    style={{ color: "var(--success)" }}
                                    className="font-medium inline-flex items-center gap-0.5"
                                  >
                                    <Check size={11} weight="bold" />
                                    100% ejecutado
                                  </span>
                                ) : executed > 0 ? (
                                  <span>
                                    · Ejecutado {formatMoney(executed)} ·{" "}
                                    <span className="text-[var(--foreground)]">
                                      Saldo {formatMoney(remaining)}
                                    </span>
                                  </span>
                                ) : (
                                  <span>· Pendiente</span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                <ServiceStatusPicker
                                  status={srv.status}
                                  assignedWorkerId={srv.assignedWorkerId}
                                  workers={workers}
                                  onChange={(nextStatus, nextWorkerId) =>
                                    onStatusChange(
                                      srv.id,
                                      nextStatus,
                                      nextWorkerId
                                    )
                                  }
                                  onCreateWorker={onCreateWorker}
                                />
                                {otherEps.map((oe) => (
                                  <span
                                    key={oe.id}
                                    className="inline-flex items-center px-1.5 py-0.5 rounded bg-[var(--sidebar)] text-[11px] text-[var(--muted-foreground)] tabular-nums"
                                  >
                                    {oe.label}:{" "}
                                    {formatMoney(srv.epAllocations?.[oe.id] ?? 0)}
                                  </span>
                                ))}
                              </div>
                            </div>

                            {/* Right controls for active EP */}
                            <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0">
                              <div className="flex items-center gap-1.5">
                                <EpAmountInput
                                  value={activeVal}
                                  ariaLabel={`${activeEp.label} para ${srv.name}`}
                                  onCommit={(amt) =>
                                    onUpdateAllocation(srv, activeEp.id, amt)
                                  }
                                />

                                {remaining > 0 && maxForActive > activeVal ? (
                                  <button
                                    type="button"
                                    title={`Completar saldo (${formatMoney(maxForActive)}) en ${activeEp.label}`}
                                    onClick={() =>
                                      onUpdateAllocation(
                                        srv,
                                        activeEp.id,
                                        maxForActive
                                      )
                                    }
                                    className="h-9 sm:h-8 px-2 rounded-md border border-[var(--input-border)] bg-[var(--input-bg)] text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer transition-colors whitespace-nowrap"
                                  >
                                    {otherEpsExecuted === 0 ? "100%" : "Saldo"}
                                  </button>
                                ) : activeVal > 0 ? (
                                  <button
                                    type="button"
                                    title={`Dejar en $0 en ${activeEp.label}`}
                                    aria-label={`Quitar avance en ${activeEp.label}`}
                                    onClick={() =>
                                      onUpdateAllocation(srv, activeEp.id, 0)
                                    }
                                    className="h-9 sm:h-8 w-8 rounded-md border border-[var(--input-border)] bg-[var(--input-bg)] inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer transition-colors"
                                  >
                                    <X size={13} />
                                  </button>
                                ) : (
                                  <div className="w-[46px] hidden sm:block" />
                                )}
                              </div>

                              <div className="inline-flex items-center gap-0.5 pl-1 border-l border-[var(--border)]">
                                <button
                                  type="button"
                                  aria-label="Editar partida"
                                  title="Editar en línea"
                                  onClick={() => setEditingServiceId(srv.id)}
                                  className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                                >
                                  <PencilSimple size={14} />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Eliminar partida"
                                  title="Eliminar partida"
                                  onClick={() => onDeleteService(srv)}
                                  className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                                >
                                  <Trash size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        /* ───────── VISTA MATRIZ COMPLETA (Spreadsheet por bloque + EP 1..N) ───────── */
        <div className="divide-y divide-[var(--border)]">
          {filteredBlocks.map((block) => (
            <div key={block.area} className="overflow-x-auto">
              <table className="w-full border-collapse text-xs min-w-[780px]">
                <thead>
                  <tr className="bg-[var(--sidebar)] border-b border-[var(--border)] text-[var(--muted-foreground)]">
                    <th className="py-2 px-3 text-left font-semibold sticky left-0 z-10 bg-[var(--sidebar)] min-w-[230px] border-r border-[var(--border)]">
                      {block.area.toUpperCase()}
                    </th>
                    <th className="py-2 px-2 text-right font-medium w-16">Cant.</th>
                    <th className="py-2 px-1.5 text-center font-medium w-11">UD</th>
                    <th className="py-2 px-2 text-right font-medium w-24">PU</th>
                    <th className="py-2 px-2 text-right font-semibold w-24 bg-[var(--warning-soft)] text-[var(--foreground)]">
                      Total
                    </th>
                    {eps.map((ep) => (
                      <th
                        key={ep.id}
                        className="py-2 px-1.5 text-right font-semibold min-w-[88px] whitespace-nowrap"
                      >
                        <div>{ep.label}</div>
                        <div className="text-[10px] font-normal opacity-75">
                          {formatShortDate(ep.date)}
                        </div>
                      </th>
                    ))}
                    <th className="py-2 px-2.5 text-right font-medium min-w-[88px]">
                      Saldo
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {block.sections.map((sec) => (
                    <React.Fragment key={`${block.area}-${sec.section}`}>
                      <tr className="bg-[var(--sidebar)]/45">
                        <td
                          colSpan={5 + eps.length + 1}
                          className="py-1.5 px-3 font-semibold uppercase tracking-wide text-[11px] text-[var(--muted-foreground)]"
                        >
                          {sec.section}
                        </td>
                      </tr>
                      {sec.services.map((srv) => {
                        if (editingServiceId === srv.id) {
                          return (
                            <tr key={srv.id}>
                              <td colSpan={5 + eps.length + 1} className="p-0">
                                <InlineServiceEditor
                                  service={srv}
                                  showEpFields
                                  existingAreas={areaNames}
                                  existingSections={existingSections}
                                  onSave={async (patch) => {
                                    await onInlineUpdateService(srv.id, patch);
                                    setEditingServiceId(null);
                                  }}
                                  onCancel={() => setEditingServiceId(null)}
                                />
                              </td>
                            </tr>
                          );
                        }
                        const total = serviceSubtotal(srv);
                        const executed = serviceEpExecuted(srv, validEpIds);
                        const remaining = Math.max(0, total - executed);
                        return (
                          <tr
                            key={srv.id}
                            className="hover:bg-[var(--surface-hover)]/45 transition-colors"
                          >
                            <td className="py-1.5 px-3 sticky left-0 z-10 bg-[var(--card)] border-r border-[var(--border)]">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {srv.itemCode ? (
                                    <span className="font-mono text-[11px] text-[var(--muted-foreground)] shrink-0">
                                      {srv.itemCode}
                                    </span>
                                  ) : null}
                                  <span className="truncate" title={srv.name}>
                                    {srv.name}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  aria-label="Editar partida"
                                  title="Editar en línea"
                                  onClick={() => setEditingServiceId(srv.id)}
                                  className="shrink-0 w-6 h-6 rounded inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                                >
                                  <PencilSimple size={12} />
                                </button>
                              </div>
                            </td>
                            <td className="py-1.5 px-2 text-right tabular-nums text-[var(--muted-foreground)]">
                              {formatQty(srv.unit === "global" ? 1 : srv.qty)}
                            </td>
                            <td className="py-1.5 px-1.5 text-center text-[var(--muted-foreground)]">
                              {epUnitDisplay(srv.unit)}
                            </td>
                            <td className="py-1.5 px-2 text-right tabular-nums text-[var(--muted-foreground)]">
                              {formatMoney(srv.unitPrice)}
                            </td>
                            <td className="py-1.5 px-2 text-right tabular-nums font-medium bg-[var(--warning-soft)]/60">
                              {formatMoney(total)}
                            </td>
                            {eps.map((ep) => (
                              <td key={ep.id} className="py-1 px-1">
                                <EpAmountInput
                                  compact
                                  value={srv.epAllocations?.[ep.id] ?? 0}
                                  ariaLabel={`${ep.label} · ${srv.name}`}
                                  onCommit={(amt) =>
                                    onUpdateAllocation(srv, ep.id, amt)
                                  }
                                />
                              </td>
                            ))}
                            <td
                              className="py-1.5 px-2.5 text-right tabular-nums"
                              style={
                                remaining === 0 && total > 0
                                  ? { color: "var(--success)" }
                                  : undefined
                              }
                            >
                              {remaining === 0 && total > 0
                                ? "Listo"
                                : formatMoney(remaining)}
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-[var(--sidebar)]/70 border-t border-[var(--border)] font-semibold">
                    <td
                      colSpan={4}
                      className="py-2 px-3 sticky left-0 z-10 bg-[var(--sidebar)] border-r border-[var(--border)]"
                    >
                      Total Neto · {block.area}
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums bg-[var(--warning-soft)]">
                      {formatMoney(block.totalNet)}
                    </td>
                    {eps.map((ep) => {
                      const val = block.epTotals[ep.id] ?? 0;
                      return (
                        <td
                          key={ep.id}
                          className="py-2 px-2 text-right tabular-nums"
                        >
                          {val > 0 ? formatMoney(val) : "—"}
                        </td>
                      );
                    })}
                    <td className="py-2 px-2.5 text-right tabular-nums text-[var(--muted-foreground)]">
                      {formatMoney(Math.max(0, block.totalNet - block.executedTotal))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ))}

          {/* Consolidated Summary Strip across all blocks */}
          <div className="overflow-x-auto bg-[var(--sidebar)]/50">
            <table className="w-full border-collapse text-xs min-w-[780px]">
              <tbody>
                <tr className="font-semibold">
                  <td className="py-2.5 px-3 min-w-[230px] border-r border-[var(--border)]">
                    Resumen consolidado ({allBlocks.length}{" "}
                    {allBlocks.length === 1 ? "bloque" : "bloques"})
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums whitespace-nowrap">
                    Contratado: {formatMoney(summary.totalContracted)}
                  </td>
                  {eps.map((ep) => {
                    const val = summary.epTotals[ep.id] ?? 0;
                    const collected = isEpCollected(ep, payments);
                    return (
                      <td
                        key={ep.id}
                        className="py-2.5 px-2 text-right tabular-nums whitespace-nowrap bg-[var(--warning-soft)]"
                      >
                        <div className="text-[10px] font-medium text-[var(--muted-foreground)] inline-flex items-center justify-end gap-1">
                          <span>{ep.label}</span>
                          {collected ? (
                            <Check
                              size={10}
                              weight="bold"
                              style={{ color: "var(--success)" }}
                            />
                          ) : null}
                        </div>
                        <div>{formatMoney(val)}</div>
                      </td>
                    );
                  })}
                  <td className="py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap">
                    <div className="text-[10px] font-medium text-[var(--muted-foreground)]">
                      Saldo
                    </div>
                    <div>{formatMoney(summary.totalRemaining)}</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Panel>
  );
}
