"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  ChatCircle,
  Check,
  Copy,
  MapPin,
  Phone,
  Warning,
} from "@/components/icons";
import { SERVICE_STATUS_META } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { MoneyInput } from "@/components/ui/money-input";
import {
  EmptyState,
  Field,
  PageHeader,
  Panel,
  PanelHeader,
  StatusDot,
  TextInput,
} from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import {
  calculateProjectFinancials,
  formatMoney,
  formatQty,
  formatShortDate,
} from "@/domain/finance";
import type { Project } from "@/domain/types";
import {
  buildWhatsAppUrl,
  buildWorkerWhatsAppMessage,
  calculateSuggestedVisitPay,
} from "@/domain/work-orders";
import { addDaysIsoDate, todayIsoDate } from "@/lib/utils";

function VisitasWorkspace({
  project,
  onChangeProject,
}: {
  project: Project;
  onChangeProject: (projectId: string) => void;
}) {
  const { snapshot, createWorker, createWorkOrder, showToast } = useApp();

  const initialSelection = React.useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const s of project.services) {
      if (s.status !== "completado") map[s.id] = true;
    }
    return map;
  }, [project.services]);

  const initialWorker = React.useMemo(
    () =>
      snapshot.workers.find((w) => w.id === project.defaultWorkerId) ??
      snapshot.workers[0],
    [snapshot.workers, project.defaultWorkerId]
  );

  const [selectedIds, setSelectedIds] = React.useState<Record<string, boolean>>(
    () => initialSelection
  );
  const [workerId, setWorkerId] = React.useState(() => initialWorker?.id ?? "");
  const [scheduledDate, setScheduledDate] = React.useState(() =>
    addDaysIsoDate(todayIsoDate(), 1)
  );
  const [agreedPay, setAgreedPay] = React.useState(() =>
    calculateSuggestedVisitPay(project.services, initialSelection, initialWorker)
  );
  const [registerLaborExpense, setRegisterLaborExpense] = React.useState(true);
  const [addWorkedDay, setAddWorkedDay] = React.useState(true);
  const [copied, setCopied] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const client = snapshot.clients.find((c) => c.id === project.clientId);
  const selectedWorker =
    snapshot.workers.find((w) => w.id === workerId) ?? snapshot.workers[0];

  const workerOptions = React.useMemo<ComboboxOption[]>(
    () =>
      snapshot.workers.map((w) => ({
        id: w.id,
        label: w.fullName,
        sub: `${w.specialty} · ${formatMoney(w.dailyRate)}`,
      })),
    [snapshot.workers]
  );

  const clientMap = React.useMemo(
    () => new Map(snapshot.clients.map((c) => [c.id, c.fullName])),
    [snapshot.clients]
  );

  const pendingServices = project.services.filter(
    (s) => s.status !== "completado"
  );
  const selectedServices = pendingServices.filter((s) => selectedIds[s.id]);
  const unselectedPending = pendingServices.filter((s) => !selectedIds[s.id]);

  const message = buildWorkerWhatsAppMessage({
    project,
    client,
    selectedServices,
    scheduledDate,
    agreedPay,
  });

  const waHref = buildWhatsAppUrl(selectedWorker?.phone ?? "", message);

  const toggleService = (serviceId: string) => {
    const next = { ...selectedIds, [serviceId]: !selectedIds[serviceId] };
    setSelectedIds(next);
    setAgreedPay(
      calculateSuggestedVisitPay(project.services, next, selectedWorker)
    );
    setCopied(false);
  };

  const includeAllPending = () => {
    const next = { ...selectedIds };
    for (const s of pendingServices) next[s.id] = true;
    setSelectedIds(next);
    setAgreedPay(
      calculateSuggestedVisitPay(project.services, next, selectedWorker)
    );
    setCopied(false);
  };

  const handleSelectWorker = (nextId: string) => {
    setWorkerId(nextId);
    const nextWorker = snapshot.workers.find((w) => w.id === nextId);
    setAgreedPay(
      calculateSuggestedVisitPay(project.services, selectedIds, nextWorker)
    );
  };

  const handleCreateWorker = async (name: string) => {
    const created = await createWorker({ fullName: name });
    setWorkerId(created.id);
    setAgreedPay(
      calculateSuggestedVisitPay(project.services, selectedIds, created)
    );
    showToast(`Maestro "${created.fullName}" agregado`);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  const handleConfirmVisit = async () => {
    if (selectedServices.length === 0 || !selectedWorker) return;
    setSaving(true);
    try {
      await createWorkOrder({
        projectId: project.id,
        workerId: selectedWorker.id,
        scheduledDate,
        agreedLaborCost: agreedPay,
        serviceIds: selectedServices.map((s) => s.id),
        instructions: "",
        registerLaborExpense,
        addWorkedDay,
      });
      showToast(
        `Visita confirmada · ${selectedWorker.fullName}, ${formatShortDate(scheduledDate)}`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Visitas"
        actions={
          <select
            aria-label="Proyecto"
            value={project.id}
            onChange={(e) => onChangeProject(e.target.value)}
            className="h-9 px-2.5 rounded-md border border-[var(--border)] bg-[var(--card)] text-[13px] min-w-[260px] focus:outline-none focus:border-[var(--brand)]"
          >
            {snapshot.projects.map((p) => {
              const pendCount = p.services.filter(
                (s) => s.status !== "completado"
              ).length;
              return (
                <option key={p.id} value={p.id}>
                  {p.title} · {clientMap.get(p.clientId) ?? ""} ({pendCount})
                </option>
              );
            })}
          </select>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
        <Panel className="overflow-hidden lg:col-span-3">
          <div className="p-4 border-b border-[var(--border)]">
            <div className="text-[13px] font-semibold">{project.title}</div>
            <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-[var(--muted-foreground)]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} />
                {project.address}, {project.commune}
              </span>
              {client && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone size={14} />
                  {client.fullName} · {client.phone}
                </span>
              )}
            </div>
          </div>

          {unselectedPending.length > 0 && (
            <div
              className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)]"
              style={{ backgroundColor: "rgba(245,158,11,0.08)" }}
            >
              <div className="flex items-start gap-2 text-[13px]">
                <Warning
                  size={16}
                  weight="duotone"
                  style={{ color: "var(--warning)" }}
                  className="mt-0.5 shrink-0"
                />
                <span>
                  {unselectedPending.length === 1
                    ? "Queda 1 servicio"
                    : `Quedan ${unselectedPending.length} servicios`}{" "}
                  de esta dirección fuera de la visita. El maestro tendría que
                  volver otro día.
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={includeAllPending}>
                Incluir todos
              </Button>
            </div>
          )}

          {project.services.length > 0 ? (
            <ul>
              {project.services.map((srv) => {
                const done = srv.status === "completado";
                const sst = SERVICE_STATUS_META[srv.status];
                return (
                  <li
                    key={srv.id}
                    className="border-b border-[var(--border)] last:border-0"
                  >
                    <label
                      className={`flex items-start gap-3 px-4 py-3 ${
                        done
                          ? "opacity-55"
                          : "cursor-pointer hover:bg-[var(--sidebar)]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 w-4 h-4"
                        checked={done ? true : Boolean(selectedIds[srv.id])}
                        disabled={done}
                        onChange={() => toggleService(srv.id)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`text-[13px] font-medium ${
                              done ? "line-through" : ""
                            }`}
                          >
                            {srv.name}
                          </span>
                          <StatusDot label={sst.label} color={sst.color} />
                        </div>
                        <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                          {formatQty(srv.qty)} {srv.unit}
                          {srv.note ? ` · ${srv.note}` : ""}
                        </div>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState text="Sin servicios" />
          )}

          <div className="px-4 py-3 border-t border-[var(--border)] text-xs text-[var(--muted-foreground)]">
            {pendingServices.length > 0
              ? `${selectedServices.length} de ${pendingServices.length} servicios pendientes en esta visita`
              : "Todos los servicios están hechos"}
          </div>
        </Panel>

        <div className="lg:col-span-2 space-y-4">
          <Panel className="p-4 space-y-4">
            <h2 className="text-[13px] font-semibold">Asignación</h2>

            <Field id="v-worker" label="Maestro">
              <Combobox
                id="v-worker"
                value={workerId}
                displayValue={selectedWorker?.fullName ?? ""}
                options={workerOptions}
                placeholder="Buscar o agregar maestro..."
                creatable
                createPrefix="Agregar maestro"
                onSelect={(opt) => handleSelectWorker(opt.id)}
                onCreate={(name) => handleCreateWorker(name)}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field id="v-date" label="Fecha">
                <TextInput
                  id="v-date"
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                />
              </Field>
              <Field id="v-pay" label="Pago al maestro">
                <MoneyInput
                  id="v-pay"
                  value={agreedPay}
                  onChange={setAgreedPay}
                />
              </Field>
            </div>

            <div className="space-y-2 text-[13px]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4"
                  checked={registerLaborExpense}
                  onChange={(e) => setRegisterLaborExpense(e.target.checked)}
                />
                <span>Registrar el pago como gasto del proyecto</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4"
                  checked={addWorkedDay}
                  onChange={(e) => setAddWorkedDay(e.target.checked)}
                />
                <span>Sumar 1 día trabajado</span>
              </label>
            </div>

            <Button
              variant="primary"
              className="w-full"
              disabled={selectedServices.length === 0 || saving}
              onClick={handleConfirmVisit}
            >
              Confirmar visita
            </Button>
          </Panel>

          <Panel className="overflow-hidden">
            <PanelHeader
              title="Mensaje para el maestro"
              right={
                <span className="text-xs text-[var(--muted-foreground)]">
                  Sin precios del cliente
                </span>
              }
            />
            <pre className="px-4 py-3 text-[13px] leading-relaxed whitespace-pre-wrap font-sans overflow-x-auto">
              {message}
            </pre>
            <div className="px-4 py-3 border-t border-[var(--border)] flex gap-2">
              <Button variant="outline" className="flex-1" onClick={handleCopy}>
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? "Copiado" : "Copiar"}
              </Button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md text-[13px] font-medium border border-[var(--border)] bg-[var(--card)] hover:border-[var(--muted-foreground)] transition-colors"
              >
                <ChatCircle size={15} />
                WhatsApp
              </a>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function VisitasContent() {
  const searchParams = useSearchParams();
  const { snapshot } = useApp();

  const defaultProjectId = React.useMemo(() => {
    const fromQuery = searchParams.get("proyecto");
    if (fromQuery && snapshot.projects.some((p) => p.id === fromQuery)) {
      return fromQuery;
    }
    const ranked = [...snapshot.projects].sort(
      (a, b) =>
        calculateProjectFinancials(b, snapshot.expenses, snapshot.payments)
          .unassignedServicesCount -
        calculateProjectFinancials(a, snapshot.expenses, snapshot.payments)
          .unassignedServicesCount
    );
    return (
      ranked[0]?.id ??
      snapshot.projects.find((p) => p.status === "en_curso")?.id ??
      snapshot.projects[0]?.id ??
      ""
    );
  }, [searchParams, snapshot.projects, snapshot.expenses, snapshot.payments]);

  const [selectedProjectId, setSelectedProjectId] = React.useState(
    () => defaultProjectId
  );

  const activeProject =
    snapshot.projects.find((p) => p.id === selectedProjectId) ??
    snapshot.projects[0];

  if (!activeProject) {
    return (
      <Panel>
        <EmptyState text="No hay proyectos registrados todavía" />
      </Panel>
    );
  }

  return (
    <VisitasWorkspace
      key={activeProject.id}
      project={activeProject}
      onChangeProject={setSelectedProjectId}
    />
  );
}

export default function VisitasPage() {
  return (
    <React.Suspense
      fallback={
        <div className="text-[13px] text-[var(--muted-foreground)]">
          Cargando visitas...
        </div>
      }
    >
      <VisitasContent />
    </React.Suspense>
  );
}
