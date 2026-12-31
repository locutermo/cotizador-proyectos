"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CaretRight, CreditCard, MapPin } from "@/components/icons";
import { ProjectsTable } from "@/components/shared/projects-table";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  PageHeader,
  Panel,
  PanelHeader,
  SegmentedControl,
  StatGrid,
} from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import {
  calculateProjectFinancials,
  calculateWarrantyFund,
  formatMoney,
  formatPct,
} from "@/domain/finance";

type PeriodKey = "mes" | "trimestre" | "anio";

function formatIsoDate(year: number, monthIndex: number, day: number): string {
  const d = new Date(year, monthIndex, day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getPeriodRange(period: PeriodKey): { start: string; end: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const endOfCurrentMonth = formatIsoDate(y, m + 1, 0);

  if (period === "mes") {
    return {
      start: formatIsoDate(y, m, 1),
      end: endOfCurrentMonth,
    };
  }
  if (period === "trimestre") {
    return {
      start: formatIsoDate(y, m - 2, 1),
      end: endOfCurrentMonth,
    };
  }
  return {
    start: formatIsoDate(y, 0, 1),
    end: formatIsoDate(y, 11, 31),
  };
}

export default function HomePage() {
  const router = useRouter();
  const { snapshot, openDrawer } = useApp();
  const [period, setPeriod] = React.useState<PeriodKey>("mes");

  const filteredProjects = React.useMemo(() => {
    const { start, end } = getPeriodRange(period);
    return snapshot.projects.filter(
      (p) => p.startDate >= start && p.startDate <= end
    );
  }, [snapshot.projects, period]);

  const financialsList = React.useMemo(
    () =>
      filteredProjects.map((p) => ({
        project: p,
        fin: calculateProjectFinancials(p, snapshot.expenses, snapshot.payments),
      })),
    [filteredProjects, snapshot.expenses, snapshot.payments]
  );

  const totals = React.useMemo(() => {
    let totalCharged = 0;
    let totalExpenses = 0;
    let repairReserve = 0;
    let netProfit = 0;
    let pendingToCollect = 0;
    let materiales = 0;
    let manoObra = 0;
    let trasladoOtros = 0;
    let workedDays = 0;

    for (const { project, fin } of financialsList) {
      totalCharged += fin.totalCharged;
      totalExpenses += fin.totalExpenses;
      repairReserve += fin.repairReserve;
      netProfit += fin.netProfit;
      pendingToCollect += fin.pendingToCollect;
      materiales += fin.materiales;
      manoObra += fin.manoObra;
      trasladoOtros += fin.traslado + fin.otros;
      workedDays += project.workedDays;
    }

    return {
      totalCharged,
      totalExpenses,
      repairReserve,
      netProfit,
      pendingToCollect,
      materiales,
      manoObra,
      trasladoOtros,
      workedDays,
      profitPerDay: workedDays > 0 ? netProfit / workedDays : 0,
    };
  }, [financialsList]);

  const warrantyFund = React.useMemo(
    () =>
      calculateWarrantyFund(
        snapshot.projects,
        snapshot.expenses,
        snapshot.payments
      ),
    [snapshot.projects, snapshot.expenses, snapshot.payments]
  );

  const pendingActions = React.useMemo(() => {
    const list: {
      id: string;
      kind: "visit" | "payment";
      title: string;
      text: string;
      actionLabel: string;
      onAction: () => void;
    }[] = [];

    for (const p of snapshot.projects) {
      const fin = calculateProjectFinancials(
        p,
        snapshot.expenses,
        snapshot.payments
      );
      if (fin.unassignedServicesCount > 0) {
        list.push({
          id: `visit-${p.id}`,
          kind: "visit",
          title: p.title,
          text: `${fin.unassignedServicesCount} ${
            fin.unassignedServicesCount === 1
              ? "servicio sin visita asignada"
              : "servicios sin visita asignada"
          }${p.commune ? ` · ${p.commune}` : ""}`,
          actionLabel: "Planificar",
          onAction: () => router.push(`/visitas?proyecto=${p.id}`),
        });
      }
    }

    for (const p of snapshot.projects) {
      const fin = calculateProjectFinancials(
        p,
        snapshot.expenses,
        snapshot.payments
      );
      if (fin.pendingToCollect > 0) {
        list.push({
          id: `pay-${p.id}`,
          kind: "payment",
          title: p.title,
          text: `Saldo por cobrar ${formatMoney(fin.pendingToCollect)}`,
          actionLabel: "Registrar cobro",
          onAction: () => openDrawer("payment", { projectId: p.id }),
        });
      }
    }

    return list;
  }, [snapshot.projects, snapshot.expenses, snapshot.payments, openDrawer, router]);

  const distributionParts = [
    { label: "Materiales", value: totals.materiales, color: "var(--chart-1)" },
    { label: "Mano de obra", value: totals.manoObra, color: "var(--chart-2)" },
    {
      label: "Traslados y otros",
      value: totals.trasladoOtros,
      color: "var(--chart-4)",
    },
    {
      label: "Reserva para arreglos",
      value: totals.repairReserve,
      color: "var(--warning)",
    },
    {
      label: "Te queda",
      value: Math.max(0, totals.netProfit),
      color: "var(--success)",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Inicio"
        actions={
          <SegmentedControl
            value={period}
            onChange={setPeriod}
            options={[
              { value: "mes", label: "Este mes" },
              { value: "trimestre", label: "3 meses" },
              { value: "anio", label: "Año" },
            ]}
          />
        }
      />

      <StatGrid
        items={[
          {
            label: "Cobrado",
            value: formatMoney(totals.totalCharged),
            sub: `Por cobrar ${formatMoney(totals.pendingToCollect)}`,
          },
          {
            label: "Gastado",
            value: formatMoney(totals.totalExpenses),
            sub: `${formatPct(totals.totalExpenses, totals.totalCharged)} de lo cobrado`,
          },
          {
            label: "Reservado para arreglos",
            value: formatMoney(totals.repairReserve),
            sub: `Fondo disponible ${formatMoney(warrantyFund.available)}`,
          },
          {
            label: "Te queda",
            value: formatMoney(totals.netProfit),
            sub: `Margen ${formatPct(totals.netProfit, totals.totalCharged)} · ${formatMoney(totals.profitPerDay)} por día`,
            accentColor: "var(--success)",
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mt-4">
        <Panel className="lg:col-span-2 p-4">
          <h2 className="text-[13px] font-semibold mb-4">
            Cómo se reparte lo cobrado
          </h2>
          <div className="h-2.5 rounded-full overflow-hidden flex bg-[var(--background)]">
            {distributionParts.map((part) => (
              <div
                key={part.label}
                style={{
                  width: `${
                    totals.totalCharged > 0
                      ? (part.value / totals.totalCharged) * 100
                      : 0
                  }%`,
                  backgroundColor: part.color,
                }}
              />
            ))}
          </div>

          <table className="w-full mt-4 text-[13px]">
            <tbody>
              {distributionParts.map((part) => (
                <tr key={part.label}>
                  <td className="py-1.5">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-sm shrink-0"
                        style={{ backgroundColor: part.color }}
                      />
                      {part.label}
                    </span>
                  </td>
                  <td className="py-1.5 text-right tabular-nums whitespace-nowrap">
                    {formatMoney(part.value)}
                  </td>
                  <td className="py-1.5 text-right tabular-nums whitespace-nowrap text-[var(--muted-foreground)] w-12">
                    {formatPct(part.value, totals.totalCharged)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel className="lg:col-span-3 overflow-hidden">
          <PanelHeader
            title="Pendientes"
            right={
              <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
                {pendingActions.length}
              </span>
            }
          />
          {pendingActions.length > 0 ? (
            <ul>
              {pendingActions.slice(0, 5).map((item) => (
                <li
                  key={item.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 border-b border-[var(--border)] last:border-0"
                >
                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                    <span
                      className="mt-0.5 shrink-0"
                      style={{
                        color:
                          item.kind === "visit"
                            ? "var(--warning)"
                            : "var(--muted-foreground)",
                      }}
                    >
                      {item.kind === "visit" ? (
                        <MapPin size={16} />
                      ) : (
                        <CreditCard size={16} />
                      )}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-[var(--muted-foreground)]">
                        {item.text}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={item.onAction}
                    className="self-end sm:self-center shrink-0"
                  >
                    {item.actionLabel}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState text="Todo al día" />
          )}
        </Panel>
      </div>

      <Panel className="overflow-hidden mt-4">
        <PanelHeader
          title="Proyectos"
          right={
            <Link
              href="/proyectos"
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md text-xs font-medium text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] transition-colors"
            >
              Ver todos
              <CaretRight size={13} />
            </Link>
          }
        />
        <ProjectsTable
          projects={filteredProjects}
          clients={snapshot.clients}
          expenses={snapshot.expenses}
          payments={snapshot.payments}
          emptyText="Sin proyectos en este periodo"
        />
      </Panel>
    </div>
  );
}
