import { nextSequentialCode } from "@/domain/finance";
import type {
  AppSettings,
  AppSnapshot,
  ArchivedEntityKind,
  Client,
  Expense,
  Payment,
  Project,
  ProjectService,
  ProjectStatus,
  ServiceCatalogItem,
  ServiceStatus,
  Worker,
  WorkOrder,
} from "@/domain/types";
import { createClientId } from "@/lib/utils";
import type {
  ClientInput,
  ExpenseInput,
  PaymentInput,
  ProjectInput,
  ProjectServiceInput,
  WorkOrderInput,
} from "@/lib/validation";
import type { AppRepository } from "./interfaces";
import { createInitialSeed } from "./mock-seed";

const STORAGE_KEY = "luis_carrasco_projects_v4";

function readStore(): AppSnapshot {
  if (typeof window === "undefined") {
    return createInitialSeed();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AppSnapshot>;
    const fallback = createInitialSeed();
    return {
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
      clients: Array.isArray(parsed.clients) ? parsed.clients : fallback.clients,
      catalog: Array.isArray(parsed.catalog) ? parsed.catalog : fallback.catalog,
      workers: Array.isArray(parsed.workers) ? parsed.workers : fallback.workers,
      projects: Array.isArray(parsed.projects)
        ? parsed.projects.map((p) => ({
            ...p,
            projectType: p.projectType ?? "directo",
            includeIva: Boolean(p.includeIva),
            ivaPct: p.ivaPct ?? fallback.settings.defaultIvaPct,
            quoteConditions: Array.isArray(p.quoteConditions)
              ? p.quoteConditions
              : [],
            measurements: Array.isArray(p.measurements) ? p.measurements : [],
            eps: Array.isArray(p.eps) ? p.eps : [],
          }))
        : fallback.projects,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : fallback.expenses,
      payments: Array.isArray(parsed.payments) ? parsed.payments : fallback.payments,
      workOrders: Array.isArray(parsed.workOrders) ? parsed.workOrders : [],
    };
  } catch {
    return createInitialSeed();
  }
}

function writeStore(snapshot: AppSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors in private mode
  }
}

export class MockRepository implements AppRepository {
  readonly mode = "mock" as const;

  async loadSnapshot(): Promise<AppSnapshot> {
    return readStore();
  }

  async createClient(input: ClientInput): Promise<Client> {
    const db = readStore();
    const client: Client = {
      id: createClientId("cli"),
      code: nextSequentialCode(
        "CLI",
        db.clients.map((c) => c.code),
        1
      ),
      kind: input.kind,
      fullName: input.fullName.trim(),
      rut: input.rut.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      commune: input.commune.trim(),
      notes: input.notes.trim(),
      createdAt: new Date().toISOString(),
      deletedAt: null,
    };
    db.clients = [client, ...db.clients];
    writeStore(db);
    return client;
  }

  async updateClient(id: string, patch: Partial<ClientInput>): Promise<Client> {
    const db = readStore();
    const idx = db.clients.findIndex((c) => c.id === id);
    if (idx < 0) throw new Error("Cliente no encontrado");
    const updated: Client = {
      ...db.clients[idx],
      ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
      ...(patch.fullName !== undefined ? { fullName: patch.fullName.trim() } : {}),
      ...(patch.rut !== undefined ? { rut: patch.rut.trim() } : {}),
      ...(patch.phone !== undefined ? { phone: patch.phone.trim() } : {}),
      ...(patch.email !== undefined ? { email: patch.email.trim() } : {}),
      ...(patch.address !== undefined ? { address: patch.address.trim() } : {}),
      ...(patch.commune !== undefined ? { commune: patch.commune.trim() } : {}),
      ...(patch.notes !== undefined ? { notes: patch.notes.trim() } : {}),
    };
    db.clients[idx] = updated;
    writeStore(db);
    return updated;
  }

  async deleteClient(id: string): Promise<string> {
    const db = readStore();
    const deletedAt = new Date().toISOString();
    db.clients = db.clients.map((c) => (c.id === id ? { ...c, deletedAt } : c));
    writeStore(db);
    return deletedAt;
  }

