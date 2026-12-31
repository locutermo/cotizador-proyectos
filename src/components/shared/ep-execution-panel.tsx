"use client";

import * as React from "react";
import {
  Check,
  CreditCard,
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
import { InlineMoneyCell } from "@/components/ui/inline-edit";
import { EmptyState, Panel, SegmentedControl } from "@/components/ui/primitives";
import { Select } from "@/components/ui/select";
import {
  calculateProjectEpSummary,
  formatMoney,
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
    const regex = new RegExp(
      `(^|[^a-z0-9])${target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`
    );
    const compactRegex = new RegExp(
      `(^|[^a-z0-9])${compact.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`
    );
    return regex.test(note) || compactRegex.test(noteCompact);
  });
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
  const [itemFilter, setItemFilter] = React.useState<
    "all" | "active_ep" | "pending"
  >("all");
  const [search, setSearch] = React.useState("");
  const [addingEp, setAddingEp] = React.useState(false);

  const validEpIds = React.useMemo(() => new Set(eps.map((e) => e.id)), [eps]);
  const summary = React.useMemo(
    () => calculateProjectEpSummary(project),
    [project]
  );
  const allBlocks = React.useMemo(
    () => groupServicesForEp(project.services, eps),
    [project.services, eps]
  );

  const areaNames = React.useMemo(
    () => allBlocks.map((b) => b.area),
    [allBlocks]
  );
  const existingSections = React.useMemo(
    () =>
      Array.from(
        new Set(
          project.services.map((s) => s.section).filter(Boolean) as string[]
        )
      ),
    [project.services]
  );

  const activeEp =
    eps.find((e) => e.id === selectedEpId) ?? eps[eps.length - 1];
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
      {/* Layer 1: Calm Header + Subtle 2px Progress Bar */}
      <div className="relative px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)]">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <h2 className="text-[13px] font-semibold">Ejecución (EP)</h2>
            <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
              <strong className="font-medium text-[var(--brand)]">
                {Math.round(summary.progressPct)}%
              </strong>{" "}
              · {formatMoney(summary.totalExecuted)} de{" "}
              {formatMoney(summary.totalContracted)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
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
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAddingService((prev) => !prev)}
          >
            <Plus size={13} />
            Partida
          </Button>
        </div>

        {/* Sleek hairline progress bar integrated into bottom border */}
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-transparent">
          <div
            className="h-full transition-[width] duration-300"
            style={{
              width: `${Math.min(100, summary.progressPct)}%`,
              backgroundColor: "var(--brand)",
            }}
          />
        </div>
      </div>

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

      {/* Layer 2: Flat Underline EP Tabs + Light Period Action Line */}
      <div className="border-b border-[var(--border)]">
        <div className="px-4 flex items-center gap-1 overflow-x-auto border-b border-[var(--border)]/60">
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
                  "relative shrink-0 px-3 py-2.5 text-left transition-colors cursor-pointer",
                  active
                    ? "text-[var(--foreground)]"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                )}
              >
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <span>{ep.label}</span>
                  {collected ? (
                    <Check
                      size={11}
                      weight="bold"
                      style={{ color: "var(--success)" }}
                    />
                  ) : null}
                </div>
                <div className="text-[11px] tabular-nums text-[var(--muted-foreground)] mt-0.5">
                  {formatMoney(epTotal)}
                </div>
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-2 right-2 h-[2px] rounded-t bg-[var(--brand)]"
                  />
                ) : null}
              </button>
            );
          })}

          <button
            type="button"
            disabled={addingEp}
            onClick={handleAddEp}
            className="shrink-0 ml-1 px-2.5 py-2 rounded-md text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus size={13} />
            Nuevo EP
          </button>
        </div>

        {/* Active EP Quiet Strip */}
        {viewMode === "por_ep" && activeEp ? (
          <div className="px-4 py-2.5 bg-[var(--sidebar)]/35 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <span className="font-semibold text-[var(--foreground)]">
                {activeEp.label}
              </span>
              <input
                type="date"
                aria-label={`Fecha de ${activeEp.label}`}
                value={activeEp.date}
                onChange={(e) =>
                  onUpdateEp(activeEp.id, { date: e.target.value })
                }
                className="h-7 px-2 rounded border border-transparent hover:border-[var(--input-border)] focus:border-[var(--brand)] bg-transparent focus:bg-[var(--input-bg)] text-xs text-[var(--muted-foreground)] focus:text-[var(--foreground)] tabular-nums focus:outline-none"
              />
              <span className="tabular-nums font-semibold text-[var(--foreground)]">
                {formatMoney(activeEpTotal)}
              </span>
              {activeEpPaid ? (
                <span
                  className="inline-flex items-center gap-1 font-medium"
                  style={{ color: "var(--success)" }}
                >
                  <Check size={12} weight="bold" />
                  Cobrado
                </span>
              ) : activeEpTotal > 0 ? (
                <span style={{ color: "var(--warning)" }}>Por cobrar</span>
              ) : (
                <span className="text-[var(--muted-foreground)]">
                  Sin avances cargados
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {activeEpTotal > 0 ? (
                <Button
                  variant={activeEpPaid ? "ghost" : "primary"}
                  size="sm"
                  onClick={() => onCollectEp(activeEp, activeEpTotal)}
                >
                  <CreditCard size={13} />
                  {activeEpPaid
                    ? `Otro cobro`
                    : `Cobrar ${activeEp.label}`}
                </Button>
              ) : null}
              <button
                type="button"
                aria-label={`Eliminar ${activeEp.label}`}
                title={`Eliminar ${activeEp.label}`}
                onClick={() => onDeleteEp(activeEp)}
                className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer transition-colors"
              >
                <Trash size={14} />
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Layer 3: Single Unified Quiet Filter Row */}
      {project.services.length > 0 ? (
        <div className="px-4 py-2.5 border-b border-[var(--border)] flex flex-wrap items-center gap-2">
          {areaNames.length > 1 ? (
            <Select
              compact
              aria-label="Filtrar por bloque"
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className="w-auto min-w-[165px]"
            >
              <option value="all">
                Todos los bloques ({project.services.length})
              </option>
              {allBlocks.map((b) => (
                <option key={b.area} value={b.area}>
                  {b.area} (
                  {b.sections.reduce((acc, s) => acc + s.services.length, 0)})
                </option>
              ))}
            </Select>
          ) : null}

          {viewMode === "por_ep" && activeEp ? (
            <Select
              compact
              aria-label="Filtrar partidas"
              value={itemFilter}
              onChange={(e) =>
                setItemFilter(
                  e.target.value as "all" | "active_ep" | "pending"
                )
              }
              className="w-auto min-w-[140px]"
            >
              <option value="all">Todas las partidas</option>
              <option value="active_ep">Con avance en {activeEp.label}</option>
              <option value="pending">Con saldo pendiente</option>
            </Select>
          ) : null}

          <div className="relative flex-1 min-w-[170px]">
            <MagnifyingGlass
              size={13}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar código o partida..."
              className="w-full h-8 pl-7 pr-7 rounded-md border border-[var(--input-border)] bg-[var(--input-bg)] text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/70 focus:outline-none focus:border-[var(--brand)]"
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
      ) : null}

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
        /* ───────── VISTA POR EP (Calm, airy, click-to-edit) ───────── */
        <div className="divide-y divide-[var(--border)]">
          {filteredBlocks.map((block) => {
            const blockPct =
              block.totalNet > 0
                ? Math.min(
                    100,
                    Math.round((block.executedTotal / block.totalNet) * 100)
                  )
                : 0;
            const blockActiveEpTotal = block.epTotals[activeEp.id] ?? 0;

            return (
              <div key={block.area}>
                {/* Area Header */}
                <div className="px-4 py-2.5 bg-[var(--sidebar)]/70 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[var(--foreground)]">
                      {block.area}
                    </span>
                    <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
                      {blockPct}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs tabular-nums text-[var(--muted-foreground)]">
                    <span>Neto {formatMoney(block.totalNet)}</span>
                    {blockActiveEpTotal > 0 ? (
                      <span
                        style={{ color: "var(--brand)" }}
                        className="font-medium"
                      >
                        {activeEp.label}: {formatMoney(blockActiveEpTotal)}
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Sections inside Area */}
                {block.sections.map((sec) => (
                  <div key={`${block.area}-${sec.section}`}>
                    <div className="px-4 py-1.5 border-y border-[var(--border)]/60 flex items-center justify-between gap-2 text-[11px] text-[var(--muted-foreground)]">
                      <span className="font-medium uppercase tracking-wide">
                        {sec.section}
                      </span>
                      <span className="tabular-nums">
                        {formatMoney(sec.subtotal)}
                      </span>
                    </div>

                    <div className="divide-y divide-[var(--border)]/60">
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
                          Math.round(
                            Number(srv.epAllocations?.[activeEp.id]) || 0
                          )
                        );
                        const executed = serviceEpExecuted(srv, validEpIds);
                        const otherEpsExecuted = Math.max(
                          0,
                          executed - activeVal
                        );
                        const remaining = Math.max(0, total - executed);
                        const maxForActive = Math.max(
                          0,
                          total - otherEpsExecuted
                        );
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
                            className="group px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[var(--surface-hover)]/45 transition-colors"
                          >
                            {/* Left: Clean Code + Title + Single Quiet Meta Line */}
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-baseline gap-2">
                                {srv.itemCode ? (
                                  <span className="shrink-0 font-mono text-xs text-[var(--muted-foreground)] tabular-nums w-8">
                                    {srv.itemCode}
                                  </span>
                                ) : null}
                                <span className="text-[13px] font-medium leading-snug">
                                  {srv.name}
                                </span>
                              </div>

                              <div
                                className={cn(
                                  "flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--muted-foreground)] tabular-nums",
                                  srv.itemCode && "sm:pl-10"
                                )}
                              >
                                <span>
                                  {srv.unit === "global"
                                    ? `Global · ${formatMoney(total)}`
                                    : `${formatQty(srv.qty)} ${epUnitDisplay(srv.unit)} × ${formatMoney(srv.unitPrice)} = ${formatMoney(total)}`}
                                </span>

                                {total === 0 ? (
                                  <span>· Sin monto</span>
                                ) : exceedsTotal ? (
                                  <span
                                    style={{ color: "var(--warning)" }}
                                    className="font-medium"
                                  >
                                    · Supera partida ({formatMoney(executed)})
                                  </span>
                                ) : isComplete ? (
                                  <span style={{ color: "var(--success)" }}>
                                    · Completo
                                  </span>
                                ) : executed > 0 ? (
                                  <span>
                                    · Saldo{" "}
                                    <span className="text-[var(--foreground)]">
                                      {formatMoney(remaining)}
                                    </span>
                                  </span>
                                ) : null}

                                {otherEps.length > 0 ? (
                                  <span className="text-[11px] opacity-80">
                                    ·{" "}
                                    {otherEps
                                      .map(
                                        (oe) =>
                                          `${oe.label} ${formatMoney(
                                            srv.epAllocations?.[oe.id] ?? 0
                                          )}`
                                      )
                                      .join(", ")}
                                  </span>
                                ) : null}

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
                              </div>
                            </div>

                            {/* Right: Clean Click-to-Edit Amount + Hover Quick Actions */}
                            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pl-0 sm:pl-3">
                              <div className="flex items-center gap-1.5">
                                {remaining > 0 && maxForActive > activeVal ? (
                                  <button
                                    type="button"
                                    title={`Cargar ${formatMoney(maxForActive)} en ${activeEp.label}`}
                                    onClick={() =>
                                      onUpdateAllocation(
                                        srv,
                                        activeEp.id,
                                        maxForActive
                                      )
                                    }
                                    className="h-7 px-2 rounded text-[11px] font-medium text-[var(--brand)] hover:bg-[var(--brand-soft)] sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer transition-all whitespace-nowrap"
                                  >
                                    {otherEpsExecuted === 0 ? "+ 100%" : "+ Saldo"}
                                  </button>
                                ) : activeVal > 0 ? (
                                  <button
                                    type="button"
                                    title={`Dejar en $0 en ${activeEp.label}`}
                                    aria-label={`Quitar avance en ${activeEp.label}`}
                                    onClick={() =>
                                      onUpdateAllocation(srv, activeEp.id, 0)
                                    }
                                    className="h-7 w-7 rounded inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer transition-all"
                                  >
                                    <X size={12} />
                                  </button>
                                ) : null}

                                <InlineMoneyCell
                                  value={activeVal}
                                  bold={activeVal > 0}
                                  placeholder="— "
                                  ariaLabel={`${activeEp.label} para ${srv.name}`}
                                  onCommit={(amt) =>
                                    onUpdateAllocation(srv, activeEp.id, amt)
                                  }
                                  className="min-w-[84px]"
                                />
                              </div>

                              <div className="inline-flex items-center gap-0.5 sm:opacity-35 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  aria-label="Editar partida"
                                  title="Editar en línea"
                                  onClick={() => setEditingServiceId(srv.id)}
                                  className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                                >
                                  <PencilSimple size={14} />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Eliminar partida"
                                  title="Eliminar partida"
                                  onClick={() => onDeleteService(srv)}
                                  className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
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
        /* ───────── VISTA MATRIZ COMPLETA ───────── */
        <div className="divide-y divide-[var(--border)]">
          {filteredBlocks.map((block) => (
            <div key={block.area} className="overflow-x-auto">
              <table className="w-full border-collapse text-xs min-w-[780px]">
                <thead>
                  <tr className="bg-[var(--sidebar)] border-b border-[var(--border)] text-[var(--muted-foreground)]">
                    <th className="py-2.5 px-3 text-left font-semibold sticky left-0 z-10 bg-[var(--sidebar)] min-w-[230px] border-r border-[var(--border)]">
                      {block.area.toUpperCase()}
                    </th>
                    <th className="py-2.5 px-2 text-right font-medium w-16">
                      Cant.
                    </th>
                    <th className="py-2.5 px-1.5 text-center font-medium w-11">
                      UD
                    </th>
                    <th className="py-2.5 px-2 text-right font-medium w-24">
                      PU
                    </th>
                    <th className="py-2.5 px-2 text-right font-semibold w-24 bg-[var(--warning-soft)] text-[var(--foreground)]">
                      Total
                    </th>
                    {eps.map((ep) => (
                      <th
                        key={ep.id}
                        className="py-2.5 px-2 text-right font-semibold min-w-[84px] whitespace-nowrap"
                      >
                        <div>{ep.label}</div>
                        <div className="text-[10px] font-normal opacity-75">
                          {formatShortDate(ep.date)}
                        </div>
                      </th>
                    ))}
                    <th className="py-2.5 px-2.5 text-right font-medium min-w-[84px]">
                      Saldo
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]/70">
                  {block.sections.map((sec) => (
                    <React.Fragment key={`${block.area}-${sec.section}`}>
                      <tr className="bg-[var(--sidebar)]/40">
                        <td
                          colSpan={5 + eps.length + 1}
                          className="py-1.5 px-3 font-medium uppercase tracking-wide text-[11px] text-[var(--muted-foreground)]"
                        >
                          {sec.section}
                        </td>
                      </tr>
                      {sec.services.map((srv) => {
                        if (editingServiceId === srv.id) {
                          return (
                            <tr key={srv.id}>
                              <td
                                colSpan={5 + eps.length + 1}
                                className="p-0"
                              >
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
                            className="group hover:bg-[var(--surface-hover)]/45 transition-colors"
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
                                  className="shrink-0 w-6 h-6 rounded inline-flex items-center justify-center text-[var(--muted-foreground)] opacity-0 group-hover:opacity-100 hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer transition-opacity"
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
                            <td className="py-1.5 px-2 text-right tabular-nums font-medium bg-[var(--warning-soft)]/50">
                              {formatMoney(total)}
                            </td>
                            {eps.map((ep) => (
                              <td
                                key={ep.id}
                                className="py-1 px-1.5 text-right"
                              >
                                <InlineMoneyCell
                                  value={srv.epAllocations?.[ep.id] ?? 0}
                                  ariaLabel={`${ep.label} · ${srv.name}`}
                                  onCommit={(amt) =>
                                    onUpdateAllocation(srv, ep.id, amt)
                                  }
                                  className="text-xs"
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
                      {formatMoney(
                        Math.max(0, block.totalNet - block.executedTotal)
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ))}

          {/* Consolidated Summary Strip */}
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
