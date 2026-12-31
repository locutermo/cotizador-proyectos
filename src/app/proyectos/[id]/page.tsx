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
  UserCircle,
} from "@/components/icons";
import { PROJECT_STATUS_META } from "@/components/shared/domain-meta";
import { ExpensesList } from "@/components/shared/expenses-list";
import { PaymentsList } from "@/components/shared/payments-list";
import { ProjectServicesList } from "@/components/shared/project-services-list";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  PageHeader,
  Panel,
  PanelHeader,
  StatusDot,
} from "@/components/ui/primitives";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Select } from "@/components/ui/select";
import { useApp } from "@/contexts/app-context";
import {
  calculateProjectFinancials,
  formatMoney,
  formatShortDate,
  formatShortDateWithYear,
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

  const cycleServiceStatus = async (
    serviceId: string,
    current: ServiceStatus
  ) => {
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
            <Select
              compact
              aria-label="Estado del proyecto"
              value={project.status}
              onChange={(e) => {
                const next = e.target.value as ProjectStatus;
                updateProjectStatus(project.id, next);
                showToast(
                  `Estado actualizado a ${PROJECT_STATUS_META[next].label}`
                );
              }}
              className="w-auto min-w-[125px] bg-[var(--card)]"
            >
              {(
                ["en_curso", "terminado", "garantia", "cotizado"] as ProjectStatus[]
              ).map((st) => (
                <option key={st} value={st}>
                  {PROJECT_STATUS_META[st].label}
                </option>
              ))}
            </Select>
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
            {client ? (
              <Link
                href={`/clientes/${client.id}`}
                className="inline-flex items-center gap-1.5 hover:text-[var(--foreground)] transition-colors"
              >
                <UserCircle size={14} />
                {client.fullName}
              </Link>
            ) : null}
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
                  className="w-12 h-7 sm:h-6 px-1.5 text-center rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--foreground)] tabular-nums text-xs"
                />
                días
              </span>
            </span>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* Financial Summary First on Mobile & Tablet? Keeps right sticky on lg, top summary visible fast */}
        <div className="order-first lg:order-last space-y-4 lg:sticky lg:top-6">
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
            <ProgressBar percent={paidPct} color="var(--success)" />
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

        {/* Left 2 Columns: Services, Expenses, Payments */}
        <div className="lg:col-span-2 space-y-4">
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
            <ProjectServicesList
              services={project.services}
              catalog={snapshot.catalog}
              mode="detailed"
              onCycleStatus={cycleServiceStatus}
            />
          </Panel>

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
            <ExpensesList
              expenses={projectExpenses}
              footerLabel="Total gastos del proyecto"
              footerAmount={fin.totalExpenses}
              onDelete={(id) => {
                deleteExpense(id);
                showToast("Gasto eliminado");
              }}
            />
          </Panel>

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
            <PaymentsList
              payments={projectPayments}
              onDelete={(id) => {
                deletePayment(id);
                showToast("Cobro eliminado");
              }}
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}
