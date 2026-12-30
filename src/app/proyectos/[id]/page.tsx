"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  CalendarBlank,
  CaretRight,
  CreditCard,
  MapPin,
  Plus,
  Receipt,
  ShieldCheck,
  Trash,
  UserCircle,
} from "@/components/icons";
import {
  EXPENSE_CATEGORY_META,
  PAYMENT_METHOD_LABELS,
  PROJECT_STATUS_META,
  SERVICE_STATUS_META,
} from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  PageHeader,
  Panel,
  PanelHeader,
  StatusDot,
} from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import {
  calculateProjectFinancials,
  formatMoney,
  formatQty,
  formatShortDate,
  formatShortDateWithYear,
  serviceSubtotal,
} from "@/domain/finance";
import type { ProjectStatus, ServiceStatus } from "@/domain/types";

const SERVICE_STATUS_CYCLE: ServiceStatus[] = [
  "pendiente",
  "asignado",
  "en_curso",
  "completado",
];

export default function ProyectoDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    snapshot,
    openDrawer,
    updateProject,
    updateProjectStatus,
    updateProjectServiceStatus,
    deleteExpense,
    deletePayment,
    showToast,
  } = useApp();

  const project = snapshot.projects.find((p) => p.id === params.id);

  if (!project) {
    return (
      <Panel>
        <EmptyState
          text="Proyecto no encontrado"
          action={
            <Button variant="outline" onClick={() => router.push("/proyectos")}>
              Volver a proyectos
            </Button>
          }
        />
      </Panel>
    );
  }

  const client = snapshot.clients.find((c) => c.id === project.clientId);
  const fin = calculateProjectFinancials(
    project,
    snapshot.expenses,
    snapshot.payments
  );

  const projectExpenses = snapshot.expenses
    .filter((e) => e.projectId === project.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const projectPayments = snapshot.payments
    .filter((p) => p.projectId === project.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const paidPct =
    fin.totalCharged > 0
      ? Math.min(100, (fin.paidByClient / fin.totalCharged) * 100)
      : 0;

  const catalogMap = new Map(snapshot.catalog.map((c) => [c.id, c]));

  const cycleServiceStatus = async (serviceId: string, current: ServiceStatus) => {
    const idx = SERVICE_STATUS_CYCLE.indexOf(current);
    const next = SERVICE_STATUS_CYCLE[(idx + 1) % SERVICE_STATUS_CYCLE.length];
    await updateProjectServiceStatus(project.id, serviceId, next);
  };

  return (
    <div>
      <PageHeader
        title={project.title}
        breadcrumb={
          <>
            <Link href="/proyectos" className="hover:underline">
              Proyectos
            </Link>
            <CaretRight size={12} />
            <span>{project.code}</span>
          </>
        }
        actions={
          <>
            <select
              aria-label="Estado del proyecto"
              value={project.status}
              onChange={(e) => {
                const next = e.target.value as ProjectStatus;
                updateProjectStatus(project.id, next);
                showToast(`Estado actualizado a ${PROJECT_STATUS_META[next].label}`);
              }}
              className="h-8 px-2.5 rounded-md border border-[var(--border)] bg-[var(--card)] text-xs font-medium cursor-pointer focus:outline-none focus:border-[var(--brand)]"
            >
              {(["en_curso", "terminado", "garantia", "cotizado"] as ProjectStatus[]).map(
                (st) => (
                  <option key={st} value={st}>
                    {PROJECT_STATUS_META[st].label}
                  </option>
                )
              )}
            </select>
            <Button
              variant="outline"
              onClick={() => openDrawer("expense", { projectId: project.id })}
            >
              <Receipt size={15} />
              Gasto
            </Button>
            <Button
              variant="outline"
              onClick={() => openDrawer("payment", { projectId: project.id })}
            >
              <CreditCard size={15} />
              Cobro
            </Button>
            <Button
              variant="primary"
              onClick={() => router.push(`/visitas?proyecto=${project.id}`)}
            >
              <MapPin size={15} />
              Planificar visita
            </Button>
          </>
        }
        meta={
          <>
            <StatusDot
              label={PROJECT_STATUS_META[project.status].label}
              color={PROJECT_STATUS_META[project.status].color}
            />
            {client && (
              <Link
                href={`/clientes/${client.id}`}
                className="inline-flex items-center gap-1.5 hover:text-[var(--foreground)] transition-colors"
              >
                <UserCircle size={14} />
                {client.fullName}
              </Link>
            )}
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} />
              {project.address}, {project.commune}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarBlank size={14} />
              {formatShortDate(project.startDate)} –{" "}
              {formatShortDateWithYear(project.estimatedEndDate)} ·{" "}
              <span className="inline-flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  aria-label="Días trabajados"
                  value={project.workedDays}
                  onChange={(e) =>
                    updateProject(project.id, {
                      workedDays: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-12 h-6 px-1.5 text-center rounded border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] tabular-nums text-xs"
                />
                días trabajados
              </span>
            </span>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* Main Left 2 Columns */}
        <div className="lg:col-span-2 space-y-4">
          {/* Servicios */}
          <Panel className="overflow-hidden">
            <PanelHeader
              title="Servicios"
              right={
                fin.pendingServicesCount > 0 ? (
                  <span className="text-xs text-[var(--muted-foreground)]">
                    {fin.pendingServicesCount} por hacer
                  </span>
                ) : (
                  <span className="text-xs" style={{ color: "var(--success)" }}>
                    Completo
                  </span>
                )
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                    <th className="py-2.5 px-3.5 text-left">Servicio</th>
                    <th className="py-2.5 px-3.5 text-right">Cantidad</th>
                    <th className="py-2.5 px-3.5 text-right">Cobro unit.</th>
                    <th className="py-2.5 px-3.5 text-right">Maestro unit.</th>
                    <th className="py-2.5 px-3.5 text-left">Estado</th>
                    <th className="py-2.5 px-3.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {project.services.map((srv) => {
                    const cat = srv.catalogId
                      ? catalogMap.get(srv.catalogId)
                      : undefined;
                    const diffRef = Boolean(
                      cat &&
                        cat.referencePrice > 0 &&
                        srv.unitPrice !== cat.referencePrice
                    );
                    const sst = SERVICE_STATUS_META[srv.status];
                    return (
                      <tr key={srv.id} className="text-[13px]">
                        <td className="py-2.5 px-3.5">
                          <div>{srv.name}</div>
                          {srv.note && (
                            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                              {srv.note}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 text-right tabular-nums text-[var(--muted-foreground)] whitespace-nowrap">
                          {formatQty(srv.qty)} {srv.unit}
                        </td>
                        <td className="py-2.5 px-3.5 text-right tabular-nums">
                          <div
                            className={
                              diffRef
                                ? "font-medium"
                                : "text-[var(--muted-foreground)]"
                            }
                          >
                            {formatMoney(srv.unitPrice)}
                          </div>
                          {diffRef && cat && (
                            <div className="text-xs text-[var(--muted-foreground)]">
                              Ref. {formatMoney(cat.referencePrice)}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 text-right tabular-nums text-[var(--muted-foreground)]">
                          {srv.workerUnitCost > 0
                            ? formatMoney(srv.workerUnitCost)
                            : "—"}
                        </td>
                        <td className="py-2.5 px-3.5">
                          <button
                            type="button"
                            onClick={() =>
                              cycleServiceStatus(srv.id, srv.status)
                            }
                            title="Cambiar estado"
                            className="px-2 py-1 -ml-2 rounded hover:bg-[var(--sidebar)] cursor-pointer transition-colors"
                          >
                            <StatusDot label={sst.label} color={sst.color} />
                          </button>
                        </td>
                        <td className="py-2.5 px-3.5 text-right tabular-nums">
                          {formatMoney(serviceSubtotal(srv))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[var(--border)] text-[13px]">
                    <td colSpan={5} className="py-2.5 px-3.5 font-medium">
                      Total
                    </td>
                    <td className="py-2.5 px-3.5 text-right tabular-nums font-semibold">
                      {formatMoney(fin.totalCharged)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Panel>

          {/* Gastos */}
          <Panel className="overflow-hidden">
            <PanelHeader
              title="Gastos"
              right={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    openDrawer("expense", { projectId: project.id })
                  }
                >
                  <Plus size={13} />
                  Agregar
                </Button>
              }
            />
            {projectExpenses.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                      <th className="py-2.5 px-3.5 text-left">Fecha</th>
                      <th className="py-2.5 px-3.5 text-left">Detalle</th>
                      <th className="py-2.5 px-3.5 text-left">Tipo</th>
                      <th className="py-2.5 px-3.5 text-right">Monto</th>
                      <th className="py-2.5 px-2 w-9" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {projectExpenses.map((exp) => {
                      const catMeta = EXPENSE_CATEGORY_META[exp.category];
                      const CatIcon = catMeta.icon;
                      return (
                        <tr key={exp.id} className="text-[13px]">
                          <td className="py-2.5 px-3.5 text-[var(--muted-foreground)] whitespace-nowrap">
                            {formatShortDate(exp.date)}
                          </td>
                          <td className="py-2.5 px-3.5">
                            <div>{exp.detail}</div>
                            {exp.vendor && (
                              <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                                {exp.vendor}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3.5">
                            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] whitespace-nowrap">
                              <CatIcon size={14} />
                              {catMeta.label}
                            </span>
                          </td>
                          <td
                            className={`py-2.5 px-3.5 text-right tabular-nums ${
                              exp.category === "garantia"
                                ? "text-[var(--muted-foreground)]"
                                : ""
                            }`}
                          >
                            {formatMoney(exp.amount)}
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            <button
                              type="button"
                              aria-label="Eliminar gasto"
                              onClick={() => {
                                deleteExpense(exp.id);
                                showToast("Gasto eliminado");
                              }}
                              className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--sidebar)] cursor-pointer"
                            >
                              <Trash size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[var(--border)] text-[13px]">
                      <td colSpan={3} className="py-2.5 px-3.5 font-medium">
                        Total gastos del proyecto
                      </td>
                      <td className="py-2.5 px-3.5 text-right tabular-nums font-semibold">
                        {formatMoney(fin.totalExpenses)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <EmptyState text="Sin gastos registrados" />
            )}
          </Panel>

          {/* Cobros */}
          <Panel className="overflow-hidden">
            <PanelHeader
              title="Cobros"
              right={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    openDrawer("payment", { projectId: project.id })
                  }
                >
                  <Plus size={13} />
                  Agregar
                </Button>
              }
            />
            {projectPayments.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                      <th className="py-2.5 px-3.5 text-left">Fecha</th>
                      <th className="py-2.5 px-3.5 text-left">Medio</th>
                      <th className="py-2.5 px-3.5 text-left">Nota</th>
                      <th className="py-2.5 px-3.5 text-right">Monto</th>
                      <th className="py-2.5 px-2 w-9" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {projectPayments.map((pay) => (
                      <tr key={pay.id} className="text-[13px]">
                        <td className="py-2.5 px-3.5 text-[var(--muted-foreground)] whitespace-nowrap">
                          {formatShortDate(pay.date)}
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
                        <td className="py-2.5 px-2 text-right">
                          <button
                            type="button"
                            aria-label="Eliminar cobro"
                            onClick={() => {
                              deletePayment(pay.id);
                              showToast("Cobro eliminado");
                            }}
                            className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--sidebar)] cursor-pointer"
                          >
                            <Trash size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState text="Sin cobros registrados" />
            )}
          </Panel>
        </div>

        {/* Sticky Right Column: Resultado & Cobro al cliente */}
        <div className="space-y-4 lg:sticky lg:top-6">
          <Panel className="p-4 text-[13px]">
            <h2 className="text-[13px] font-semibold mb-3">Resultado</h2>

            <div className="space-y-2">
              <div className="flex justify-between gap-3 font-medium">
                <span>Cobrado</span>
                <span className="tabular-nums">
                  {formatMoney(fin.totalCharged)}
                </span>
              </div>
              <div className="space-y-1.5 pl-3 border-l border-[var(--border)] text-[var(--muted-foreground)]">
                <div className="flex justify-between gap-3">
                  <span>Materiales</span>
                  <span className="tabular-nums">
                    {formatMoney(-fin.materiales)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Mano de obra</span>
                  <span className="tabular-nums">
                    {formatMoney(-fin.manoObra)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Traslados y otros</span>
                  <span className="tabular-nums">
                    {formatMoney(-(fin.traslado + fin.otros))}
                  </span>
                </div>
              </div>
              <div className="flex justify-between gap-3 pt-2 border-t border-[var(--border)]">
                <span>Después de gastos</span>
                <span className="tabular-nums">
                  {formatMoney(fin.operatingMargin)}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-[var(--border)]">
              <div className="flex justify-between items-center">
                <label
                  htmlFor="reserve-slider"
                  className="inline-flex items-center gap-1.5"
                >
                  <ShieldCheck size={14} />
                  Reserva para arreglos
                </label>
                <span className="tabular-nums font-medium">
                  {project.reservePct}%
                </span>
              </div>
              <input
                id="reserve-slider"
                type="range"
                min={0}
                max={20}
                step={1}
                value={project.reservePct}
                onChange={(e) =>
                  updateProject(project.id, {
                    reservePct: Number(e.target.value),
                  })
                }
                className="w-full mt-2 cursor-pointer"
              />
              <div className="flex justify-between text-[var(--muted-foreground)]">
                <span>Monto apartado</span>
                <span className="tabular-nums">
                  {formatMoney(-fin.repairReserve)}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-[var(--border)] flex justify-between items-baseline">
              <span className="font-medium">Te queda</span>
              <span
                className="tabular-nums text-xl font-semibold"
                style={{ color: "var(--success)" }}
              >
                {formatMoney(fin.netProfit)}
              </span>
            </div>

            <div className="mt-1 flex justify-between text-xs text-[var(--muted-foreground)]">
              <span>
                Margen{" "}
                <span className="tabular-nums">
                  {fin.netMarginPct.toFixed(0)}%
                </span>
              </span>
              <span>
                <span className="tabular-nums">
                  {formatMoney(fin.profitPerDay)}
                </span>{" "}
                por día
              </span>
            </div>
          </Panel>

          <Panel className="p-4 text-[13px]">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-[13px] font-semibold">Cobro al cliente</h2>
              <span className="tabular-nums text-xs text-[var(--muted-foreground)]">
                {Math.round(paidPct)}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--background)] overflow-hidden">
              <div
                className="h-full transition-all"
                style={{
                  width: `${paidPct}%`,
                  backgroundColor: "var(--success)",
                }}
              />
            </div>
            <div className="mt-3 space-y-1.5">
              <div className="flex justify-between gap-3">
                <span>Recibido</span>
                <span className="tabular-nums">
                  {formatMoney(fin.paidByClient)}
                </span>
              </div>
              <div className="flex justify-between gap-3 font-medium">
                <span>Saldo</span>
                <span
                  className="tabular-nums"
                  style={
                    fin.pendingToCollect > 0
                      ? { color: "var(--warning)" }
                      : undefined
                  }
                >
                  {fin.pendingToCollect > 0
                    ? formatMoney(fin.pendingToCollect)
                    : "Pagado"}
                </span>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
