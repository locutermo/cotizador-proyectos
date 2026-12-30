"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  MarginText,
  PageHeader,
  Panel,
  PanelHeader,
} from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import {
  calculateClientStats,
  calculateServiceProfitability,
  calculateWarrantyFund,
  formatMoney,
  formatShortDate,
} from "@/domain/finance";

export default function ReportesPage() {
  const router = useRouter();
  const { snapshot, openDrawer } = useApp();

  const warrantyFund = React.useMemo(
    () =>
      calculateWarrantyFund(
        snapshot.projects,
        snapshot.expenses,
        snapshot.payments
      ),
    [snapshot.projects, snapshot.expenses, snapshot.payments]
  );

  const serviceRows = React.useMemo(
    () =>
      calculateServiceProfitability(
        snapshot.projects,
        snapshot.expenses,
        snapshot.payments,
        snapshot.catalog
      ),
    [snapshot.projects, snapshot.expenses, snapshot.payments, snapshot.catalog]
  );

  const maxServiceRevenue = Math.max(
    1,
    ...serviceRows.map((s) => s.totalCharged)
  );

  const projectMap = React.useMemo(
    () => new Map(snapshot.projects.map((p) => [p.id, p.title])),
    [snapshot.projects]
  );

  const warrantyLogs = React.useMemo(
    () =>
      snapshot.expenses
        .filter((e) => e.category === "garantia")
        .sort((a, b) => b.date.localeCompare(a.date)),
    [snapshot.expenses]
  );

  const clientRows = React.useMemo(
    () =>
      snapshot.clients
        .map((client) => ({
          client,
          stats: calculateClientStats(
            client.id,
            snapshot.projects,
            snapshot.expenses,
            snapshot.payments
          ),
        }))
        .sort((a, b) => b.stats.totalNetProfit - a.stats.totalNetProfit),
    [snapshot.clients, snapshot.projects, snapshot.expenses, snapshot.payments]
  );

  return (
    <div>
      <PageHeader title="Reportes" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <Panel className="overflow-hidden">
          <PanelHeader
            title="Fondo para arreglos"
            right={
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  openDrawer("expense", { expenseCategory: "garantia" })
                }
              >
                <Plus size={13} />
                Usar fondo
              </Button>
            }
          />
          <div className="p-4 space-y-2 text-[13px]">
            <div className="flex justify-between">
              <span className="text-[var(--muted-foreground)]">Reservado</span>
              <span className="tabular-nums">
                {formatMoney(warrantyFund.totalReserved)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted-foreground)]">
                Usado en arreglos
              </span>
              <span className="tabular-nums">
                {formatMoney(-warrantyFund.totalUsed)}
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t border-[var(--border)]">
              <span className="font-medium">Disponible</span>
              <span className="tabular-nums text-lg font-semibold">
                {formatMoney(warrantyFund.available)}
              </span>
            </div>
          </div>

          {warrantyLogs.length > 0 && (
            <div className="border-t border-[var(--border)]">
              <table className="w-full border-collapse">
                <tbody className="divide-y divide-[var(--border)]">
                  {warrantyLogs.map((log) => (
                    <tr key={log.id} className="text-[13px]">
                      <td className="py-2.5 px-3.5">
                        <div>{log.detail}</div>
                        <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                          {projectMap.get(log.projectId) ?? "—"} ·{" "}
                          {formatShortDate(log.date)}
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 text-right tabular-nums whitespace-nowrap">
                        {formatMoney(log.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel className="overflow-hidden lg:col-span-2">
          <PanelHeader title="Rentabilidad por servicio" />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                  <th className="py-2.5 px-3.5 text-left">Servicio</th>
                  <th className="py-2.5 px-3.5 text-right">Trabajos</th>
                  <th className="py-2.5 px-3.5 text-right">Cobrado</th>
                  <th className="py-2.5 px-3.5 text-right">Te quedó</th>
                  <th className="py-2.5 px-3.5 text-right">Margen</th>
                  <th className="py-2.5 px-3.5 text-right">Por día</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {serviceRows.map((row) => (
                  <tr key={row.key} className="text-[13px]">
                    <td className="py-2.5 px-3.5">
                      <div>{row.label}</div>
                      <div className="mt-1.5 h-1 rounded-full bg-[var(--background)] overflow-hidden w-40">
                        <div
                          className="h-full"
                          style={{
                            width: `${(row.totalCharged / maxServiceRevenue) * 100}%`,
                            backgroundColor: "var(--brand)",
                          }}
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 text-right tabular-nums text-[var(--muted-foreground)]">
                      {row.jobs}
                    </td>
                    <td className="py-2.5 px-3.5 text-right tabular-nums">
                      {formatMoney(row.totalCharged)}
                    </td>
                    <td className="py-2.5 px-3.5 text-right tabular-nums">
                      {formatMoney(row.estimatedNetProfit)}
                    </td>
                    <td className="py-2.5 px-3.5 text-right">
                      <MarginText marginPct={row.marginPct} />
                    </td>
                    <td className="py-2.5 px-3.5 text-right tabular-nums">
                      {formatMoney(row.profitPerDay)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Panel className="overflow-hidden mt-4">
        <PanelHeader title="Por cliente" />
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                <th className="py-2.5 px-3.5 text-left">Cliente</th>
                <th className="py-2.5 px-3.5 text-right">Proyectos</th>
                <th className="py-2.5 px-3.5 text-right">Servicios</th>
                <th className="py-2.5 px-3.5 text-right">Cobrado</th>
                <th className="py-2.5 px-3.5 text-right">Te quedó</th>
                <th className="py-2.5 px-3.5 text-right">Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {clientRows.map(({ client, stats }) => (
                <tr
                  key={client.id}
                  onClick={() => router.push(`/clientes/${client.id}`)}
                  className="text-[13px] cursor-pointer hover:bg-[var(--sidebar)] transition-colors"
                >
                  <td className="py-2.5 px-3.5 font-medium">
                    {client.fullName}
                  </td>
                  <td className="py-2.5 px-3.5 text-right tabular-nums text-[var(--muted-foreground)]">
                    {stats.projectCount}
                  </td>
                  <td className="py-2.5 px-3.5 text-right tabular-nums text-[var(--muted-foreground)]">
                    {stats.totalServices}
                  </td>
                  <td className="py-2.5 px-3.5 text-right tabular-nums">
                    {formatMoney(stats.totalCharged)}
                  </td>
                  <td className="py-2.5 px-3.5 text-right tabular-nums">
                    {formatMoney(stats.totalNetProfit)}
                  </td>
                  <td
                    className="py-2.5 px-3.5 text-right tabular-nums"
                    style={
                      stats.pendingToCollect > 0
                        ? { color: "var(--warning)" }
                        : undefined
                    }
                  >
                    {stats.pendingToCollect > 0 ? (
                      formatMoney(stats.pendingToCollect)
                    ) : (
                      <span className="text-[var(--muted-foreground)]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