  async createCatalogItem(input: {
    name: string;
    defaultSection?: string;
    unit: string;
    referencePrice?: number;
    referenceWorkerCost?: number;
  }): Promise<ServiceCatalogItem> {
    const db = readStore();
    const item: ServiceCatalogItem = {
      id: createClientId("cat"),
      name: input.name.trim(),
      defaultSection: (input.defaultSection ?? "Instalación").trim() || "Instalación",
      unit: input.unit.trim() || "unid",
      referencePrice: Math.max(0, Math.round(input.referencePrice ?? 0)),
      referenceWorkerCost: Math.max(0, Math.round(input.referenceWorkerCost ?? 0)),
      active: true,
      deletedAt: null,
    };
    db.catalog = [...db.catalog, item];
    writeStore(db);
    return item;
  }

  async updateCatalogItem(
    id: string,
    patch: Partial<
      Pick<
        ServiceCatalogItem,
        | "name"
        | "defaultSection"
        | "unit"
        | "referencePrice"
        | "referenceWorkerCost"
        | "active"
      >
    >
  ): Promise<ServiceCatalogItem> {
    const db = readStore();
    const idx = db.catalog.findIndex((c) => c.id === id);
    if (idx < 0) throw new Error("Servicio no encontrado en catálogo");
    const updated: ServiceCatalogItem = {
      ...db.catalog[idx],
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.defaultSection !== undefined
        ? { defaultSection: patch.defaultSection.trim() || "Instalación" }
        : {}),
      ...(patch.unit !== undefined ? { unit: patch.unit.trim() } : {}),
      ...(patch.referencePrice !== undefined
        ? { referencePrice: Math.max(0, Math.round(patch.referencePrice)) }
        : {}),
      ...(patch.referenceWorkerCost !== undefined
        ? { referenceWorkerCost: Math.max(0, Math.round(patch.referenceWorkerCost)) }
        : {}),
      ...(patch.active !== undefined ? { active: patch.active } : {}),
    };
    db.catalog[idx] = updated;
    writeStore(db);
    return updated;
  }

  async deleteCatalogItem(id: string): Promise<string> {
    const db = readStore();
    const deletedAt = new Date().toISOString();
    db.catalog = db.catalog.map((c) =>
      c.id === id ? { ...c, active: false, deletedAt } : c
    );
    writeStore(db);
    return deletedAt;
  }

  async createWorker(input: {
    fullName: string;
    phone?: string;
    specialty?: string;
    dailyRate?: number;
  }): Promise<Worker> {
    const db = readStore();
    const worker: Worker = {
      id: createClientId("wrk"),
      fullName: input.fullName.trim(),
      phone: (input.phone ?? "").trim(),
      specialty: (input.specialty ?? "Instalador").trim(),
      dailyRate: Math.max(0, Math.round(input.dailyRate ?? 100000)),
      active: true,
      deletedAt: null,
    };
    db.workers = [...db.workers, worker];
    writeStore(db);
    return worker;
  }

  async updateWorker(
    id: string,
    patch: Partial<
      Pick<Worker, "fullName" | "phone" | "specialty" | "dailyRate" | "active">
    >
  ): Promise<Worker> {
    const db = readStore();
    const idx = db.workers.findIndex((w) => w.id === id);
    if (idx < 0) throw new Error("Maestro no encontrado");
    const updated: Worker = {
      ...db.workers[idx],
      ...(patch.fullName !== undefined ? { fullName: patch.fullName.trim() } : {}),
      ...(patch.phone !== undefined ? { phone: patch.phone.trim() } : {}),
      ...(patch.specialty !== undefined ? { specialty: patch.specialty.trim() } : {}),
      ...(patch.dailyRate !== undefined
        ? { dailyRate: Math.max(0, Math.round(patch.dailyRate)) }
        : {}),
      ...(patch.active !== undefined ? { active: patch.active } : {}),
    };
    db.workers[idx] = updated;
    writeStore(db);
    return updated;
  }

  async deleteWorker(id: string): Promise<string> {
    const db = readStore();
    const deletedAt = new Date().toISOString();
    db.workers = db.workers.map((w) =>
      w.id === id ? { ...w, active: false, deletedAt } : w
    );
    writeStore(db);
    return deletedAt;
  }

  async createProject(
    input: ProjectInput
  ): Promise<{ project: Project; initialPayment?: Payment }> {
    const db = readStore();
    const client = db.clients.find((c) => c.id === input.clientId);
    const projectId = createClientId("prj");
    const code = nextSequentialCode(
      "PRY",
      db.projects.map((p) => p.code),
      101
    );

    const project: Project = {
      id: projectId,
      code,
      clientId: input.clientId,
      projectType: input.projectType,
      title: input.title.trim(),
      quoteTitle: input.quoteTitle.trim() || db.settings.defaultQuoteTitle,
      address: input.address.trim() || client?.address || "",
      commune: input.commune.trim() || client?.commune || "",
      status: input.projectType === "directo" ? "cotizado" : "en_curso",
      startDate: input.startDate,
      estimatedEndDate: input.estimatedEndDate,
      workedDays: 0,
      reservePct: input.reservePct,
      includeIva: input.includeIva,
      ivaPct: input.ivaPct,
      quoteConditions:
        input.quoteConditions.length > 0
          ? input.quoteConditions
          : input.projectType === "directo"
            ? [...db.settings.defaultQuoteConditions]
            : [],
      measurements: input.measurements ?? [],
      eps: input.eps ?? [],
      defaultWorkerId: db.workers.find((w) => !w.deletedAt)?.id ?? null,
      notes: input.notes.trim(),
      createdAt: new Date().toISOString(),
      deletedAt: null,
      services: input.services.map((srv) => ({
        id: createClientId("srv"),
        catalogId: srv.catalogId ?? null,
        itemCode: srv.itemCode.trim(),
        area: srv.area.trim(),
        section: srv.section.trim() || "Instalación",
        name: srv.name.trim(),
        qty: srv.unit === "global" ? 1 : srv.qty,
        unit: srv.unit,
        unitPrice: srv.unitPrice,
        workerUnitCost: srv.workerUnitCost ?? 0,
        status: "pendiente",
        assignedWorkerId: srv.assignedWorkerId ?? null,
        note: srv.note.trim(),
        epAllocations: srv.epAllocations ?? {},
        deletedAt: null,
      })),
    };

    db.projects = [project, ...db.projects];

    let initialPayment: Payment | undefined;
    if (input.advancePayment > 0) {
      initialPayment = {
        id: createClientId("pay"),
        projectId,
        amount: input.advancePayment,
        date: input.startDate,
        method: "transferencia",
        note: "Abono inicial",
        deletedAt: null,
      };
      db.payments = [initialPayment, ...db.payments];
    }

    writeStore(db);
    return { project, initialPayment };
  }

  async updateProject(
    id: string,
    patch: Partial<
      Pick<
        Project,
        | "clientId"
        | "projectType"
        | "title"
        | "quoteTitle"
        | "address"
        | "commune"
        | "status"
        | "startDate"
        | "estimatedEndDate"
        | "actualEndDate"
        | "workedDays"
        | "reservePct"
        | "includeIva"
        | "ivaPct"
        | "quoteConditions"
        | "measurements"
        | "eps"
        | "defaultWorkerId"
        | "notes"
      >
    >
  ): Promise<Project> {
    const db = readStore();
    const idx = db.projects.findIndex((p) => p.id === id);
    if (idx < 0) throw new Error("Proyecto no encontrado");
    const updated: Project = {
      ...db.projects[idx],
      ...patch,
      ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
      ...(patch.quoteTitle !== undefined
        ? { quoteTitle: patch.quoteTitle.trim() }
        : {}),
      ...(patch.address !== undefined ? { address: patch.address.trim() } : {}),
      ...(patch.commune !== undefined ? { commune: patch.commune.trim() } : {}),
      ...(patch.notes !== undefined ? { notes: patch.notes.trim() } : {}),
    };
    db.projects[idx] = updated;
    writeStore(db);
    return updated;
  }

  async updateProjectStatus(id: string, status: ProjectStatus): Promise<Project> {
    return this.updateProject(id, { status });
  }

  async deleteProject(id: string): Promise<string> {
    const db = readStore();
    const deletedAt = new Date().toISOString();
    db.projects = db.projects.map((p) => (p.id === id ? { ...p, deletedAt } : p));
    writeStore(db);
    return deletedAt;
  }

  async addProjectService(
    projectId: string,
    input: ProjectServiceInput
  ): Promise<ProjectService> {
    const db = readStore();
    const idx = db.projects.findIndex((p) => p.id === projectId);
    if (idx < 0) throw new Error("Proyecto no encontrado");
    const srv: ProjectService = {
      id: createClientId("srv"),
      catalogId: input.catalogId ?? null,
      itemCode: input.itemCode.trim(),
      area: input.area.trim(),
      section: input.section.trim() || "Instalación",
      name: input.name.trim(),
      qty: input.unit === "global" ? 1 : input.qty,
      unit: input.unit,
      unitPrice: input.unitPrice,
      workerUnitCost: input.workerUnitCost ?? 0,
      status: "pendiente",
      assignedWorkerId: input.assignedWorkerId ?? null,
      note: input.note.trim(),
      epAllocations: input.epAllocations ?? {},
      deletedAt: null,
    };
    db.projects[idx] = {
      ...db.projects[idx],
      services: [...db.projects[idx].services, srv],
    };
    writeStore(db);
    return srv;
  }

  async updateProjectService(
    projectId: string,
    serviceId: string,
    patch: Partial<ProjectServiceInput>
  ): Promise<ProjectService> {
    const db = readStore();
    const pIdx = db.projects.findIndex((p) => p.id === projectId);
    if (pIdx < 0) throw new Error("Proyecto no encontrado");
    const project = db.projects[pIdx];
    const sIdx = project.services.findIndex((s) => s.id === serviceId);
    if (sIdx < 0) throw new Error("Servicio no encontrado");
    const prev = project.services[sIdx];
    const nextUnit = patch.unit ?? prev.unit;
    const updatedSrv: ProjectService = {
      ...prev,
      ...(patch.catalogId !== undefined ? { catalogId: patch.catalogId } : {}),
      ...(patch.itemCode !== undefined ? { itemCode: patch.itemCode.trim() } : {}),
      ...(patch.area !== undefined ? { area: patch.area.trim() } : {}),
      ...(patch.section !== undefined
        ? { section: patch.section.trim() || "Instalación" }
        : {}),
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.qty !== undefined
        ? { qty: nextUnit === "global" ? 1 : patch.qty }
        : nextUnit === "global"
          ? { qty: 1 }
          : {}),
      ...(patch.unit !== undefined ? { unit: patch.unit } : {}),
      ...(patch.unitPrice !== undefined ? { unitPrice: patch.unitPrice } : {}),
      ...(patch.workerUnitCost !== undefined
        ? { workerUnitCost: patch.workerUnitCost }
        : {}),
      ...(patch.assignedWorkerId !== undefined
        ? { assignedWorkerId: patch.assignedWorkerId }
        : {}),
      ...(patch.note !== undefined ? { note: patch.note.trim() } : {}),
      ...(patch.epAllocations !== undefined
        ? { epAllocations: patch.epAllocations }
        : {}),
    };
    const nextServices = [...project.services];
    nextServices[sIdx] = updatedSrv;
    db.projects[pIdx] = { ...project, services: nextServices };
    writeStore(db);
    return updatedSrv;
  }

  async updateProjectServiceStatus(
    projectId: string,
    serviceId: string,
    status: ServiceStatus,
    assignedWorkerId?: string | null
  ): Promise<ProjectService> {
    const db = readStore();
    const pIdx = db.projects.findIndex((p) => p.id === projectId);
    if (pIdx < 0) throw new Error("Proyecto no encontrado");
    const project = db.projects[pIdx];
    const sIdx = project.services.findIndex((s) => s.id === serviceId);
    if (sIdx < 0) throw new Error("Servicio no encontrado");
    const updatedSrv: ProjectService = {
      ...project.services[sIdx],
      status,
      ...(assignedWorkerId !== undefined ? { assignedWorkerId } : {}),
    };
    const nextServices = [...project.services];
    nextServices[sIdx] = updatedSrv;
    db.projects[pIdx] = { ...project, services: nextServices };
    writeStore(db);
    return updatedSrv;
  }

  async deleteProjectService(projectId: string, serviceId: string): Promise<string> {
    const db = readStore();
    const deletedAt = new Date().toISOString();
    const pIdx = db.projects.findIndex((p) => p.id === projectId);
    if (pIdx < 0) throw new Error("Proyecto no encontrado");
    const project = db.projects[pIdx];
    db.projects[pIdx] = {
      ...project,
      services: project.services.map((s) =>
        s.id === serviceId ? { ...s, deletedAt } : s
      ),
    };
    writeStore(db);
    return deletedAt;
  }

  async createExpense(input: ExpenseInput): Promise<Expense> {
    const db = readStore();
    const expense: Expense = {
      id: createClientId("exp"),
      projectId: input.projectId,
      workerId: input.workerId ?? null,
      category: input.category,
      detail: input.detail.trim(),
      vendor: input.vendor.trim(),
      amount: input.amount,
      date: input.date,
      deletedAt: null,
    };
    db.expenses = [expense, ...db.expenses];
    writeStore(db);
    return expense;
  }

  async updateExpense(id: string, input: ExpenseInput): Promise<Expense> {
    const db = readStore();
    const idx = db.expenses.findIndex((e) => e.id === id);
    if (idx < 0) throw new Error("Gasto no encontrado");
    const updated: Expense = {
      ...db.expenses[idx],
      projectId: input.projectId,
      workerId: input.workerId ?? db.expenses[idx].workerId ?? null,
      category: input.category,
      detail: input.detail.trim(),
      vendor: input.vendor.trim(),
      amount: input.amount,
      date: input.date,
    };
    db.expenses[idx] = updated;
    writeStore(db);
    return updated;
  }

  async deleteExpense(id: string): Promise<string> {
    const db = readStore();
    const deletedAt = new Date().toISOString();
    db.expenses = db.expenses.map((e) =>
      e.id === id ? { ...e, deletedAt } : e
    );
    writeStore(db);
    return deletedAt;
  }

  async createPayment(input: PaymentInput): Promise<Payment> {
    const db = readStore();
    const payment: Payment = {
      id: createClientId("pay"),
      projectId: input.projectId,
      amount: input.amount,
      date: input.date,
      method: input.method,
      note: input.note.trim(),
      deletedAt: null,
    };
    db.payments = [payment, ...db.payments];
    writeStore(db);
    return payment;
  }

  async updatePayment(id: string, input: PaymentInput): Promise<Payment> {
    const db = readStore();
    const idx = db.payments.findIndex((p) => p.id === id);
    if (idx < 0) throw new Error("Cobro no encontrado");
    const updated: Payment = {
      ...db.payments[idx],
      projectId: input.projectId,
      amount: input.amount,
      date: input.date,
      method: input.method,
      note: input.note.trim(),
    };
    db.payments[idx] = updated;
    writeStore(db);
    return updated;
  }

  async deletePayment(id: string): Promise<string> {
    const db = readStore();
    const deletedAt = new Date().toISOString();
    db.payments = db.payments.map((p) =>
      p.id === id ? { ...p, deletedAt } : p
    );
    writeStore(db);
    return deletedAt;
  }

  async createWorkOrder(input: WorkOrderInput): Promise<{
    workOrder: WorkOrder;
    createdExpense?: Expense;
    updatedProject: Project;
  }> {
    const db = readStore();
    const pIdx = db.projects.findIndex((p) => p.id === input.projectId);
    if (pIdx < 0) throw new Error("Proyecto no encontrado");
    const worker = db.workers.find((w) => w.id === input.workerId);
    const project = db.projects[pIdx];

    const selectedSet = new Set(input.serviceIds);
    const nextServices = project.services.map((s) =>
      selectedSet.has(s.id)
        ? {
            ...s,
            status: s.status === "pendiente" ? ("asignado" as const) : s.status,
            assignedWorkerId: input.workerId,
          }
        : s
    );

    const updatedProject: Project = {
      ...project,
      defaultWorkerId: input.workerId,
      workedDays: input.addWorkedDay ? project.workedDays + 1 : project.workedDays,
      services: nextServices,
    };
    db.projects[pIdx] = updatedProject;

    const workOrder: WorkOrder = {
      id: createClientId("wo"),
      projectId: input.projectId,
      workerId: input.workerId,
      scheduledDate: input.scheduledDate,
      agreedLaborCost: input.agreedLaborCost,
      status: "programada",
      serviceIds: input.serviceIds,
      instructions: input.instructions.trim(),
      createdAt: new Date().toISOString(),
      deletedAt: null,
    };
    db.workOrders = [workOrder, ...db.workOrders];

    let createdExpense: Expense | undefined;
    if (input.registerLaborExpense && input.agreedLaborCost > 0) {
      const count = input.serviceIds.length;
      createdExpense = {
        id: createClientId("exp"),
        projectId: input.projectId,
        workerId: input.workerId,
        category: "mano_obra",
        detail: `Visita: ${count} ${count === 1 ? "servicio" : "servicios"}`,
        vendor: worker?.fullName ?? "",
        amount: input.agreedLaborCost,
        date: input.scheduledDate,
        deletedAt: null,
      };
      db.expenses = [createdExpense, ...db.expenses];
    }

    writeStore(db);
    return { workOrder, createdExpense, updatedProject };
  }

  async updateWorkOrder(
    id: string,
    patch: Partial<
      Pick<
        WorkOrder,
        "workerId" | "scheduledDate" | "agreedLaborCost" | "status" | "instructions"
      >
    >
  ): Promise<WorkOrder> {
    const db = readStore();
    const idx = db.workOrders.findIndex((wo) => wo.id === id);
    if (idx < 0) throw new Error("Visita no encontrada");
    const updated: WorkOrder = {
      ...db.workOrders[idx],
      ...patch,
      ...(patch.instructions !== undefined
        ? { instructions: patch.instructions.trim() }
        : {}),
    };
    db.workOrders[idx] = updated;
    writeStore(db);
    return updated;
  }

  async deleteWorkOrder(id: string): Promise<string> {
    const db = readStore();
    const deletedAt = new Date().toISOString();
    db.workOrders = db.workOrders.map((wo) =>
      wo.id === id ? { ...wo, deletedAt } : wo
    );
    writeStore(db);
    return deletedAt;
  }

  async restoreEntity(
    kind: ArchivedEntityKind,
    id: string,
    parentProjectId?: string
  ): Promise<void> {
    const db = readStore();
    if (kind === "client") {
      db.clients = db.clients.map((c) => (c.id === id ? { ...c, deletedAt: null } : c));
    } else if (kind === "project") {
      db.projects = db.projects.map((p) => (p.id === id ? { ...p, deletedAt: null } : p));
    } else if (kind === "service") {
      db.projects = db.projects.map((p) => {
        if (parentProjectId && p.id !== parentProjectId) return p;
        return {
          ...p,
          services: p.services.map((s) => (s.id === id ? { ...s, deletedAt: null } : s)),
        };
      });
    } else if (kind === "expense") {
      db.expenses = db.expenses.map((e) => (e.id === id ? { ...e, deletedAt: null } : e));
    } else if (kind === "payment") {
      db.payments = db.payments.map((p) => (p.id === id ? { ...p, deletedAt: null } : p));
    } else if (kind === "catalog") {
      db.catalog = db.catalog.map((c) =>
        c.id === id ? { ...c, active: true, deletedAt: null } : c
      );
    } else if (kind === "worker") {
      db.workers = db.workers.map((w) =>
        w.id === id ? { ...w, active: true, deletedAt: null } : w
      );
    } else if (kind === "workOrder") {
      db.workOrders = db.workOrders.map((wo) =>
        wo.id === id ? { ...wo, deletedAt: null } : wo
      );
    }
    writeStore(db);
  }

  async updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    const db = readStore();
    db.settings = { ...db.settings, ...patch };
    writeStore(db);
    return db.settings;
  }

  async resetDemoData(): Promise<AppSnapshot> {
    const seed = createInitialSeed();
    writeStore(seed);
    return seed;
  }
}
