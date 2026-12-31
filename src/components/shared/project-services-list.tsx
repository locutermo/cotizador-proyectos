"use client";

import * as React from "react";
import { PencilSimple, Trash } from "@/components/icons";
import { SERVICE_STATUS_META } from "@/components/shared/domain-meta";
import { InlineServiceEditor } from "@/components/shared/inline-service-editor";
import { ServiceStatusPicker } from "@/components/shared/service-status-picker";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  InlineMoneyCell,
  InlineNumberCell,
  InlineTextCell,
} from "@/components/ui/inline-edit";
import { StatusDot } from "@/components/ui/primitives";
import {
  formatMoney,
  formatQty,
  groupServicesBySection,
  serviceSubtotal,
} from "@/domain/finance";
import type {
  ProjectService,
  ServiceCatalogItem,
  ServiceStatus,
  Worker,
} from "@/domain/types";
import type { ProjectServiceInput } from "@/lib/validation";

export function ProjectServicesList({
  services,
  catalog = [],
  workers = [],
  mode = "detailed",
  onStatusChange,
  onCreateWorker,
  onInlineUpdate,
  onEdit,
  onDelete,
}: {
  services: ProjectService[];
  catalog?: ServiceCatalogItem[];
  workers?: Worker[];
  mode?: "compact" | "detailed";
  onStatusChange?: (
    serviceId: string,
    status: ServiceStatus,
    assignedWorkerId: string | null
  ) => Promise<void> | void;
  onCreateWorker?: (fullName: string) => Promise<Worker>;
  onInlineUpdate?: (
    serviceId: string,
    patch: Partial<ProjectServiceInput>
  ) => Promise<void> | void;
  onEdit?: (service: ProjectService) => void;
  onDelete?: (service: ProjectService) => void;
}) {
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const catalogMap = React.useMemo(
    () => new Map(catalog.map((c) => [c.id, c])),
    [catalog]
  );

  const sections = React.useMemo(
    () => groupServicesBySection(services),
    [services]
  );
  const existingSectionNames = React.useMemo(
    () => sections.map((s) => s.section),
    [sections]
  );
  const showSectionGroups = mode === "detailed" && sections.length > 1;

  const totalCharged = React.useMemo(
    () => services.reduce((acc, s) => acc + serviceSubtotal(s), 0),
    [services]
  );

  const canInline = mode === "detailed" && Boolean(onInlineUpdate);
  const hasActions =
    mode === "detailed" && Boolean(onInlineUpdate || onEdit || onDelete);

  const handleEditTrigger = (srv: ProjectService) => {
    if (onInlineUpdate) {
      setEditingId((curr) => (curr === srv.id ? null : srv.id));
    } else if (onEdit) {
      onEdit(srv);
    }
  };

  const existingAreas = React.useMemo(
    () =>
      Array.from(
        new Set(services.map((s) => s.area).filter(Boolean) as string[])
      ),
    [services]
  );

  const renderEditingRow = (srv: ProjectService) => {
    if (!onInlineUpdate) return null;
    return (
      <InlineServiceEditor
        service={srv}
        existingSections={existingSectionNames}
        existingAreas={existingAreas}
        onSave={async (patch) => {
          await onInlineUpdate(srv.id, patch);
          setEditingId(null);
        }}
        onCancel={() => setEditingId(null)}
      />
    );
  };

  const buildColumns = (
    footerLabel?: string,
    footerTotal?: number
  ): DataTableColumn<ProjectService>[] => [
    {
      id: "service",
      header: "Servicio",
      cell: (srv) => (
        <div className="min-w-[140px]">
          {canInline && onInlineUpdate ? (
            <InlineTextCell
              value={srv.name}
              ariaLabel={`Descripción de ${srv.name}`}
              onCommit={(name) => onInlineUpdate(srv.id, { name })}
            />
          ) : (
            <div>{srv.name}</div>
          )}
          {mode === "detailed" && srv.note ? (
            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
              {srv.note}
            </div>
          ) : null}
        </div>
      ),
      footer: footerLabel ? (
        <span className="font-medium">{footerLabel}</span>
      ) : undefined,
    },
    {
      id: "qty",
      header: "Cantidad",
      align: "right",
      cellClassName:
        "tabular-nums text-[var(--muted-foreground)] whitespace-nowrap",
      cell: (srv) => {
        if (srv.unit === "global") return "Global";
        if (canInline && onInlineUpdate) {
          return (
            <InlineNumberCell
              value={srv.qty}
              unit={srv.unit}
              ariaLabel={`Cantidad de ${srv.name}`}
              onCommit={(qty) => onInlineUpdate(srv.id, { qty })}
            />
          );
        }
        return `${formatQty(srv.qty)} ${srv.unit}`;
      },
    },
    ...(mode === "detailed"
      ? ([
          {
            id: "unitPrice",
            header: "Cobro unit.",
            align: "right",
            cellClassName: "tabular-nums whitespace-nowrap",
            cell: (srv: ProjectService) => {
              if (srv.unit === "global") {
                return <span className="text-[var(--muted-foreground)]">—</span>;
              }
              const cat = srv.catalogId
                ? catalogMap.get(srv.catalogId)
                : undefined;
              const diffRef = Boolean(
                cat &&
                  cat.referencePrice > 0 &&
                  srv.unitPrice !== cat.referencePrice
              );
              return (
                <>
                  {canInline && onInlineUpdate ? (
                    <InlineMoneyCell
                      value={srv.unitPrice}
                      bold={diffRef}
                      ariaLabel={`Cobro unitario de ${srv.name}`}
                      onCommit={(unitPrice) =>
                        onInlineUpdate(srv.id, { unitPrice })
                      }
                    />
                  ) : (
                    <div
                      className={
                        diffRef
                          ? "font-medium"
                          : "text-[var(--muted-foreground)]"
                      }
                    >
                      {formatMoney(srv.unitPrice)}
                    </div>
                  )}
                  {diffRef && cat ? (
                    <div className="text-[11px] text-[var(--muted-foreground)] pr-1.5">
                      Ref. {formatMoney(cat.referencePrice)}
                    </div>
                  ) : null}
                </>
              );
            },
          },
          {
            id: "workerUnitCost",
            header: "Maestro unit.",
            align: "right",
            hideBelow: "xl",
            cellClassName: "tabular-nums text-[var(--muted-foreground)] whitespace-nowrap",
            cell: (srv: ProjectService) =>
              canInline && onInlineUpdate ? (
                <InlineMoneyCell
                  value={srv.workerUnitCost}
                  ariaLabel={`Pago maestro de ${srv.name}`}
                  onCommit={(workerUnitCost) =>
                    onInlineUpdate(srv.id, { workerUnitCost })
                  }
                />
              ) : srv.workerUnitCost > 0 ? (
                formatMoney(srv.workerUnitCost)
              ) : (
                "—"
              ),
          },
        ] as DataTableColumn<ProjectService>[])
      : []),
    {
      id: "status",
      header: "Estado",
      cellClassName: "whitespace-nowrap",
      cell: (srv) => {
        if (!onStatusChange) {
          const meta = SERVICE_STATUS_META[srv.status];
          return <StatusDot label={meta.label} color={meta.color} />;
        }
        return (
          <ServiceStatusPicker
            status={srv.status}
            assignedWorkerId={srv.assignedWorkerId}
            workers={workers}
            onChange={(nextStatus, nextWorkerId) =>
              onStatusChange(srv.id, nextStatus, nextWorkerId)
            }
            onCreateWorker={onCreateWorker}
          />
        );
      },
    },
    {
      id: "subtotal",
      header: mode === "compact" ? "Monto" : "Subtotal",
      align: "right",
      cellClassName: "tabular-nums whitespace-nowrap",
      cell: (srv) => {
        if (canInline && onInlineUpdate && srv.unit === "global") {
          return (
            <InlineMoneyCell
              value={srv.unitPrice}
              bold
              mutedWhenZero={false}
              ariaLabel={`Monto global de ${srv.name}`}
              onCommit={(unitPrice) => onInlineUpdate(srv.id, { unitPrice })}
            />
          );
        }
        return formatMoney(serviceSubtotal(srv));
      },
      footer:
        footerTotal !== undefined ? (
          <span className="tabular-nums font-semibold">
            {formatMoney(footerTotal)}
          </span>
        ) : undefined,
    },
    ...(hasActions
      ? ([
          {
            id: "actions",
            header: "",
            align: "right",
            widthClass: "w-[74px]",
            cell: (srv: ProjectService) => (
              <div className="inline-flex items-center justify-end gap-0.5 sm:opacity-35 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                {onInlineUpdate || onEdit ? (
                  <button
                    type="button"
                    aria-label="Editar servicio"
                    title="Editar en línea"
                    onClick={() => handleEditTrigger(srv)}
                    className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <PencilSimple size={14} />
                  </button>
                ) : null}
                {onDelete ? (
                  <button
                    type="button"
                    aria-label="Eliminar servicio"
                    title="Eliminar servicio"
                    onClick={() => onDelete(srv)}
                    className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <Trash size={14} />
                  </button>
                ) : null}
              </div>
            ),
          },
        ] as DataTableColumn<ProjectService>[])
      : []),
  ];

  const renderMobileCard = (srv: ProjectService) => {
    const meta = SERVICE_STATUS_META[srv.status];
    const isGlobal = srv.unit === "global";
    const cat = srv.catalogId ? catalogMap.get(srv.catalogId) : undefined;
    const diffRef = Boolean(
      !isGlobal &&
        cat &&
        cat.referencePrice > 0 &&
        srv.unitPrice !== cat.referencePrice
    );
    return (
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[13px] font-medium">{srv.name}</div>
            <div className="text-xs text-[var(--muted-foreground)] tabular-nums mt-0.5">
              {isGlobal
                ? "Precio global"
                : `${formatQty(srv.qty)} ${srv.unit}${
                    mode === "detailed"
                      ? ` × ${formatMoney(srv.unitPrice)}${
                          diffRef && cat
                            ? ` (ref. ${formatMoney(cat.referencePrice)})`
                            : ""
                        }`
                      : ""
                  }`}
            </div>
          </div>
          <div className="text-[13px] font-semibold tabular-nums shrink-0">
            {formatMoney(serviceSubtotal(srv))}
          </div>
        </div>

        {mode === "detailed" && srv.note ? (
          <div className="text-xs text-[var(--muted-foreground)]">
            {srv.note}
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2 min-w-0">
            {onStatusChange ? (
              <ServiceStatusPicker
                status={srv.status}
                assignedWorkerId={srv.assignedWorkerId}
                workers={workers}
                onChange={(nextStatus, nextWorkerId) =>
                  onStatusChange(srv.id, nextStatus, nextWorkerId)
                }
                onCreateWorker={onCreateWorker}
              />
            ) : (
              <StatusDot label={meta.label} color={meta.color} />
            )}
            {mode === "detailed" && srv.workerUnitCost > 0 ? (
              <span className="text-xs text-[var(--muted-foreground)] tabular-nums truncate">
                Maestro {formatMoney(srv.workerUnitCost)}
                {isGlobal ? "" : `/${srv.unit}`}
              </span>
            ) : null}
          </div>

          {hasActions ? (
            <div className="inline-flex items-center gap-0.5 -mr-1.5 shrink-0">
              {onInlineUpdate || onEdit ? (
                <button
                  type="button"
                  aria-label="Editar servicio"
                  onClick={() => handleEditTrigger(srv)}
                  className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <PencilSimple size={14} />
                </button>
              ) : null}
              {onDelete ? (
                <button
                  type="button"
                  aria-label="Eliminar servicio"
                  onClick={() => onDelete(srv)}
                  className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <Trash size={14} />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    );
  };

  if (showSectionGroups) {
    return (
      <div className="divide-y divide-[var(--border)]">
        {sections.map((sec) => (
          <div key={sec.section}>
            <div className="px-4 py-2 bg-[var(--sidebar)]/70 border-b border-[var(--border)] flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold uppercase tracking-wide text-[var(--foreground)]">
                {sec.section}
              </span>
              <span className="tabular-nums text-[var(--muted-foreground)]">
                Sub-total{" "}
                <span className="font-semibold text-[var(--foreground)]">
                  {formatMoney(sec.subtotal)}
                </span>
              </span>
            </div>
            <DataTable
              data={sec.services}
              columns={buildColumns()}
              keyExtractor={(s) => s.id}
              isRowEditing={(s) => s.id === editingId}
              renderEditingRow={renderEditingRow}
              renderMobileCard={renderMobileCard}
            />
          </div>
        ))}
        <div className="px-4 py-3 bg-[var(--sidebar)]/40 flex items-center justify-between text-[13px]">
          <span className="font-semibold">Total servicios (neto)</span>
          <span className="tabular-nums font-semibold">
            {formatMoney(totalCharged)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <DataTable
      data={services}
      columns={buildColumns(
        mode === "detailed" ? "Total" : undefined,
        mode === "detailed" ? totalCharged : undefined
      )}
      keyExtractor={(s) => s.id}
      compact={mode === "compact"}
      isRowEditing={(s) => s.id === editingId}
      renderEditingRow={renderEditingRow}
      emptyText="Sin servicios"
      mobileFooter={
        mode === "detailed" ? (
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-medium">Total servicios</span>
            <span className="tabular-nums font-semibold">
              {formatMoney(totalCharged)}
            </span>
          </div>
        ) : undefined
      }
      renderMobileCard={renderMobileCard}
    />
  );
}
