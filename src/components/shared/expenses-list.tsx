"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PencilSimple, Trash } from "@/components/icons";
import { EXPENSE_CATEGORY_META } from "@/components/shared/domain-meta";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { formatMoney, formatShortDate } from "@/domain/finance";
import type { Client, Expense, Project } from "@/domain/types";

export function ExpensesList({
  expenses,
  projects = [],
  clients = [],
  showProject = false,
  footerLabel,
  footerAmount,
  emptyText = "Sin gastos registrados",
  onEdit,
  onDelete,
}: {
  expenses: Expense[];
  projects?: Project[];
  clients?: Client[];
  showProject?: boolean;
  footerLabel?: string;
  footerAmount?: number;
  emptyText?: string;
  onEdit?: (expense: Expense) => void;
  onDelete?: (expense: Expense) => void;
}) {
  const router = useRouter();
  const projectMap = React.useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );
  const clientMap = React.useMemo(
    () => new Map(clients.map((c) => [c.id, c.fullName])),
    [clients]
  );

  const computedTotal =
    footerAmount ?? expenses.reduce((acc, e) => acc + e.amount, 0);
  const resolvedFooterLabel =
    footerLabel ??
    `${expenses.length} ${expenses.length === 1 ? "gasto" : "gastos"}`;

  const hasActions = Boolean(onEdit || onDelete);

  const columns: DataTableColumn<Expense>[] = [
    {
      id: "date",
      header: "Fecha",
      cellClassName: "text-[var(--muted-foreground)] whitespace-nowrap",
      cell: (exp) => formatShortDate(exp.date),
      footer: <span className="font-medium">{resolvedFooterLabel}</span>,
    },
    {
      id: "detail",
      header: "Detalle",
      cell: (exp) => (
        <>
          <div>{exp.detail}</div>
          {exp.vendor ? (
            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
              {exp.vendor}
            </div>
          ) : null}
        </>
      ),
    },
    ...(showProject
      ? ([
          {
            id: "project",
            header: "Proyecto",
            cell: (exp: Expense) => {
              const proj = projectMap.get(exp.projectId);
              return (
                <>
                  <div>{proj?.title ?? "—"}</div>
                  <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                    {proj ? clientMap.get(proj.clientId) ?? "" : ""}
                  </div>
                </>
              );
            },
          },
        ] as DataTableColumn<Expense>[])
      : []),
    {
      id: "type",
      header: "Tipo",
      cell: (exp) => {
        const meta = EXPENSE_CATEGORY_META[exp.category];
        const CatIcon = meta.icon;
        return (
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] whitespace-nowrap">
            <CatIcon size={14} />
            {meta.label}
          </span>
        );
      },
    },
    {
      id: "amount",
      header: "Monto",
      align: "right",
      cellClassName: "tabular-nums",
      cell: (exp) => (
        <span
          className={
            exp.category === "garantia" ? "text-[var(--muted-foreground)]" : ""
          }
        >
          {formatMoney(exp.amount)}
        </span>
      ),
      footer: (
        <span className="tabular-nums font-semibold">
          {formatMoney(computedTotal)}
        </span>
      ),
    },
    ...(hasActions
      ? ([
          {
            id: "actions",
            header: "",
            align: "right",
            widthClass: "w-20",
            cell: (exp: Expense) => (
              <div className="inline-flex items-center justify-end gap-0.5">
                {onEdit ? (
                  <button
                    type="button"
                    aria-label="Editar gasto"
                    title="Editar gasto"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(exp);
                    }}
                    className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <PencilSimple size={14} />
                  </button>
                ) : null}
                {onDelete ? (
                  <button
                    type="button"
                    aria-label="Eliminar gasto"
                    title="Eliminar gasto"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(exp);
                    }}
                    className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <Trash size={14} />
                  </button>
                ) : null}
              </div>
            ),
          },
        ] as DataTableColumn<Expense>[])
      : []),
  ];

  return (
    <DataTable
      data={expenses}
      columns={columns}
      keyExtractor={(e) => e.id}
      onRowClick={
        showProject
          ? (exp) => {
              if (projectMap.has(exp.projectId)) {
                router.push(`/proyectos/${exp.projectId}`);
              }
            }
          : undefined
      }
      emptyText={emptyText}
      mobileFooter={
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-medium">{resolvedFooterLabel}</span>
          <span className="tabular-nums font-semibold">
            {formatMoney(computedTotal)}
          </span>
        </div>
      }
      renderMobileCard={(exp) => {
        const meta = EXPENSE_CATEGORY_META[exp.category];
        const CatIcon = meta.icon;
        const proj = showProject ? projectMap.get(exp.projectId) : undefined;
        return (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[13px] font-medium">{exp.detail}</div>
                <div className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                  {formatShortDate(exp.date)}
                  {exp.vendor ? ` · ${exp.vendor}` : ""}
                  {proj ? ` · ${proj.title}` : ""}
                </div>
              </div>
              <span className="text-[13px] font-semibold tabular-nums shrink-0">
                {formatMoney(exp.amount)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                <CatIcon size={13} />
                {meta.label}
              </span>
              {hasActions ? (
                <div className="inline-flex items-center gap-0.5 -mr-1.5">
                  {onEdit ? (
                    <button
                      type="button"
                      aria-label="Editar gasto"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit(exp);
                      }}
                      className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <PencilSimple size={14} />
                    </button>
                  ) : null}
                  {onDelete ? (
                    <button
                      type="button"
                      aria-label="Eliminar gasto"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(exp);
                      }}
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
      }}
    />
  );
}
