"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash } from "@/components/icons";
import { PAYMENT_METHOD_LABELS } from "@/components/shared/domain-meta";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { formatMoney, formatShortDate } from "@/domain/finance";
import type { Payment, Project } from "@/domain/types";

export function PaymentsList({
  payments,
  projects = [],
  showProject = false,
  emptyText = "Sin cobros registrados",
  onDelete,
}: {
  payments: Payment[];
  projects?: Project[];
  showProject?: boolean;
  emptyText?: string;
  onDelete?: (id: string) => void;
}) {
  const router = useRouter();
  const projectMap = React.useMemo(
    () => new Map(projects.map((p) => [p.id, p.title])),
    [projects]
  );

  const columns: DataTableColumn<Payment>[] = [
    {
      id: "date",
      header: "Fecha",
      cellClassName: "text-[var(--muted-foreground)] whitespace-nowrap",
      cell: (pay) => formatShortDate(pay.date),
    },
    ...(showProject
      ? ([
          {
            id: "project",
            header: "Proyecto",
            cell: (pay: Payment) => projectMap.get(pay.projectId) ?? "—",
          },
        ] as DataTableColumn<Payment>[])
      : []),
    {
      id: "method",
      header: "Medio",
      cell: (pay) => PAYMENT_METHOD_LABELS[pay.method],
    },
    {
      id: "note",
      header: "Nota",
      cellClassName: "text-[var(--muted-foreground)]",
      cell: (pay) => pay.note || "—",
    },
    {
      id: "amount",
      header: "Monto",
      align: "right",
      cellClassName: "tabular-nums",
      cell: (pay) => formatMoney(pay.amount),
    },
    ...(onDelete
      ? ([
          {
            id: "actions",
            header: "",
            align: "right",
            widthClass: "w-10",
            cell: (pay: Payment) => (
              <button
                type="button"
                aria-label="Eliminar cobro"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(pay.id);
                }}
                className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Trash size={14} />
              </button>
            ),
          },
        ] as DataTableColumn<Payment>[])
      : []),
  ];

  return (
    <DataTable
      data={payments}
      columns={columns}
      keyExtractor={(p) => p.id}
      onRowClick={
        showProject
          ? (pay) => {
              if (projectMap.has(pay.projectId)) {
                router.push(`/proyectos/${pay.projectId}`);
              }
            }
          : undefined
      }
      emptyText={emptyText}
      renderMobileCard={(pay) => (
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[13px] font-medium truncate">
              {showProject
                ? projectMap.get(pay.projectId) ?? "—"
                : PAYMENT_METHOD_LABELS[pay.method]}
            </div>
            <div className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
              {formatShortDate(pay.date)}
              {showProject ? ` · ${PAYMENT_METHOD_LABELS[pay.method]}` : ""}
              {pay.note ? ` · ${pay.note}` : ""}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[13px] font-semibold tabular-nums">
              {formatMoney(pay.amount)}
            </span>
            {onDelete ? (
              <button
                type="button"
                aria-label="Eliminar cobro"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(pay.id);
                }}
                className="w-8 h-8 -mr-1.5 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] cursor-pointer"
              >
                <Trash size={14} />
              </button>
            ) : null}
          </div>
        </div>
      )}
    />
  );
}
