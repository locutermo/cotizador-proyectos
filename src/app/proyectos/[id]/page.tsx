"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  CalendarBlank,
  CaretRight,
  CheckCircle,
  Copy,
  CreditCard,
  FileText,
  MapPin,
  PencilSimple,
  Plus,
  Receipt,
  ShieldCheck,
  Trash,
  UserCircle,
  X,
} from "@/components/icons";
import { CloseProjectModal } from "@/components/shared/close-project-modal";
import {
  PROJECT_STATUS_META,
  PROJECT_TYPE_LABELS,
} from "@/components/shared/domain-meta";
import { EpDocumentModal } from "@/components/shared/ep-document-modal";
import { EpExecutionPanel } from "@/components/shared/ep-execution-panel";
import { ExpensesList } from "@/components/shared/expenses-list";
import { InlineServiceAdder } from "@/components/shared/inline-service-adder";
import { MeasurementsPanel } from "@/components/shared/measurements-panel";
import { PaymentsList } from "@/components/shared/payments-list";
import { ProjectServicesList } from "@/components/shared/project-services-list";
import { QuoteDocumentModal } from "@/components/shared/quote-document-modal";
import { ActionMenu } from "@/components/ui/action-menu";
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
  calculateProjectEpSummary,
  calculateProjectFinancials,
  formatMoney,
  formatQty,
  formatShortDate,
  formatShortDateWithYear,
  serviceEpExecuted,
  serviceEstimatedLabor,
  serviceSubtotal,
} from "@/domain/finance";
import type {
  Expense,
  MeasurementGroup,
  Payment,
  ProjectEp,
  ProjectService,
  ProjectStatus,
  ServiceStatus,
} from "@/domain/types";
import { addDaysIsoDate, createClientId, todayIsoDate } from "@/lib/utils";
import type {
  ExpenseInput,
  PaymentInput,
  ProjectServiceInput,
} from "@/lib/validation";

interface WorkerExpenseSuggestion {
  serviceName: string;
  workerId: string | null;
  workerName: string;
  suggestedAmount: number;
}

