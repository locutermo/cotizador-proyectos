"use client";

import * as React from "react";
import { SERVICE_STATUS_META } from "@/components/shared/domain-meta";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusDot } from "@/components/ui/primitives";
import { formatMoney, formatQty, serviceSubtotal } from "@/domain/finance";
import type {
  ProjectService,
  ServiceCatalogItem,
  ServiceStatus,
} from "@/domain/types";

export function ProjectServicesList({
  services,
  catalog = [],
  mode = "detailed",
  onCycleStatus,
}: {
  services: ProjectService[];
  catalog?: ServiceCatalogItem[];
  mode?: "compact" | "detailed";
  onCycleStatus?: (serviceId: string, current: ServiceStatus) => void;
}) {
  const catalogMap = React.useMemo(
    () => new Map(catalog.map((c) => [c.id, c])),
    [catalog]
  );

  const totalCharged = React.useMemo(
    () => services.reduce((acc, s) => acc + serviceSubtotal(s), 0),
    [services]
  );

  const columns: DataTableColumn<ProjectService>[] = [
    {
      id: "service",
      header: "Servicio",
      cell: (srv) => (
        <>
          <div>{srv.name}</div>
          {mode === "detailed" && srv.note ? (
            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
              {srv.note}
            </div>
          ) : null}
        </>
      ),
      footer: mode === "detailed" ? <span className="font-medium">Total</span> : undefined,
    },
    {
      id: "qty",
      header: "Cantidad",
      align: "right",
      cellClassName: "tabular-nums text-[var(--muted-foreground)] whitespace-nowrap",
      cell: (srv) => `${formatQty(srv.qty)} ${srv.unit}`,
    },
    ...(mode === "detailed"
      ? ([
          {
            id: "unitPrice",
            header: "Cobro unit.",
            align: "right",
            cellClassName: "tabular-nums",
            cell: (srv: ProjectService) => {
              const cat = srv.catalogId ? catalogMap.get(srv.catalogId) : undefined;
              const diffRef = Boolean(
                cat && cat.referencePrice > 0 && srv.unitPrice !== cat.referencePrice
              );
              return (
                <>
                  <div
                    className={
                      diffRef
                        ? "font-medium"
                        : "text-[var(--muted-foreground)]"
                    }
                  >
                    {formatMoney(srv.unitPrice)}
                  </div>
                  {diffRef && cat ? (
                    <div className="text-xs text-[var(--muted-foreground)]">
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
            hideBelow: "lg",
            cellClassName: "tabular-nums text-[var(--muted-foreground)]",
            cell: (srv: ProjectService) =>
              srv.workerUnitCost > 0 ? formatMoney(srv.workerUnitCost) : "—",
          },
        ] as DataTableColumn<ProjectService>[])
      : []),
    {
      id: "status",
      header: "Estado",
      cell: (srv) => {
        const meta = SERVICE_STATUS_META[srv.status];
        if (!onCycleStatus) {
          return <StatusDot label={meta.label} color={meta.color} />;
        }
        return (
          <button
            type="button"
            onClick={() => onCycleStatus(srv.id, srv.status)}
            title="Cambiar estado"
            className="px-2 py-1 -ml-2 rounded hover:bg-[var(--surface-hover)] cursor-pointer transition-colors"
          >
            <StatusDot label={meta.label} color={meta.color} />
          </button>
        );
      },
    },
    {
      id: "subtotal",
      header: mode === "compact" ? "Monto" : "Subtotal",
      align: "right",
      cellClassName: "tabular-nums",
      cell: (srv) => formatMoney(serviceSubtotal(srv)),
      footer:
        mode === "detailed" ? (
          <span className="tabular-nums font-semibold">
            {formatMoney(totalCharged)}
          </span>
        ) : undefined,
    },
  ];

  return (
    <DataTable
      data={services}
      columns={columns}
      keyExtractor={(s) => s.id}
      compact={mode === "compact"}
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
      renderMobileCard={(srv) => {
        const meta = SERVICE_STATUS_META[srv.status];
        const cat = srv.catalogId ? catalogMap.get(srv.catalogId) : undefined;
        const diffRef = Boolean(
          cat && cat.referencePrice > 0 && srv.unitPrice !== cat.referencePrice
        );
        return (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[13px] font-medium">{srv.name}</div>
                <div className="text-xs text-[var(--muted-foreground)] tabular-nums mt-0.5">
                  {formatQty(srv.qty)} {srv.unit}
                  {mode === "detailed"
                    ? ` × ${formatMoney(srv.unitPrice)}${
                        diffRef && cat ? ` (ref. ${formatMoney(cat.referencePrice)})` : ""
                      }`
                    : ""}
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
              {onCycleStatus ? (
                <button
                  type="button"
                  onClick={() => onCycleStatus(srv.id, srv.status)}
                  className="px-2 py-1 -ml-2 rounded hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <StatusDot label={meta.label} color={meta.color} />
                </button>
              ) : (
                <StatusDot label={meta.label} color={meta.color} />
              )}
              {mode === "detailed" && srv.workerUnitCost > 0 ? (
                <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
                  Maestro {formatMoney(srv.workerUnitCost)}/{srv.unit}
                </span>
              ) : null}
            </div>
          </div>
        );
      }}
    />
  );
}
