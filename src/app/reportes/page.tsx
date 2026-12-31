"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  MarginText,
  PageHeader,
  Panel,
  PanelHeader,
} from "@/components/ui/primitives";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useApp } from "@/contexts/app-context";
import {
  calculateClientStats,
  calculateServiceProfitability,
  calculateWarrantyFund,
  formatMoney,
  formatShortDate,
} from "@/domain/finance";
import type {
  Client,
  ClientStats,
  ServiceProfitabilityRow,
} from "@/domain/types";

interface ClientReportRow {
  client: Client;
  stats: ClientStats;
}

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

  const clientRows = React.useMemo<ClientReportRow[]>(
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

  const serviceColumns: DataTableColumn<ServiceProfitabilityRow>[] = [
    {
      id: "service",
      header: "Servicio",
      cell: (row) => (
        <>
          <div>{row.label}</div>
          <ProgressBar
            percent={(row.totalCharged / maxServiceRevenue) * 100}
            color="var(--brand)"
            heightClass="h-1"
            className="mt-1.5 max-w-[160px]"
          />
        </>
      ),
    },
    {
      id: "jobs",
      header: "Trabajos",
      align: "right",
      hideBelow: "lg",
      cellClassName: "tabular-nums text-[var(--muted-foreground)]",
      cell: (row) => row.jobs,
    },
    {
      id: "charged",
      header: "Acordado",
      align: "right",
      cellClassName: "tabular-nums",
      cell: (row) => formatMoney(row.totalCharged),
    },
    {
      id: "net",
      header: "Te quedó",
      align: "right",
      cellClassName: "tabular-nums",
      cell: (row) => formatMoney(row.estimatedNetProfit),
    },
    {
      id: "margin",
      header: "Margen",
      align: "right",
      cell: (row) => <MarginText marginPct={row.marginPct} />,
    },
    {
      id: "perDay",
      header: "Por día",
      align: "right",
      hideBelow: "lg",
      cellClassName: "tabular-nums",
      cell: (row) => formatMoney(row.profitPerDay),
    },
  ];

  const clientColumns: DataTableColumn<ClientReportRow>[] = [
    {
      id: "client",
      header: "Cliente",
      cellClassName: "font-medium",
      cell: ({ client }) => client.fullName,
    },
    {
      id: "projects",
      header: "Proyectos",
      align: "right",
      hideBelow: "lg",
      cellClassName: "tabular-nums text-[var(--muted-foreground)]",
      cell: ({ stats }) => stats.projectCount,
    },
    {
      id: "services",
      header: "Servicios",
      align: "right",
      hideBelow: "lg",
      cellClassName: "tabular-nums text-[var(--muted-foreground)]",
      cell: ({ stats }) => stats.totalServices,
    },
    {
      id: "charged",
      header: "Acordado",
      align: "right",
      cellClassName: "tabular-nums",
      cell: ({ stats }) => formatMoney(stats.totalCharged),
    },
    {
      id: "net",
      header: "Te quedó",
      align: "right",
      cellClassName: "tabular-nums",
      cell: ({ stats }) => formatMoney(stats.totalNetProfit),
    },
    {
      id: "pending",
      header: "Saldo",
      align: "right",
      cellClassName: "tabular-nums",
      cell: ({ stats }) =>
        stats.pendingToCollect > 0 ? (
          <span style={{ color: "var(--warning)" }}>
            {formatMoney(stats.pendingToCollect)}
          </span>
        ) : (
          <span className="text-[var(--muted-foreground)]">—</span>
        ),
    },
  ];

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
            <div className="flex justify-between gap-3">
              <span className="text-[var(--muted-foreground)]">Reservado</span>
              <span className="tabular-nums">
                {formatMoney(warrantyFund.totalReserved)}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[var(--muted-foreground)]">
                Usado en arreglos
              </span>
              <span className="tabular-nums">
                {formatMoney(-warrantyFund.totalUsed)}
              </span>
            </div>
            <div className="flex justify-between items-baseline gap-3 pt-2 border-t border-[var(--border)]">
              <span className="font-medium">Disponible</span>
              <span className="tabular-nums text-lg font-semibold">
                {formatMoney(warrantyFund.available)}
              </span>
            </div>
          </div>

          {warrantyLogs.length > 0 && (
            <ul className="border-t border-[var(--border)] divide-y divide-[var(--border)]">
              {warrantyLogs.map((log) => (
                <li
                  key={log.id}
                  className="py-2.5 px-4 flex items-start justify-between gap-3 text-[13px]"
                >
                  <div className="min-w-0">
                    <div>{log.detail}</div>
                    <div className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                      {projectMap.get(log.projectId) ?? "—"} ·{" "}
                      {formatShortDate(log.date)}
                    </div>
                  </div>
                  <span className="tabular-nums whitespace-nowrap shrink-0">
                    {formatMoney(log.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="overflow-hidden lg:col-span-2">
          <PanelHeader title="Rentabilidad por servicio" />
          <DataTable
            data={serviceRows}
            columns={serviceColumns}
            keyExtractor={(r) => r.key}
            emptyText="Sin servicios registrados"
            renderMobileCard={(row) => (
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium truncate">
                      {row.label}
                    </div>
                    <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                      {row.jobs} {row.jobs === 1 ? "trabajo" : "trabajos"}
                    </div>
                  </div>
                  <MarginText marginPct={row.marginPct} />
                </div>

                <ProgressBar
                  percent={(row.totalCharged / maxServiceRevenue) * 100}
                  color="var(--brand)"
                  heightClass="h-1"
                />

                <div className="grid grid-cols-3 gap-2 pt-0.5 text-xs">
                  <div>
                    <div className="text-[var(--muted-foreground)]">Acordado</div>
                    <div className="tabular-nums font-medium mt-0.5">
                      {formatMoney(row.totalCharged)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--muted-foreground)]">
                      Te quedó
                    </div>
                    <div className="tabular-nums font-medium mt-0.5">
                      {formatMoney(row.estimatedNetProfit)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[var(--muted-foreground)]">Por día</div>
                    <div className="tabular-nums font-medium mt-0.5">
                      {formatMoney(row.profitPerDay)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          />
        </Panel>
      </div>

      <Panel className="overflow-hidden mt-4">
        <PanelHeader title="Por cliente" />
        <DataTable
          data={clientRows}
          columns={clientColumns}
          keyExtractor={(r) => r.client.id}
          onRowClick={(r) => router.push(`/clientes/${r.client.id}`)}
          emptyText="Sin clientes registrados"
          renderMobileCard={({ client, stats }) => (
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13px] font-medium truncate">
                    {client.fullName}
                  </div>
                  <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                    {stats.projectCount} proy. · {stats.totalServices} serv.
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[13px] font-semibold tabular-nums">
                    {formatMoney(stats.totalNetProfit)}
                  </div>
                  <div className="text-[11px] text-[var(--muted-foreground)]">
                    te quedó
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted-foreground)] tabular-nums">
                <span>Acordado {formatMoney(stats.totalCharged)}</span>
                {stats.pendingToCollect > 0 ? (
                  <span
                    className="font-medium"
                    style={{ color: "var(--warning)" }}
                  >
                    Saldo {formatMoney(stats.pendingToCollect)}
                  </span>
                ) : (
                  <span>Al día</span>
                )}
              </div>
            </div>
          )}
        />
      </Panel>
    </div>
  );
}