export default function ProyectoDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    snapshot,
    rawSnapshot,
    openDrawer,
    confirm,
    createProject,
    updateProject,
    updateProjectStatus,
    deleteProject,
    createCatalogItem,
    createWorker,
    addProjectService,
    updateProjectService,
    updateProjectServiceStatus,
    deleteProjectService,
    updateExpense,
    deleteExpense,
    updatePayment,
    deletePayment,
    showToast,
  } = useApp();

  const [quoteOpen, setQuoteOpen] = React.useState(false);
  const [epDocOpen, setEpDocOpen] = React.useState(false);
  const [closeModalOpen, setCloseModalOpen] = React.useState(false);
  const [addingServiceInline, setAddingServiceInline] = React.useState(false);
  const [justApprovedAdvance, setJustApprovedAdvance] = React.useState(false);
  const [expenseSuggestion, setExpenseSuggestion] =
    React.useState<WorkerExpenseSuggestion | null>(null);

  const workedDaysInputRef = React.useRef<HTMLInputElement>(null);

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

  const isDirectQuote = project.projectType !== "subcontrato";

  const client =
    snapshot.clients.find((c) => c.id === project.clientId) ??
    rawSnapshot.clients.find((c) => c.id === project.clientId);
  const fin = calculateProjectFinancials(
    project,
    snapshot.expenses,
    snapshot.payments
  );

  const epSummary = !isDirectQuote
    ? calculateProjectEpSummary(project)
    : null;
  const executedPendingToCollect = epSummary
    ? Math.max(0, epSummary.totalExecuted - fin.paidByClient)
    : 0;
  const executedNetProfit = epSummary
    ? epSummary.totalExecuted -
      fin.totalExpenses -
      Math.round(epSummary.totalExecuted * ((project.reservePct || 0) / 100))
    : 0;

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

  const existingSections = Array.from(
    new Set(project.services.map((s) => s.section).filter(Boolean) as string[])
  );
  const existingAreas = Array.from(
    new Set(project.services.map((s) => s.area).filter(Boolean) as string[])
  );

  const isReadyToClose =
    project.status === "en_curso" &&
    project.services.length > 0 &&
    fin.pendingServicesCount === 0 &&
    (epSummary ? executedPendingToCollect === 0 : fin.pendingToCollect === 0);

  const handleStatusSelect = async (nextStatus: ProjectStatus) => {
    if (nextStatus === "terminado" && project.status !== "terminado") {
      setCloseModalOpen(true);
      return;
    }
    await updateProjectStatus(project.id, nextStatus);
    showToast("Estado actualizado");
  };

  const handleApproveQuote = async () => {
    await updateProjectStatus(project.id, "en_curso");
    showToast("Presupuesto aprobado · obra iniciada");
    if (fin.paidByClient === 0 && fin.totalCharged > 0) {
      setJustApprovedAdvance(true);
    }
  };

  const handleConfirmCloseProject = async ({
    workedDays,
    actualEndDate,
  }: {
    workedDays: number;
    actualEndDate: string;
  }) => {
    await updateProject(project.id, {
      status: "terminado",
      workedDays,
      actualEndDate,
    });
    showToast("Obra cerrada y marcada como terminada");
  };

  const handleDuplicateProject = async () => {
    const start = todayIsoDate();
    const { project: copy } = await createProject({
      clientId: project.clientId,
      projectType: project.projectType,
      title: `${project.title} (copia)`,
      quoteTitle: project.quoteTitle ?? "",
      address: project.address,
      commune: project.commune,
      startDate: start,
      estimatedEndDate: addDaysIsoDate(start, 7),
      reservePct: project.reservePct,
      includeIva: project.includeIva,
      ivaPct: project.ivaPct,
      quoteConditions: [...project.quoteConditions],
      measurements: project.measurements.map((g) => ({
        ...g,
        id: createClientId("mg"),
        linkedServiceId: null,
        items: g.items.map((it) => ({ ...it, id: createClientId("mi") })),
      })),
      eps:
        project.projectType === "subcontrato"
          ? [{ id: createClientId("ep"), number: 1, label: "EP 1", date: start }]
          : [],
      advancePayment: 0,
      notes: project.notes,
      services: project.services.map((s) => ({
        catalogId: s.catalogId ?? null,
        itemCode: s.itemCode ?? "",
        area: s.area ?? "",
        section: s.section ?? "Instalación",
        name: s.name,
        qty: s.unit === "global" ? 1 : s.qty,
        unit: s.unit,
        unitPrice: s.unitPrice,
        workerUnitCost: s.workerUnitCost,
        assignedWorkerId: null,
        note: s.note,
      })),
    });
    showToast(`Proyecto duplicado como ${copy.code}`);
    router.push(`/proyectos/${copy.id}`);
  };

  const handleServiceStatusChange = async (
    serviceId: string,
    nextStatus: ServiceStatus,
    assignedWorkerId: string | null
  ) => {
    const prevService = project.services.find((s) => s.id === serviceId);
    await updateProjectServiceStatus(
      project.id,
      serviceId,
      nextStatus,
      assignedWorkerId
    );

    // Suggest recording labor expense when marking a service done
    if (
      prevService &&
      prevService.status !== "completado" &&
      nextStatus === "completado"
    ) {
      const workerId = assignedWorkerId ?? prevService.assignedWorkerId ?? null;
      const worker = workerId
        ? snapshot.workers.find((w) => w.id === workerId)
        : undefined;
      const estLabor = serviceEstimatedLabor(prevService);
      const suggestedAmount =
        estLabor > 0 ? estLabor : worker?.dailyRate ?? 0;

      if (suggestedAmount > 0 || worker) {
        setExpenseSuggestion({
          serviceName: prevService.name,
          workerId,
          workerName: worker?.fullName ?? "",
          suggestedAmount,
        });
      }
    }
  };

  const handleQuickCreateWorker = async (fullName: string) => {
    const created = await createWorker({ fullName });
    showToast(`Maestro "${created.fullName}" agregado`);
    return created;
  };

  const handleQuickCreateCatalogItem = async (input: {
    name: string;
    defaultSection?: string;
    unit: string;
  }) => {
    const created = await createCatalogItem({
      name: input.name,
      defaultSection: input.defaultSection,
      unit: input.unit,
      referencePrice: 0,
      referenceWorkerCost: 0,
    });
    showToast(`Servicio "${created.name}" agregado al catálogo`);
    return created;
  };

  const handleAddInlineService = async (input: ProjectServiceInput) => {
    await addProjectService(project.id, input);
    showToast(isDirectQuote ? "Servicio agregado" : "Partida agregada");
  };

  const handleDeleteProject = async () => {
    const ok = await confirm({
      title: "Eliminar proyecto",
      description: `Se archivará "${project.title}" junto con sus gastos y cobros asociados en las vistas activas. Podrás restaurarlo desde Configuración.`,
      confirmLabel: "Eliminar proyecto",
      variant: "danger",
    });
    if (!ok) return;
    await deleteProject(project.id);
    showToast("Proyecto eliminado");
    router.push("/proyectos");
  };

  const handleDeleteService = async (srv: ProjectService) => {
    const ok = await confirm({
      title: "Eliminar servicio",
      description: `Se archivará "${srv.name}" de este proyecto. Podrás restaurarlo desde Configuración.`,
      confirmLabel: "Eliminar",
      variant: "danger",
    });
    if (!ok) return;
    await deleteProjectService(project.id, srv.id);
    showToast("Servicio eliminado");
  };

  const handleDeleteExpense = async (exp: Expense) => {
    const ok = await confirm({
      title: "Eliminar gasto",
      description: `Se archivará "${exp.detail}" (${formatMoney(exp.amount)}). Podrás restaurarlo desde Configuración.`,
      confirmLabel: "Eliminar",
      variant: "danger",
    });
    if (!ok) return;
    await deleteExpense(exp.id);
    showToast("Gasto eliminado");
  };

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

  const handleDeleteMeasurementGroup = (group: MeasurementGroup) =>
    confirm({
      title: "Eliminar sector de medición",
      description: `Se quitará el detalle "${group.title}" (${group.items.length} ${
        group.items.length === 1 ? "ambiente" : "ambientes"
      }) de este presupuesto.`,
      confirmLabel: "Eliminar",
      variant: "danger",
    });

  const handleApplyMeasurement = async (serviceId: string, qty: number) => {
    await updateProjectService(project.id, serviceId, { qty });
    showToast(`Cantidad actualizada a ${formatQty(qty)}`);
  };

  const handleAddEp = async () => {
    const currentEps = project.eps ?? [];
    const nextNum =
      currentEps.reduce((acc, e) => Math.max(acc, e.number), 0) + 1;
    const newEp: ProjectEp = {
      id: createClientId("ep"),
      number: nextNum,
      label: `EP ${nextNum}`,
      date: todayIsoDate(),
    };
    await updateProject(project.id, { eps: [...currentEps, newEp] });
    showToast(`${newEp.label} creado`);
    return newEp;
  };

  const handleUpdateEp = async (
    epId: string,
    patch: Partial<Pick<ProjectEp, "label" | "date" | "note">>
  ) => {
    const nextEps = (project.eps ?? []).map((e) =>
      e.id === epId ? { ...e, ...patch } : e
    );
    await updateProject(project.id, { eps: nextEps });
  };

  const handleDeleteEp = async (ep: ProjectEp) => {
    const ok = await confirm({
      title: `Eliminar ${ep.label}`,
      description: `Se quitará ${ep.label} y los montos de avance asignados a ese período en las partidas del proyecto.`,
      confirmLabel: "Eliminar EP",
      variant: "danger",
    });
    if (!ok) return;

    const nextEps = (project.eps ?? []).filter((e) => e.id !== ep.id);
    const validIds = new Set(nextEps.map((e) => e.id));
    await updateProject(project.id, { eps: nextEps });

    for (const srv of project.services) {
      if (srv.epAllocations && ep.id in srv.epAllocations) {
        const nextAllocations = { ...srv.epAllocations };
        delete nextAllocations[ep.id];
        await updateProjectService(project.id, srv.id, {
          epAllocations: nextAllocations,
        });
        const executed = serviceEpExecuted(
          { epAllocations: nextAllocations },
          validIds
        );
        const total = serviceSubtotal(srv);
        const nextStatus: ServiceStatus =
          total > 0 && executed >= total
            ? "completado"
            : executed > 0
              ? "en_curso"
              : "pendiente";
        if (nextStatus !== srv.status) {
          await updateProjectServiceStatus(project.id, srv.id, nextStatus);
        }
      }
    }
    showToast(`${ep.label} eliminado`);
  };

  const handleUpdateEpAllocation = async (
    srv: ProjectService,
    epId: string,
    amount: number
  ) => {
    const nextAllocations: Record<string, number> = {
      ...(srv.epAllocations ?? {}),
    };
    const clean = Math.max(0, Math.round(amount || 0));
    if (clean > 0) {
      nextAllocations[epId] = clean;
    } else {
      delete nextAllocations[epId];
    }

    await updateProjectService(project.id, srv.id, {
      epAllocations: nextAllocations,
    });

    const validIds = new Set((project.eps ?? []).map((e) => e.id));
    const executed = serviceEpExecuted(
      { epAllocations: nextAllocations },
      validIds
    );
    const total = serviceSubtotal(srv);
    const nextStatus: ServiceStatus =
      total > 0 && executed >= total
        ? "completado"
        : executed > 0
          ? "en_curso"
          : "pendiente";
    if (nextStatus !== srv.status) {
      await updateProjectServiceStatus(project.id, srv.id, nextStatus);
    }
  };

  const handleInlineUpdateService = async (
    serviceId: string,
    patch: Partial<ProjectServiceInput>
  ) => {
    const updated = await updateProjectService(project.id, serviceId, patch);
    if (!isDirectQuote) {
      const validIds = new Set((project.eps ?? []).map((e) => e.id));
      const executed = serviceEpExecuted(updated, validIds);
      const total = serviceSubtotal(updated);
      const nextStatus: ServiceStatus =
        total > 0 && executed >= total
          ? "completado"
          : executed > 0
            ? "en_curso"
            : "pendiente";
      if (nextStatus !== updated.status) {
        await updateProjectServiceStatus(project.id, serviceId, nextStatus);
      }
    }
  };

  const handleInlineUpdateExpense = async (id: string, input: ExpenseInput) => {
    await updateExpense(id, input);
    showToast("Gasto actualizado");
  };

  const handleInlineUpdatePayment = async (id: string, input: PaymentInput) => {
    await updatePayment(id, input);
    showToast("Cobro actualizado");
  };

  const handleCollectEp = (ep: ProjectEp, amount: number) => {
    openDrawer("payment", {
      projectId: project.id,
      prefillAmount: amount,
      prefillNote: ep.label,
    });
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
            <span className="tabular-nums">{project.code}</span>
            <span>·</span>
            <span>{PROJECT_TYPE_LABELS[project.projectType]}</span>
          </>
        }
        actions={
          <>
            <Select
              aria-label="Estado del proyecto"
              value={project.status}
              onChange={(e) =>
                handleStatusSelect(e.target.value as ProjectStatus)
              }
              className="w-auto min-w-[126px] bg-[var(--card)]"
            >
              <option value="cotizado">Cotizado</option>
              <option value="en_curso">En curso</option>
              <option value="terminado">Terminado</option>
              <option value="garantia">En garantía</option>
              <option value="cancelado">Cancelado</option>
            </Select>
            <Button
              variant="outline"
              onClick={() =>
                isDirectQuote ? setQuoteOpen(true) : setEpDocOpen(true)
              }
            >
              <FileText size={15} />
              {isDirectQuote ? "Presupuesto PDF" : "PDF EP"}
            </Button>
            {project.status === "cotizado" ? (
              <Button variant="primary" onClick={handleApproveQuote}>
                <CheckCircle size={15} />
                Aprobar obra
              </Button>
            ) : isReadyToClose ? (
              <Button
                variant="primary"
                onClick={() => setCloseModalOpen(true)}
              >
                <CheckCircle size={15} />
                Cerrar obra
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => router.push(`/visitas?proyecto=${project.id}`)}
              >
                <MapPin size={15} />
                Enviar a maestro
              </Button>
            )}
            <ActionMenu
              ariaLabel="Más acciones del proyecto"
              items={[
                {
                  id: "expense",
                  label: "Registrar gasto",
                  icon: Receipt,
                  onSelect: () =>
                    openDrawer("expense", { projectId: project.id }),
                },
                {
                  id: "payment",
                  label: "Registrar cobro",
                  icon: CreditCard,
                  onSelect: () =>
                    openDrawer("payment", { projectId: project.id }),
                },
                ...(project.status === "cotizado" || isReadyToClose
                  ? [
                      {
                        id: "worker-order",
                        label: "Enviar a maestro",
                        icon: MapPin,
                        onSelect: () =>
                          router.push(`/visitas?proyecto=${project.id}`),
                      },
                    ]
                  : []),
                ...(project.status === "en_curso" && !isReadyToClose
                  ? [
                      {
                        id: "close",
                        label: "Cerrar obra",
                        icon: CheckCircle,
                        onSelect: () => setCloseModalOpen(true),
                      },
                    ]
                  : []),
                {
                  id: "edit",
                  label: "Editar datos de obra",
                  icon: PencilSimple,
                  dividerBefore: true,
                  onSelect: () =>
                    openDrawer("project", { editId: project.id }),
                },
                {
                  id: "duplicate",
                  label: "Duplicar proyecto",
                  icon: Copy,
                  onSelect: handleDuplicateProject,
                },
                {
                  id: "delete",
                  label: "Eliminar proyecto",
                  icon: Trash,
                  variant: "danger",
                  dividerBefore: true,
                  onSelect: handleDeleteProject,
                },
              ]}
            />
          </>
        }
        meta={
          <>
            <StatusDot
              label={PROJECT_STATUS_META[project.status].label}
              color={PROJECT_STATUS_META[project.status].color}
            />
            {client ? (
              client.deletedAt ? (
                <span className="inline-flex items-center gap-1.5">
                  <UserCircle size={14} />
                  {client.fullName} (archivado)
                </span>
              ) : (
                <Link
                  href={`/clientes/${client.id}`}
                  className="inline-flex items-center gap-1.5 hover:text-[var(--foreground)] transition-colors"
                >
                  <UserCircle size={14} />
                  {client.fullName}
                  {client.rut ? ` · RUT ${client.rut}` : ""}
                </Link>
              )
            ) : null}
            {project.address || project.commune ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} />
                {[project.address, project.commune].filter(Boolean).join(", ")}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <CalendarBlank size={14} />
              {formatShortDate(project.startDate)} –{" "}
              {formatShortDateWithYear(
                project.actualEndDate || project.estimatedEndDate
              )}{" "}
              ·{" "}
              <span className="inline-flex items-center gap-1">
                <input
                  ref={workedDaysInputRef}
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

      {/* Lifecycle Action Banners */}
      {project.status === "cotizado" ? (
        <div className="mb-4 px-4 py-3 rounded-md border border-[var(--brand)]/35 bg-[var(--brand-soft)] flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div className="min-w-0">
            <div className="font-medium">
              Presupuesto enviado — pendiente de aprobación
            </div>
            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
              Mientras esté en estado Cotizado no se suma como ingreso en Inicio.
              Cuando el cliente apruebe, inicia la obra en 1 clic.
            </div>
          </div>
          <Button variant="primary" size="sm" onClick={handleApproveQuote}>
            <CheckCircle size={15} />
            Aprobar e iniciar obra
          </Button>
        </div>
      ) : null}

      {justApprovedAdvance && project.status === "en_curso" && fin.paidByClient === 0 ? (
        <div className="mb-4 px-4 py-3 rounded-md border border-[var(--border)] bg-[var(--card)] flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div className="min-w-0">
            <span className="font-medium">Obra iniciada.</span>{" "}
            <span className="text-[var(--muted-foreground)]">
              ¿El cliente transfirió el abono del 50% (
              {formatMoney(Math.round(fin.totalCharged / 2))})?
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setJustApprovedAdvance(false);
                openDrawer("payment", {
                  projectId: project.id,
                  prefillAmount: Math.round(fin.totalCharged / 2),
                  prefillNote: "Abono 50% al inicio",
                });
              }}
            >
              <CreditCard size={14} />
              Registrar abono 50%
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setJustApprovedAdvance(false)}
            >
              Más tarde
            </Button>
          </div>
        </div>
      ) : null}

      {isReadyToClose ? (
        <div className="mb-4 px-4 py-3 rounded-md border border-[var(--success)]/40 bg-[var(--card)] flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle
              size={18}
              weight="duotone"
              style={{ color: "var(--success)" }}
              className="shrink-0"
            />
            <div>
              <div className="font-medium">
                Trabajos y cobros completos — lista para cerrar
              </div>
              <div className="text-xs text-[var(--muted-foreground)]">
                Confirma los días trabajados y revisa la ganancia final antes de
                marcar la obra como terminada.
              </div>
            </div>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setCloseModalOpen(true)}
          >
            <CheckCircle size={14} />
            Cerrar obra
          </Button>
        </div>
      ) : null}

      {expenseSuggestion ? (
        <div className="mb-4 px-4 py-2.5 rounded-md border border-[var(--border)] bg-[var(--card)] flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div className="min-w-0">
            <span className="font-medium">Trabajo marcado como hecho.</span>{" "}
            <span className="text-[var(--muted-foreground)]">
              ¿Registrar pago de mano de obra
              {expenseSuggestion.workerName
                ? ` a ${expenseSuggestion.workerName}`
                : ""}
              {expenseSuggestion.suggestedAmount > 0
                ? ` por ${formatMoney(expenseSuggestion.suggestedAmount)}`
                : ""}
              ?
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const sug = expenseSuggestion;
                setExpenseSuggestion(null);
                openDrawer("expense", {
                  projectId: project.id,
                  expenseCategory: "mano_obra",
                  prefillWorkerId: sug.workerId,
                  prefillAmount: sug.suggestedAmount,
                  prefillDetail: sug.serviceName,
                });
              }}
            >
              <Receipt size={14} />
              Registrar pago
            </Button>
            <button
              type="button"
              aria-label="Descartar sugerencia"
              onClick={() => setExpenseSuggestion(null)}
              className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ) : null}

      {project.notes ? (
        <div className="mb-4 px-4 py-3 rounded-md border border-[var(--border)] bg-[var(--card)] text-[13px] text-[var(--muted-foreground)]">
          {project.notes}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="order-first lg:order-last space-y-4 lg:sticky lg:top-6 min-w-0">
          <Panel className="p-4 text-[13px]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[13px] font-semibold">Resultado</h2>
              {isDirectQuote ? (
                <button
                  type="button"
                  onClick={() =>
                    updateProject(project.id, {
                      includeIva: !project.includeIva,
                    })
                  }
                  className="text-xs px-2 py-0.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer transition-colors"
                >
                  {project.includeIva
                    ? `+ IVA (${project.ivaPct}%)`
                    : `Sin IVA (${project.ivaPct}%)`}
                </button>
              ) : null}
            </div>

            <div className="space-y-2">
              <div className="flex justify-between gap-3 font-medium">
                <span>
                  {!isDirectQuote
                    ? "Contrato (precio fijo)"
                    : project.includeIva
                      ? "Acordado (neto)"
                      : "Acordado"}
                </span>
                <span className="tabular-nums">
                  {formatMoney(fin.subtotalNet)}
                </span>
              </div>
              {project.includeIva ? (
                <div className="flex justify-between gap-3 text-xs text-[var(--muted-foreground)]">
                  <span>
                    IVA ({project.ivaPct}%) · total cliente{" "}
                    {formatMoney(fin.totalCharged)}
                  </span>
                  <span className="tabular-nums">
                    {formatMoney(fin.ivaAmount)}
                  </span>
                </div>
              ) : null}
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
                style={{
                  color:
                    fin.netProfit >= 0 ? "var(--success)" : "var(--error)",
                }}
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
              {project.workedDays > 0 ? (
                <span>
                  <span className="tabular-nums">
                    {formatMoney(fin.profitPerDay)}
                  </span>{" "}
                  por día
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    workedDaysInputRef.current?.focus();
                    workedDaysInputRef.current?.select();
                  }}
                  className="text-[var(--brand)] hover:underline cursor-pointer"
                >
                  Indicar días trabajados
                </button>
              )}
            </div>

            {epSummary && epSummary.totalExecuted < fin.subtotalNet ? (
              <div className="mt-3 pt-3 border-t border-[var(--border)] flex justify-between items-baseline gap-2 text-xs">
                <span className="text-[var(--muted-foreground)]">
                  A la fecha (sobre {formatMoney(epSummary.totalExecuted)}{" "}
                  ejecutados)
                </span>
                <span
                  className="tabular-nums font-semibold shrink-0"
                  style={{
                    color:
                      executedNetProfit >= 0
                        ? "var(--success)"
                        : "var(--error)",
                  }}
                >
                  {formatMoney(executedNetProfit)}
                </span>
              </div>
            ) : null}
          </Panel>

          <Panel className="p-4 text-[13px]">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-[13px] font-semibold">
                {isDirectQuote ? "Cobro al cliente" : "Cobro al contratista"}
              </h2>
              <span className="tabular-nums text-xs text-[var(--muted-foreground)]">
                {Math.round(paidPct)}%
              </span>
            </div>
            <ProgressBar percent={paidPct} color="var(--success)" />
            <div className="mt-3 space-y-1.5">
              {epSummary ? (
                <div className="flex justify-between gap-3 text-[var(--muted-foreground)]">
                  <span>
                    Ejecutado en EPs ({Math.round(epSummary.progressPct)}%)
                  </span>
                  <span className="tabular-nums text-[var(--foreground)]">
                    {formatMoney(epSummary.totalExecuted)}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between gap-3">
                <span>Recibido</span>
                <span className="tabular-nums">
                  {formatMoney(fin.paidByClient)}
                </span>
              </div>
              {epSummary ? (
                <>
                  <div className="flex justify-between gap-3 font-medium">
                    <span>Por cobrar de EPs</span>
                    <span
                      className="tabular-nums"
                      style={
                        executedPendingToCollect > 0
                          ? { color: "var(--warning)" }
                          : { color: "var(--success)" }
                      }
                    >
                      {executedPendingToCollect > 0
                        ? formatMoney(executedPendingToCollect)
                        : "Al día"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3 text-xs text-[var(--muted-foreground)] pt-1 border-t border-[var(--border)]">
                    <span>Por ejecutar del contrato</span>
                    <span className="tabular-nums">
                      {formatMoney(epSummary.totalRemaining)}
                    </span>
                  </div>
                </>
              ) : (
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
              )}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-2 space-y-4 min-w-0">
          {isDirectQuote ? (
            <>
              <Panel className="overflow-hidden">
                <PanelHeader
                  title="Servicios"
                  right={
                    <div className="flex items-center gap-2">
                      {fin.pendingServicesCount > 0 ? (
                        <span className="text-xs text-[var(--muted-foreground)]">
                          {fin.pendingServicesCount} por hacer
                        </span>
                      ) : (
                        <span
                          className="text-xs"
                          style={{ color: "var(--success)" }}
                        >
                          Completo
                        </span>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setAddingServiceInline((prev) => !prev)}
                      >
                        <Plus size={13} />
                        Agregar
                      </Button>
                    </div>
                  }
                />
                {addingServiceInline ? (
                  <InlineServiceAdder
                    catalog={snapshot.catalog}
                    existingSections={existingSections}
                    existingAreas={existingAreas}
                    defaultSection={
                      existingSections[existingSections.length - 1] ??
                      "Instalación"
                    }
                    onCreateCatalogItem={handleQuickCreateCatalogItem}
                    onAdd={handleAddInlineService}
                    onCancel={() => setAddingServiceInline(false)}
                  />
                ) : null}
                <ProjectServicesList
                  services={project.services}
                  catalog={snapshot.catalog}
                  workers={snapshot.workers}
                  mode="detailed"
                  onStatusChange={handleServiceStatusChange}
                  onCreateWorker={handleQuickCreateWorker}
                  onInlineUpdate={handleInlineUpdateService}
                  onDelete={handleDeleteService}
                />
              </Panel>

              <MeasurementsPanel
                groups={project.measurements}
                services={project.services}
                onChangeGroups={async (next) => {
                  await updateProject(project.id, { measurements: next });
                }}
                onApplyToService={handleApplyMeasurement}
                onRequestDeleteGroup={handleDeleteMeasurementGroup}
              />
            </>
          ) : (
            <EpExecutionPanel
              project={project}
              payments={projectPayments}
              workers={snapshot.workers}
              catalog={snapshot.catalog}
              onAddEp={handleAddEp}
              onUpdateEp={handleUpdateEp}
              onDeleteEp={handleDeleteEp}
              onUpdateAllocation={handleUpdateEpAllocation}
              onStatusChange={handleServiceStatusChange}
              onCreateWorker={handleQuickCreateWorker}
              onCreateCatalogItem={handleQuickCreateCatalogItem}
              onAddService={handleAddInlineService}
              onInlineUpdateService={handleInlineUpdateService}
              onDeleteService={handleDeleteService}
              onCollectEp={handleCollectEp}
            />
          )}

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
              onInlineUpdate={handleInlineUpdateExpense}
              onDelete={handleDeleteExpense}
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
              onInlineUpdate={handleInlineUpdatePayment}
              onDelete={handleDeletePayment}
            />
          </Panel>
        </div>
      </div>

      {isDirectQuote ? (
        <QuoteDocumentModal
          open={quoteOpen}
          onClose={() => setQuoteOpen(false)}
          project={project}
          client={client}
          settings={snapshot.settings}
          expenses={snapshot.expenses}
          payments={snapshot.payments}
        />
      ) : (
        <EpDocumentModal
          open={epDocOpen}
          onClose={() => setEpDocOpen(false)}
          project={project}
          client={client}
          settings={snapshot.settings}
        />
      )}

      <CloseProjectModal
        key={`close-${project.id}-${closeModalOpen}`}
        open={closeModalOpen}
        onClose={() => setCloseModalOpen(false)}
        project={project}
        fin={fin}
        epSummary={epSummary}
        onConfirmClose={handleConfirmCloseProject}
      />
    </div>
  );
}
