"use client";

import * as React from "react";
import Link from "next/link";
import { Plus } from "@/components/icons";
import { PAYMENT_METHOD_LABELS } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  PageHeader,
  Panel,
  PanelHeader,
  StatGrid,
} from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import {
  calculateProjectFinancials,
  formatMoney,
  formatShortDate,
} from "@/domain/finance";

export default function CobrosPage() {
  const { snapshot, openDrawer } = useApp();

  const clientMap = React.useMemo(
    () => new Map(snapshot.clients.map((c) => [c.id, c.fullName])),
    [snapshot.clients]
  );
  const projectMap = React.useMemo(
    () => new Map(snapshot.projects.map((p) => [p.id, p])),
    [snapshot.projects]
  );

  const projectRows = React.useMemo(
    () =>
      snapshot.projects
        .map((project) => ({
          project,
          fin: calculateProjectFinancials(
            project,
            snapshot.expenses,
            snapshot.payments
          ),
        }))
        .sort((a, b) => b.fin.pendingToCollect - a.fin.pendingToCollect),
    [snapshot.projects, snapshot.expenses, snapshot.payments]
  );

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
            label: "Cobrado",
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
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                <th className="py-2.5 px-3.5 text-left">Proyecto</th>
                <th className="py-2.5 px-3.5 text-right">Acordado</th>
                <th className="py-2.5 px-3.5 text-right">Recibido</th>
                <th className="py-2.5 px-3.5 text-left w-40">Avance</th>
                <th className="py-2.5 px-3.5 text-right">Saldo</th>
                <th className="py-2.5 px-3.5 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {projectRows.map(({ project, fin }) => {
                const width =
                  fin.totalCharged > 0
                    ? Math.min(100, (fin.paidByClient / fin.totalCharged) * 100)
                    : 0;
                return (
                  <tr key={project.id} className="text-[13px]">
                    <td className="py-2.5 px-3.5">
                      <Link
                        href={`/proyectos/${project.id}`}
                        className="font-medium hover:underline"
                      >
                        {project.title}
                      </Link>
                      <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                        {clientMap.get(project.clientId) ?? ""}
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 text-right tabular-nums text-[var(--muted-foreground)]">
                      {formatMoney(fin.totalCharged)}
                    </td>
                    <td className="py-2.5 px-3.5 text-right tabular-nums">
                      {formatMoney(fin.paidByClient)}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="h-1.5 rounded-full bg-[var(--background)] overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${width}%`,
                            backgroundColor: "var(--success)",
                          }}
                        />
                      </div>
                    </td>
                    <td
                      className="py-2.5 px-3.5 text-right tabular-nums font-medium"
                      style={
                        fin.pendingToCollect > 0
                          ? { color: "var(--warning)" }
                          : undefined
                      }
                    >
                      {fin.pendingToCollect > 0 ? (
                        formatMoney(fin.pendingToCollect)
                      ) : (
                        <span className="text-[var(--muted-foreground)] font-normal">
                          Pagado
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3.5 text-right">
                      {fin.pendingToCollect > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            openDrawer("payment", { projectId: project.id })
                          }
                        >
                          Registrar
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel className="overflow-hidden mt-4">
        <PanelHeader title="Historial" />
        {history.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                  <th className="py-2.5 px-3.5 text-left">Fecha</th>
                  <th className="py-2.5 px-3.5 text-left">Proyecto</th>
                  <th className="py-2.5 px-3.5 text-left">Medio</th>
                  <th className="py-2.5 px-3.5 text-left">Nota</th>
                  <th className="py-2.5 px-3.5 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {history.map((pay) => (
                  <tr key={pay.id} className="text-[13px]">
                    <td className="py-2.5 px-3.5 text-[var(--muted-foreground)] whitespace-nowrap">
                      {formatShortDate(pay.date)}
                    </td>
                    <td className="py-2.5 px-3.5">
                      {projectMap.get(pay.projectId)?.title ?? "—"}
                    </td>
                    <td className="py-2.5 px-3.5">
                      {PAYMENT_METHOD_LABELS[pay.method]}
                    </td>
                    <td className="py-2.5 px-3.5 text-[var(--muted-foreground)]">
                      {pay.note || "—"}
                    </td>
                    <td className="py-2.5 px-3.5 text-right tabular-nums">
                      {formatMoney(pay.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState text="Sin pagos registrados" />
        )}
      </Panel>
    </div>
  );
}
