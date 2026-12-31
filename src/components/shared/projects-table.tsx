"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PROJECT_STATUS_META } from "@/components/shared/domain-meta";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { MarginText, StatusDot } from "@/components/ui/primitives";
import {
  calculateProjectEpSummary,
  calculateProjectFinancials,
  formatMoney,
} from "@/domain/finance";
import type { Client, Expense, Payment, Project, ProjectFinancials } from "@/domain/types";

interface ProjectRow {
  project: Project;
  clientName: string;
  fin: ProjectFinancials;
  epProgressPct?: number;
}

export function ProjectsTable({
  projects,
  clients,
  expenses,
  payments,
  emptyText = "Sin proyectos",
}: {
  projects: Project[];
  clients: Client[];
  expenses: Expense[];
  payments: Payment[];
  emptyText?: string;
}) {
  const router = useRouter();

  const rows = React.useMemo<ProjectRow[]>(() => {
    const clientMap = new Map(clients.map((c) => [c.id, c.fullName]));
    return projects.map((project) => ({
      project,
      clientName: clientMap.get(project.clientId) ?? "—",
      fin: calculateProjectFinancials(project, expenses, payments),
      epProgressPct:
        project.projectType === "subcontrato"
          ? Math.round(calculateProjectEpSummary(project).progressPct)
          : undefined,
    }));
  }, [projects, clients, expenses, payments]);

  const columns: DataTableColumn<ProjectRow>[] = [
    {
      id: "project",
      header: "Proyecto",
      cell: ({ project, clientName, epProgressPct }) => (
        <>
          <div className="font-medium flex items-center gap-2 flex-wrap">
            <span>{project.title}</span>
            {epProgressPct !== undefined ? (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium tabular-nums bg-[var(--brand-soft)] text-[var(--brand)]">
                EP · {epProgressPct}%
              </span>
            ) : null}
          </div>
          <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
            {clientName}
            {project.commune ? ` · ${project.commune}` : ""}
          </div>
        </>
      ),
    },
    {
      id: "status",
      header: "Estado",
      cell: ({ project }) => {
        const meta = PROJECT_STATUS_META[project.status];
        return <StatusDot label={meta.label} color={meta.color} />;
      },
    },
    {
      id: "charged",
      header: "Acordado",
      align: "right",
      cellClassName: "tabular-nums",
      cell: ({ fin }) => formatMoney(fin.totalCharged),
    },
    {
      id: "expenses",
      header: "Gastado",
      align: "right",
      hideBelow: "lg",
      cellClassName: "tabular-nums text-[var(--muted-foreground)]",
      cell: ({ fin }) => formatMoney(fin.totalExpenses),
    },
    {
      id: "reserve",
      header: "Reserva",
      align: "right",
      hideBelow: "xl",
      cellClassName: "tabular-nums text-[var(--muted-foreground)]",
      cell: ({ fin }) => formatMoney(fin.repairReserve),
    },
    {
      id: "net",
      header: "Te queda",
      align: "right",
      cellClassName: "tabular-nums font-medium",
      cell: ({ fin }) => formatMoney(fin.netProfit),
    },
    {
      id: "margin",
      header: "Margen",
      align: "right",
      cell: ({ fin }) => <MarginText marginPct={fin.netMarginPct} />,
    },
    {
      id: "days",
      header: "Días",
      align: "right",
      hideBelow: "lg",
      cellClassName: "tabular-nums text-[var(--muted-foreground)]",
      cell: ({ project }) => project.workedDays,
    },
  ];

  return (
    <DataTable
      data={rows}
      columns={columns}
      keyExtractor={(r) => r.project.id}
      onRowClick={(r) => router.push(`/proyectos/${r.project.id}`)}
      emptyText={emptyText}
      renderMobileCard={({ project, clientName, fin, epProgressPct }) => {
        const statusMeta = PROJECT_STATUS_META[project.status];
        return (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-medium flex items-center gap-1.5 min-w-0">
                  <span className="truncate">{project.title}</span>
                  {epProgressPct !== undefined ? (
                    <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium tabular-nums bg-[var(--brand-soft)] text-[var(--brand)]">
                      EP {epProgressPct}%
                    </span>
                  ) : null}
                </div>
                <div className="text-xs text-[var(--muted-foreground)] truncate mt-0.5">
                  {clientName}
                  {project.commune ? ` · ${project.commune}` : ""}
                </div>
              </div>
              <StatusDot label={statusMeta.label} color={statusMeta.color} />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
              <div>
                <div className="text-[var(--muted-foreground)]">Acordado</div>
                <div className="tabular-nums font-medium mt-0.5">
                  {formatMoney(fin.totalCharged)}
                </div>
              </div>
              <div>
                <div className="text-[var(--muted-foreground)]">Te queda</div>
                <div className="tabular-nums font-semibold mt-0.5" style={{ color: "var(--success)" }}>
                  {formatMoney(fin.netProfit)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[var(--muted-foreground)]">Margen / Días</div>
                <div className="mt-0.5 tabular-nums">
                  <MarginText marginPct={fin.netMarginPct} />
                  <span className="text-[var(--muted-foreground)]">
                    {" "}
                    · {project.workedDays}d
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      }}
    />
  );
}
