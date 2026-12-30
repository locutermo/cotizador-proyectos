import { nextSequentialCode } from "@/domain/finance";
import type {
  AppSettings,
  AppSnapshot,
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

const STORAGE_KEY = "luis_carrasco_projects_v1";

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
      settings: parsed.settings ?? fallback.settings,
      clients: Array.isArray(parsed.clients) ? parsed.clients : fallback.clients,
      catalog: Array.isArray(parsed.catalog) ? parsed.catalog : fallback.catalog,
      workers: Array.isArray(parsed.workers) ? parsed.workers : fallback.workers,
      projects: Array.isArray(parsed.projects) ? parsed.projects : fallback.projects,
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
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      commune: input.commune.trim(),
      notes: input.notes.trim(),
      createdAt: new Date().toISOString(),
    };
    db.clients = [client, ...db.clients];
    writeStore(db);
    return client;
  }

  async updateClient(id: string, patch: Partial<ClientInput>): Promise<Client> {
    const db = readStore();
    const idx = db.clients.findIndex((c) => c.id === id);
    if (idx < 0) throw new Error("Cliente no encontrado");
    const updated: Client = { ...db.clients[idx], ...patch };
    db.clients[idx] = updated;
    writeStore(db);
    return updated;
  }

  async createCatalogItem(input: {
    name: string;
    unit: string;
    referencePrice?: number;
    referenceWorkerCost?: number;
  }): Promise<ServiceCatalogItem> {
    const db = readStore();
    const item: ServiceCatalogItem = {
      id: createClientId("cat"),
      name: input.name.trim(),
      unit: input.unit.trim() || "unid",
      referencePrice: Math.max(0, Math.round(input.referencePrice ?? 0)),
      referenceWorkerCost: Math.max(0, Math.round(input.referenceWorkerCost ?? 0)),
      active: true,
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
        "name" | "unit" | "referencePrice" | "referenceWorkerCost" | "active"
      >
    >
  ): Promise<ServiceCatalogItem> {
    const db = readStore();
    const idx = db.catalog.findIndex((c) => c.id === id);
    if (idx < 0) throw new Error("Servicio no encontrado en catálogo");
    const updated = { ...db.catalog[idx], ...patch };
    db.catalog[idx] = updated;
    writeStore(db);
    return updated;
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
    };
    db.workers = [...db.workers, worker];
    writeStore(db);
    return worker;
  }

  async updateWorker(
    id: string,
    patch: Partial<Pick<Worker, "fullName" | "phone" | "specialty" | "dailyRate" | "active">>
  ): Promise<Worker> {
    const db = readStore();
    const idx = db.workers.findIndex((w) => w.id === id);
    if (idx < 0) throw new Error("Maestro no encontrado");
    const updated = { ...db.workers[idx], ...patch };
    db.workers[idx] = updated;
    writeStore(db);
    return updated;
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
      title: input.title.trim(),
      address: input.address.trim() || client?.address || "",
      commune: input.commune.trim() || client?.commune || "",
      status: "en_curso",
      startDate: input.startDate,
      estimatedEndDate: input.estimatedEndDate,
      workedDays: 0,
      reservePct: input.reservePct,
      defaultWorkerId: db.workers[0]?.id ?? null,
      notes: input.notes.trim(),
      createdAt: new Date().toISOString(),
      services: input.services.map((srv) => ({
        id: createClientId("srv"),
        catalogId: srv.catalogId ?? null,
        name: srv.name.trim(),
        qty: srv.qty,
        unit: srv.unit,
        unitPrice: srv.unitPrice,
        workerUnitCost: srv.workerUnitCost ?? 0,
        status: "pendiente",
        note: srv.note.trim(),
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
        | "title"
        | "address"
        | "commune"
        | "status"
        | "startDate"
        | "estimatedEndDate"
        | "actualEndDate"
        | "workedDays"
        | "reservePct"
        | "defaultWorkerId"
        | "notes"
      >
    >
  ): Promise<Project> {
    const db = readStore();
    const idx = db.projects.findIndex((p) => p.id === id);
    if (idx < 0) throw new Error("Proyecto no encontrado");
    const updated = { ...db.projects[idx], ...patch };
    db.projects[idx] = updated;
    writeStore(db);
    return updated;
  }

  async updateProjectStatus(id: string, status: ProjectStatus): Promise<Project> {
    return this.updateProject(id, { status });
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
      name: input.name.trim(),
      qty: input.qty,
      unit: input.unit,
      unitPrice: input.unitPrice,
      workerUnitCost: input.workerUnitCost ?? 0,
      status: "pendiente",
      note: input.note.trim(),
    };
    db.projects[idx] = {
      ...db.projects[idx],
      services: [...db.projects[idx].services, srv],
    };
    writeStore(db);
    return srv;
  }

  async updateProjectServiceStatus(
    projectId: string,
    serviceId: string,
    status: ServiceStatus
  ): Promise<ProjectService> {
    const db = readStore();
    const pIdx = db.projects.findIndex((p) => p.id === projectId);
    if (pIdx < 0) throw new Error("Proyecto no encontrado");
    const project = db.projects[pIdx];
    const sIdx = project.services.findIndex((s) => s.id === serviceId);
    if (sIdx < 0) throw new Error("Servicio no encontrado");
    const updatedSrv: ProjectService = { ...project.services[sIdx], status };
    const nextServices = [...project.services];
    nextServices[sIdx] = updatedSrv;
    db.projects[pIdx] = { ...project, services: nextServices };
    writeStore(db);
    return updatedSrv;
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
    };
    db.expenses = [expense, ...db.expenses];
    writeStore(db);
    return expense;
  }

  async deleteExpense(id: string): Promise<void> {
    const db = readStore();
    db.expenses = db.expenses.filter((e) => e.id !== id);
    writeStore(db);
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
    };
    db.payments = [payment, ...db.payments];
    writeStore(db);
    return payment;
  }

  async deletePayment(id: string): Promise<void> {
    const db = readStore();
    db.payments = db.payments.filter((p) => p.id !== id);
    writeStore(db);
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
      selectedSet.has(s.id) && s.status === "pendiente"
        ? { ...s, status: "asignado" as const }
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
      };
      db.expenses = [createdExpense, ...db.expenses];
    }

    writeStore(db);
    return { workOrder, createdExpense, updatedProject };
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
