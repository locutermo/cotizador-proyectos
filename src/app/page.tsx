"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CaretRight, CreditCard, FileText, MapPin, Plus } from "@/components/icons";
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
  calculateProjectEpSummary,
  calculateProjectFinancials,
  calculateWarrantyFund,
  formatMoney,
  formatPct,
  isApprovedProject,
  isProjectActiveInPeriod,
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

  // Pending quotes (not yet approved) — separated so they never inflate real income/profit
  const quotedProjects = React.useMemo(
    () => snapshot.projects.filter((p) => p.status === "cotizado"),
    [snapshot.projects]
  );

  const quotedTotal = React.useMemo(
    () =>
      quotedProjects.reduce(
        (acc, p) =>
          acc +
          calculateProjectFinancials(p, snapshot.expenses, snapshot.payments)
            .totalCharged,
        0
      ),
    [quotedProjects, snapshot.expenses, snapshot.payments]
  );

  // Approved projects active in the selected period (excludes cotizado and cancelado)
  const filteredApprovedProjects = React.useMemo(() => {
    const { start, end } = getPeriodRange(period);
    return snapshot.projects.filter(
      (p) =>
        isApprovedProject(p) &&
        isProjectActiveInPeriod(p, snapshot.expenses, snapshot.payments, start, end)
    );
  }, [snapshot.projects, snapshot.expenses, snapshot.payments, period]);

  // All non-cancelled projects active in period for the table below
  const periodProjects = React.useMemo(() => {
    const { start, end } = getPeriodRange(period);
    return snapshot.projects
      .filter(
        (p) =>
          p.status !== "cancelado" &&
          isProjectActiveInPeriod(p, snapshot.expenses, snapshot.payments, start, end)
      )
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }, [snapshot.projects, snapshot.expenses, snapshot.payments, period]);

  const financialsList = React.useMemo(
    () =>
      filteredApprovedProjects.map((p) => ({
        project: p,
        fin: calculateProjectFinancials(p, snapshot.expenses, snapshot.payments),
        ep: p.projectType === "subcontrato" ? calculateProjectEpSummary(p) : null,
      })),
    [filteredApprovedProjects, snapshot.expenses, snapshot.payments]
  );

  const totals = React.useMemo(() => {
    let totalAgreed = 0;
    let totalRecognized = 0;
    let paidByClient = 0;
    let pendingToCollect = 0;
    let totalExpenses = 0;
    let repairReserve = 0;
    let netProfit = 0;
    let materiales = 0;
    let manoObra = 0;
    let trasladoOtros = 0;
    let workedDays = 0;

    for (const { project, fin, ep } of financialsList) {
      totalAgreed += fin.totalCharged;
      // For subcontract EP projects, recognize progress already executed in EPs for accurate to-date profit
      const recognizedNet = ep ? ep.totalExecuted : fin.subtotalNet;
      const recognizedTotal = ep ? ep.totalExecuted : fin.totalCharged;
      const recognizedReserve = Math.round(
        recognizedNet * ((project.reservePct || 0) / 100)
      );
      const recognizedProfit = recognizedNet - fin.totalExpenses - recognizedReserve;

      totalRecognized += recognizedTotal;
      paidByClient += fin.paidByClient;
      pendingToCollect += Math.max(0, recognizedTotal - fin.paidByClient);
      totalExpenses += fin.totalExpenses;
      repairReserve += recognizedReserve;
      netProfit += recognizedProfit;
      materiales += fin.materiales;
      manoObra += fin.manoObra;
      trasladoOtros += fin.traslado + fin.otros;
      workedDays += project.workedDays;
    }

    return {
      totalAgreed,
      totalRecognized,
      paidByClient,
      pendingToCollect,
      totalExpenses,
      repairReserve,
      netProfit,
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
      kind: "visit" | "payment" | "quote";
      title: string;
      text: string;
      actionLabel: string;
      onAction: () => void;
    }[] = [];

    // 1. Direct active projects with unassigned services
    for (const p of snapshot.projects) {
      if (p.status !== "en_curso") continue;
      if (p.projectType === "subcontrato") continue;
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
              ? "servicio sin maestro asignado"
              : "servicios sin maestro asignado"
          }${p.commune ? ` · ${p.commune}` : ""}`,
          actionLabel: "Enviar a maestro",
          onAction: () => router.push(`/visitas?proyecto=${p.id}`),
        });
      }
    }

    // 2. Approved projects with balance pending collection (for EP: executed EPs pending)
    for (const p of snapshot.projects) {
      if (!isApprovedProject(p)) continue;
      const fin = calculateProjectFinancials(
        p,
        snapshot.expenses,
        snapshot.payments
      );
      const collectible =
        p.projectType === "subcontrato"
          ? Math.max(0, calculateProjectEpSummary(p).totalExecuted - fin.paidByClient)
          : fin.pendingToCollect;
      if (collectible > 0) {
        list.push({
          id: `pay-${p.id}`,
          kind: "payment",
          title: p.title,
          text:
            p.projectType === "subcontrato"
              ? `EPs ejecutados por cobrar: ${formatMoney(collectible)}`
              : `Saldo por cobrar ${formatMoney(collectible)}`,
          actionLabel: "Registrar cobro",
          onAction: () => openDrawer("payment", { projectId: p.id }),
        });
      }
    }

    // 3. Sent quotes waiting for client approval
    for (const p of quotedProjects) {
      const fin = calculateProjectFinancials(
        p,
        snapshot.expenses,
        snapshot.payments
      );
      list.push({
        id: `quote-${p.id}`,
        kind: "quote",
        title: p.title,
        text: `Presupuesto enviado por ${formatMoney(fin.totalCharged)} · pendiente de aprobación`,
        actionLabel: "Revisar",
        onAction: () => router.push(`/proyectos/${p.id}`),
      });
    }

    return list;
  }, [
    snapshot.projects,
    snapshot.expenses,
    snapshot.payments,
    quotedProjects,
    openDrawer,
    router,
  ]);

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
          <>
            <SegmentedControl
              value={period}
              onChange={setPeriod}
              options={[
                { value: "mes", label: "Este mes" },
                { value: "trimestre", label: "3 meses" },
                { value: "anio", label: "Año" },
              ]}
            />
            <Button variant="primary" onClick={() => openDrawer("project")}>
              <Plus size={15} />
              Nuevo proyecto
            </Button>
          </>
        }
      />

      {quotedProjects.length > 0 ? (
        <div className="mb-4 px-4 py-2.5 rounded-md border border-[var(--border)] bg-[var(--card)] flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <div className="flex items-center gap-2 min-w-0">
            <FileText
              size={15}
              className="text-[var(--brand)] shrink-0"
              weight="duotone"
            />
            <span className="text-[var(--muted-foreground)]">
              <strong className="text-[var(--foreground)] font-medium">
                {quotedProjects.length}{" "}
                {quotedProjects.length === 1
                  ? "presupuesto enviado"
                  : "presupuestos enviados"}
              </strong>{" "}
              por{" "}
              <span className="tabular-nums font-medium text-[var(--foreground)]">
                {formatMoney(quotedTotal)}
              </span>{" "}
              (no se suman hasta aprobar la obra).
            </span>
          </div>
          <Link
            href="/proyectos"
            className="text-xs font-medium text-[var(--brand)] hover:underline shrink-0"
          >
            Ver cotizaciones
          </Link>
        </div>
      ) : null}

      <StatGrid
        items={[
          {
            label: "En obras (ejecutado)",
            value: formatMoney(totals.totalRecognized),
            sub: `Recibido ${formatMoney(totals.paidByClient)} · Por cobrar ${formatMoney(totals.pendingToCollect)}`,
          },
          {
            label: "Gastado",
            value: formatMoney(totals.totalExpenses),
            sub: `${formatPct(totals.totalExpenses, totals.totalRecognized)} de lo ejecutado`,
          },
          {
            label: "Reservado para arreglos",
            value: formatMoney(totals.repairReserve),
            sub: `Fondo disponible ${formatMoney(warrantyFund.available)}`,
          },
          {
            label: "Te queda",
            value: formatMoney(totals.netProfit),
            sub:
              totals.workedDays > 0
                ? `Margen ${formatPct(totals.netProfit, totals.totalRecognized)} · ${formatMoney(totals.profitPerDay)} por día`
                : `Margen ${formatPct(totals.netProfit, totals.totalRecognized)} · registra días en cada obra`,
            accentColor:
              totals.netProfit >= 0 ? "var(--success)" : "var(--error)",
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mt-4">
        <Panel className="lg:col-span-2 p-4">
          <h2 className="text-[13px] font-semibold mb-4">
            Cómo se reparte lo ejecutado
          </h2>
          <div className="h-2.5 rounded-full overflow-hidden flex bg-[var(--background)]">
            {distributionParts.map((part) => (
              <div
                key={part.label}
                style={{
                  width: `${
                    totals.totalRecognized > 0
                      ? (part.value / totals.totalRecognized) * 100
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
                    {formatPct(part.value, totals.totalRecognized)}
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
              {pendingActions.slice(0, 6).map((item) => (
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
                            : item.kind === "quote"
                              ? "var(--brand)"
                              : "var(--muted-foreground)",
                      }}
                    >
                      {item.kind === "visit" ? (
                        <MapPin size={16} />
                      ) : item.kind === "quote" ? (
                        <FileText size={16} />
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
          projects={periodProjects}
          clients={snapshot.clients}
          expenses={snapshot.expenses}
          payments={snapshot.payments}
          emptyText="Sin proyectos en este periodo"
        />
      </Panel>
    </div>
  );
}
