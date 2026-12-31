"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "@/components/icons";
import { PaymentsList } from "@/components/shared/payments-list";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  PageHeader,
  Panel,
  PanelHeader,
  StatGrid,
} from "@/components/ui/primitives";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useApp } from "@/contexts/app-context";
import {
  calculateProjectFinancials,
  formatMoney,
  formatShortDate,
} from "@/domain/finance";
import type { Payment, Project, ProjectFinancials } from "@/domain/types";

interface ProjectBalanceRow {
  project: Project;
  clientName: string;
  fin: ProjectFinancials;
  paidPct: number;
}

export default function CobrosPage() {
  const router = useRouter();
  const {
    snapshot,
    openDrawer,
    updatePayment,
    deletePayment,
    confirm,
    showToast,
  } = useApp();

  const projectRows = React.useMemo<ProjectBalanceRow[]>(() => {
    const clientMap = new Map(snapshot.clients.map((c) => [c.id, c.fullName]));
    return snapshot.projects
      .map((project) => {
        const fin = calculateProjectFinancials(
          project,
          snapshot.expenses,
          snapshot.payments
        );
        const paidPct =
          fin.totalCharged > 0
            ? Math.min(100, (fin.paidByClient / fin.totalCharged) * 100)
            : 0;
        return {
          project,
          clientName: clientMap.get(project.clientId) ?? "",
          fin,
          paidPct,
        };
      })
      .sort((a, b) => b.fin.pendingToCollect - a.fin.pendingToCollect);
  }, [snapshot.clients, snapshot.projects, snapshot.expenses, snapshot.payments]);

  const totalPending = projectRows.reduce(
    (acc, r) => acc + r.fin.pendingToCollect,
    0
  );
  const totalPaid = projectRows.reduce((acc, r) => acc + r.fin.paidByClient, 0);
  const projectsWithDebt = projectRows.filter(
    (r) => r.fin.pendingToCollect > 0
  ).length;

  const history = React.useMemo(
    () => [...snapshot.payments].sort((a, b) => b.date.localeCompare(a.date)),
    [snapshot.payments]
  );

  const handleDeletePayment = async (pay: Payment) => {
    const ok = await confirm({
      title: "Eliminar cobro",
      description: `Se archivará el cobro de ${formatMoney(pay.amount)} del ${formatShortDate(pay.date)}. Podrás restaurarlo desde Configuración.`,
      confirmLabel: "Eliminar",
      variant: "danger",
    });
    if (!ok) return;
    await deletePayment(pay.id);
    showToast("Cobro eliminado");
  };

  const balanceColumns: DataTableColumn<ProjectBalanceRow>[] = [
    {
      id: "project",
      header: "Proyecto",
      cell: ({ project, clientName }) => (
        <>
          <div className="font-medium">{project.title}</div>
          {clientName ? (
            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
              {clientName}
            </div>
          ) : null}
        </>
      ),
    },
    {
      id: "charged",
      header: "Acordado",
      align: "right",
      hideBelow: "lg",
      cellClassName: "tabular-nums text-[var(--muted-foreground)]",
      cell: ({ fin }) => formatMoney(fin.totalCharged),
    },
    {
      id: "paid",
      header: "Recibido",
      align: "right",
      hideBelow: "lg",
      cellClassName: "tabular-nums",
      cell: ({ fin }) => formatMoney(fin.paidByClient),
    },
    {
      id: "progress",
      header: "Avance",
      widthClass: "w-36",
      cell: ({ paidPct }) => <ProgressBar percent={paidPct} />,
    },
    {
      id: "pending",
      header: "Saldo",
      align: "right",
      cellClassName: "tabular-nums font-medium",
      cell: ({ fin }) =>
        fin.pendingToCollect > 0 ? (
          <span style={{ color: "var(--warning)" }}>
            {formatMoney(fin.pendingToCollect)}
          </span>
        ) : (
          <span className="text-[var(--muted-foreground)] font-normal">
            Pagado
          </span>
        ),
    },
    {
      id: "action",
      header: "",
      align: "right",
      widthClass: "w-28",
      cell: ({ project, fin }) =>
        fin.pendingToCollect > 0 ? (
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              openDrawer("payment", { projectId: project.id });
            }}
          >
            Registrar
          </Button>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Cobros"
        actions={
          <Button variant="primary" onClick={() => openDrawer("payment")}>
            <Plus size={15} />
            Registrar cobro
          </Button>
        }
      />

      <StatGrid
        colsClass="grid-cols-1 sm:grid-cols-3"
        items={[
          {
            label: "Por cobrar",
            value: formatMoney(totalPending),
            sub: `${projectsWithDebt} ${
              projectsWithDebt === 1 ? "proyecto" : "proyectos"
            } con saldo`,
            accentColor: totalPending > 0 ? "var(--warning)" : undefined,
          },
          {
            label: "Recibido",
            value: formatMoney(totalPaid),
            sub: `${history.length} pagos recibidos`,
          },
          {
            label: "Total acordado",
            value: formatMoney(totalPending + totalPaid),
            sub: `${snapshot.projects.length} proyectos`,
          },
        ]}
      />

      <Panel className="overflow-hidden mt-4">
        <PanelHeader title="Saldos por proyecto" />
        <DataTable
          data={projectRows}
          columns={balanceColumns}
          keyExtractor={(r) => r.project.id}
          onRowClick={(r) => router.push(`/proyectos/${r.project.id}`)}
          emptyText="Sin proyectos registrados"
          renderMobileCard={({ project, clientName, fin, paidPct }) => (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13px] font-medium truncate">
                    {project.title}
                  </div>
                  {clientName ? (
                    <div className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                      {clientName}
                    </div>
                  ) : null}
                </div>
                <div className="text-right shrink-0">
                  {fin.pendingToCollect > 0 ? (
                    <>
                      <div
                        className="text-[13px] font-semibold tabular-nums"
                        style={{ color: "var(--warning)" }}
                      >
                        {formatMoney(fin.pendingToCollect)}
                      </div>
                      <div className="text-[11px] text-[var(--muted-foreground)]">
                        por cobrar
                      </div>
                    </>
                  ) : (
                    <span className="text-xs text-[var(--success)] font-medium">
                      Pagado
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <ProgressBar percent={paidPct} />
                <div className="flex justify-between text-xs text-[var(--muted-foreground)] tabular-nums">
                  <span>Recibido {formatMoney(fin.paidByClient)}</span>
                  <span>Total {formatMoney(fin.totalCharged)}</span>
                </div>
              </div>

              {fin.pendingToCollect > 0 ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    openDrawer("payment", { projectId: project.id });
                  }}
                >
                  Registrar cobro
                </Button>
              ) : null}
            </div>
          )}
        />
      </Panel>

      <Panel className="overflow-hidden mt-4">
        <PanelHeader title="Historial" />
        <PaymentsList
          payments={history}
          projects={snapshot.projects}
          showProject
          emptyText="Sin pagos registrados"
          onInlineUpdate={async (id, input) => {
            await updatePayment(id, input);
            showToast("Cobro actualizado");
          }}
          onDelete={handleDeletePayment}
        />
      </Panel>
    </div>
  );
}
