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
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  DbAppSettingsRow,
  DbClientRow,
  DbExpenseRow,
  DbPaymentRow,
  DbProjectRow,
  DbProjectServiceRow,
  DbServiceCatalogRow,
  DbWorkerRow,
  DbWorkOrderRow,
} from "@/lib/supabase/types";
import type {
  ClientInput,
  ExpenseInput,
  PaymentInput,
  ProjectInput,
  ProjectServiceInput,
  WorkOrderInput,
} from "@/lib/validation";
import type { AppRepository } from "./interfaces";
import {
  DEFAULT_QUOTE_CONDITIONS,
  DEFAULT_QUOTE_TITLE,
} from "./mock-seed";

function mapClient(row: DbClientRow): Client {
  return {
    id: row.id,
    code: row.code,
    kind: row.client_type,
    fullName: row.full_name,
    rut: row.rut ?? "",
    phone: row.phone,
    email: row.email,
    address: row.default_address,
    commune: row.default_commune,
    notes: row.notes,
    createdAt: row.created_at,
    deletedAt: row.deleted_at ?? null,
  };
}

function mapCatalog(row: DbServiceCatalogRow): ServiceCatalogItem {
  return {
    id: row.id,
    name: row.name,
    defaultSection: row.default_section ?? "Instalación",
    unit: row.default_unit,
    referencePrice: Number(row.reference_unit_price_clp) || 0,
    referenceWorkerCost: Number(row.reference_worker_cost_clp) || 0,
    active: row.active,
    deletedAt: row.deleted_at ?? null,
  };
}

function mapWorker(row: DbWorkerRow): Worker {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone_whatsapp,
    specialty: row.specialty,
    dailyRate: Number(row.daily_rate_clp) || 0,
    active: row.active,
    deletedAt: row.deleted_at ?? null,
  };
}

function mapProjectService(row: DbProjectServiceRow): ProjectService {
  return {
    id: row.id,
    catalogId: row.catalog_id,
    itemCode: row.item_code ?? "",
    area: row.area_name ?? "",
    section: row.section_name ?? "Instalación",
    name: row.name,
    qty: Number(row.quantity) || 0,
    unit: row.unit,
    unitPrice: Number(row.unit_price_clp) || 0,
    workerUnitCost: Number(row.worker_unit_cost_clp) || 0,
    status: row.status,
    assignedWorkerId: row.assigned_worker_id ?? null,
    note: row.description_for_worker,
    epAllocations: row.ep_allocations ?? {},
    deletedAt: row.deleted_at ?? null,
  };
}

function mapProject(
  row: DbProjectRow,
  services: ProjectService[]
): Project {
  return {
    id: row.id,
    code: row.code,
    clientId: row.client_id,
    projectType: row.project_type ?? "directo",
    title: row.title,
    quoteTitle: row.quote_title ?? "",
    address: row.address,
    commune: row.commune,
    status: row.status,
    startDate: row.start_date,
    estimatedEndDate: row.estimated_end_date,
    actualEndDate: row.actual_end_date,
    workedDays: Number(row.worked_days) || 0,
    reservePct: Number(row.repair_reserve_pct) || 0,
    includeIva: Boolean(row.include_iva),
    ivaPct: Number(row.iva_pct ?? 19),
    quoteConditions: Array.isArray(row.quote_conditions)
      ? row.quote_conditions
      : [],
    measurements: Array.isArray(row.measurements) ? row.measurements : [],
    eps: Array.isArray(row.execution_eps) ? row.execution_eps : [],
    defaultWorkerId: row.default_worker_id,
    notes: row.notes,
    services,
    createdAt: row.created_at,
    deletedAt: row.deleted_at ?? null,
  };
}

function mapExpense(row: DbExpenseRow): Expense {
  return {
    id: row.id,
    projectId: row.project_id,
    workerId: row.worker_id,
    category: row.category,
    detail: row.description,
    vendor: row.vendor_name,
    amount: Number(row.amount_clp) || 0,
    date: row.expense_date,
    receiptUrl: row.receipt_url,
    deletedAt: row.deleted_at ?? null,
  };
}

function mapPayment(row: DbPaymentRow): Payment {
  return {
    id: row.id,
    projectId: row.project_id,
    amount: Number(row.amount_clp) || 0,
    date: row.payment_date,
    method: row.method,
    note: row.notes,
    deletedAt: row.deleted_at ?? null,
  };
}

function mapWorkOrder(row: DbWorkOrderRow): WorkOrder {
  return {
    id: row.id,
    projectId: row.project_id,
    workerId: row.worker_id ?? "",
    scheduledDate: row.scheduled_date,
    agreedLaborCost: Number(row.agreed_labor_cost_clp) || 0,
    status: row.status,
    serviceIds: (row.work_order_services ?? []).map((x) => x.project_service_id),
    instructions: row.instructions,
    createdAt: row.created_at,
    deletedAt: row.deleted_at ?? null,
  };
}

export class SupabaseRepository implements AppRepository {
  readonly mode = "supabase" as const;

  private async requireUserId(): Promise<string> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw new Error("Inicia sesión para acceder a tus datos.");
    }
    return data.user.id;
  }

  async loadSnapshot(): Promise<AppSnapshot> {
    const supabase = getSupabaseBrowserClient();

    const [
      settingsRes,
      clientsRes,
      catalogRes,
      workersRes,
      projectsRes,
      servicesRes,
      expensesRes,
      paymentsRes,
      workOrdersRes,
    ] = await Promise.all([
      supabase.from("app_settings").select("*").maybeSingle(),
      supabase.from("clients").select("*").order("created_at", { ascending: false }),
      supabase.from("service_catalog").select("*").order("created_at", { ascending: true }),
      supabase.from("workers").select("*").order("created_at", { ascending: true }),
      supabase.from("projects").select("*").order("start_date", { ascending: false }),
      supabase.from("project_services").select("*").order("sort_order", { ascending: true }),
      supabase.from("expenses").select("*").order("expense_date", { ascending: false }),
      supabase.from("payments").select("*").order("payment_date", { ascending: false }),
      supabase
        .from("work_orders")
        .select("*, work_order_services(project_service_id)")
        .order("scheduled_date", { ascending: false }),
    ]);

    for (const res of [
      clientsRes,
      catalogRes,
      workersRes,
      projectsRes,
      servicesRes,
      expensesRes,
      paymentsRes,
      workOrdersRes,
    ]) {
      if (res.error) throw new Error(res.error.message);
    }

    const servicesByProject = new Map<string, ProjectService[]>();
    for (const row of (servicesRes.data ?? []) as DbProjectServiceRow[]) {
      const list = servicesByProject.get(row.project_id) ?? [];
      list.push(mapProjectService(row));
      servicesByProject.set(row.project_id, list);
    }

    const settingsRow = settingsRes.data as DbAppSettingsRow | null;

    return {
      settings: {
        defaultReservePct: Number(settingsRow?.default_reserve_pct ?? 8),
        currencyLocale: settingsRow?.currency_locale ?? "es-CL",
        contractorName: settingsRow?.contractor_name ?? "Luis Carrasco Fernandez",
        defaultQuoteTitle:
          settingsRow?.default_quote_title ?? DEFAULT_QUOTE_TITLE,
        defaultQuoteConditions: Array.isArray(
          settingsRow?.default_quote_conditions
        )
          ? settingsRow.default_quote_conditions
          : [...DEFAULT_QUOTE_CONDITIONS],
        quoteFooterSlogan:
          settingsRow?.quote_footer_slogan ?? "UN SERVICIO CONFIABLE!",
        defaultIvaPct: Number(settingsRow?.default_iva_pct ?? 19),
      },
      clients: ((clientsRes.data ?? []) as DbClientRow[]).map(mapClient),
      catalog: ((catalogRes.data ?? []) as DbServiceCatalogRow[]).map(mapCatalog),
      workers: ((workersRes.data ?? []) as DbWorkerRow[]).map(mapWorker),
      projects: ((projectsRes.data ?? []) as DbProjectRow[]).map((p) =>
        mapProject(p, servicesByProject.get(p.id) ?? [])
      ),
      expenses: ((expensesRes.data ?? []) as DbExpenseRow[]).map(mapExpense),
      payments: ((paymentsRes.data ?? []) as DbPaymentRow[]).map(mapPayment),
      workOrders: ((workOrdersRes.data ?? []) as DbWorkOrderRow[]).map(mapWorkOrder),
    };
  }

  async createClient(input: ClientInput): Promise<Client> {
    const supabase = getSupabaseBrowserClient();
    const userId = await this.requireUserId();
    const { data: existing } = await supabase.from("clients").select("code");
    const code = nextSequentialCode(
      "CLI",
      (existing ?? []).map((x: { code: string }) => x.code),
      1
    );

    const { data, error } = await supabase
      .from("clients")
      .insert({
        user_id: userId,
        code,
        client_type: input.kind,
        full_name: input.fullName.trim(),
        rut: input.rut.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
        default_address: input.address.trim(),
        default_commune: input.commune.trim(),
        notes: input.notes.trim(),
      })
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al crear cliente");
    return mapClient(data as DbClientRow);
  }

  async updateClient(id: string, patch: Partial<ClientInput>): Promise<Client> {
    const supabase = getSupabaseBrowserClient();
    const payload: Record<string, unknown> = {};
    if (patch.kind !== undefined) payload.client_type = patch.kind;
    if (patch.fullName !== undefined) payload.full_name = patch.fullName.trim();
    if (patch.rut !== undefined) payload.rut = patch.rut.trim();
    if (patch.phone !== undefined) payload.phone = patch.phone.trim();
    if (patch.email !== undefined) payload.email = patch.email.trim();
    if (patch.address !== undefined) payload.default_address = patch.address.trim();
    if (patch.commune !== undefined) payload.default_commune = patch.commune.trim();
    if (patch.notes !== undefined) payload.notes = patch.notes.trim();

    const { data, error } = await supabase
      .from("clients")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al actualizar cliente");
    return mapClient(data as DbClientRow);
  }

  async deleteClient(id: string): Promise<string> {
    const supabase = getSupabaseBrowserClient();
    const deletedAt = new Date().toISOString();
    const { error } = await supabase
      .from("clients")
      .update({ deleted_at: deletedAt })
      .eq("id", id);
    if (error) throw new Error(error.message);
    return deletedAt;
  }

  async createCatalogItem(input: {
    name: string;
    defaultSection?: string;
    unit: string;
    referencePrice?: number;
    referenceWorkerCost?: number;
  }): Promise<ServiceCatalogItem> {
    const supabase = getSupabaseBrowserClient();
    const userId = await this.requireUserId();
    const { data, error } = await supabase
      .from("service_catalog")
      .insert({
        user_id: userId,
        name: input.name.trim(),
        default_section: (input.defaultSection ?? "Instalación").trim() || "Instalación",
        default_unit: input.unit.trim() || "unid",
        reference_unit_price_clp: Math.max(0, Math.round(input.referencePrice ?? 0)),
        reference_worker_cost_clp: Math.max(0, Math.round(input.referenceWorkerCost ?? 0)),
        active: true,
      })
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al crear servicio");
    return mapCatalog(data as DbServiceCatalogRow);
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
    const supabase = getSupabaseBrowserClient();
    const payload: Record<string, unknown> = {};
    if (patch.name !== undefined) payload.name = patch.name.trim();
    if (patch.defaultSection !== undefined)
      payload.default_section = patch.defaultSection.trim() || "Instalación";
    if (patch.unit !== undefined) payload.default_unit = patch.unit.trim();
    if (patch.referencePrice !== undefined)
      payload.reference_unit_price_clp = Math.max(0, Math.round(patch.referencePrice));
    if (patch.referenceWorkerCost !== undefined)
      payload.reference_worker_cost_clp = Math.max(0, Math.round(patch.referenceWorkerCost));
    if (patch.active !== undefined) payload.active = patch.active;

    const { data, error } = await supabase
      .from("service_catalog")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al actualizar catálogo");
    return mapCatalog(data as DbServiceCatalogRow);
  }

  async deleteCatalogItem(id: string): Promise<string> {
    const supabase = getSupabaseBrowserClient();
    const deletedAt = new Date().toISOString();
    const { error } = await supabase
      .from("service_catalog")
      .update({ active: false, deleted_at: deletedAt })
      .eq("id", id);
    if (error) throw new Error(error.message);
    return deletedAt;
  }

  async createWorker(input: {
    fullName: string;
    phone?: string;
    specialty?: string;
    dailyRate?: number;
  }): Promise<Worker> {
    const supabase = getSupabaseBrowserClient();
    const userId = await this.requireUserId();
    const { data, error } = await supabase
      .from("workers")
      .insert({
        user_id: userId,
        full_name: input.fullName.trim(),
        phone_whatsapp: (input.phone ?? "").trim(),
        specialty: (input.specialty ?? "Instalador").trim(),
        daily_rate_clp: Math.max(0, Math.round(input.dailyRate ?? 100000)),
        active: true,
      })
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al crear maestro");
    return mapWorker(data as DbWorkerRow);
  }

  async updateWorker(
    id: string,
    patch: Partial<
      Pick<Worker, "fullName" | "phone" | "specialty" | "dailyRate" | "active">
    >
  ): Promise<Worker> {
    const supabase = getSupabaseBrowserClient();
    const payload: Record<string, unknown> = {};
    if (patch.fullName !== undefined) payload.full_name = patch.fullName.trim();
    if (patch.phone !== undefined) payload.phone_whatsapp = patch.phone.trim();
    if (patch.specialty !== undefined) payload.specialty = patch.specialty.trim();
    if (patch.dailyRate !== undefined)
      payload.daily_rate_clp = Math.max(0, Math.round(patch.dailyRate));
    if (patch.active !== undefined) payload.active = patch.active;

    const { data, error } = await supabase
      .from("workers")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al actualizar maestro");
    return mapWorker(data as DbWorkerRow);
  }

  async deleteWorker(id: string): Promise<string> {
    const supabase = getSupabaseBrowserClient();
    const deletedAt = new Date().toISOString();
    const { error } = await supabase
      .from("workers")
      .update({ active: false, deleted_at: deletedAt })
      .eq("id", id);
    if (error) throw new Error(error.message);
    return deletedAt;
  }

  async createProject(
    input: ProjectInput
  ): Promise<{ project: Project; initialPayment?: Payment }> {
    const supabase = getSupabaseBrowserClient();
    const userId = await this.requireUserId();
    const { data: existing } = await supabase.from("projects").select("code");
    const code = nextSequentialCode(
      "PRY",
      (existing ?? []).map((x: { code: string }) => x.code),
      101
    );

    const { data: projRow, error: projErr } = await supabase
      .from("projects")
      .insert({
        user_id: userId,
        client_id: input.clientId,
        project_type: input.projectType,
        code,
        title: input.title.trim(),
        quote_title: input.quoteTitle.trim() || DEFAULT_QUOTE_TITLE,
        address: input.address.trim(),
        commune: input.commune.trim(),
        status: input.projectType === "directo" ? "cotizado" : "en_curso",
        start_date: input.startDate,
        estimated_end_date: input.estimatedEndDate,
        worked_days: 0,
        repair_reserve_pct: input.reservePct,
        include_iva: input.includeIva,
        iva_pct: input.ivaPct,
        quote_conditions: input.quoteConditions,
        measurements: input.measurements,
        execution_eps: input.eps,
        notes: input.notes.trim(),
      })
      .select()
      .single();

    if (projErr || !projRow) throw new Error(projErr?.message ?? "Error al crear proyecto");

    const { data: srvRows, error: srvErr } = await supabase
      .from("project_services")
      .insert(
        input.services.map((s, idx) => ({
          user_id: userId,
          project_id: projRow.id,
          catalog_id: s.catalogId ?? null,
          item_code: s.itemCode.trim(),
          area_name: s.area.trim(),
          section_name: s.section.trim() || "Instalación",
          name: s.name.trim(),
          quantity: s.unit === "global" ? 1 : s.qty,
          unit: s.unit,
          unit_price_clp: s.unitPrice,
          worker_unit_cost_clp: s.workerUnitCost ?? 0,
          status: "pendiente",
          assigned_worker_id: s.assignedWorkerId ?? null,
          description_for_worker: s.note.trim(),
          ep_allocations: s.epAllocations ?? {},
          sort_order: idx,
        }))
      )
      .select();

    if (srvErr) throw new Error(srvErr.message);

    let initialPayment: Payment | undefined;
    if (input.advancePayment > 0) {
      initialPayment = await this.createPayment({
        projectId: projRow.id,
        amount: input.advancePayment,
        date: input.startDate,
        method: "transferencia",
        note: "Abono inicial",
      });
    }

    const project = mapProject(
      projRow as DbProjectRow,
      ((srvRows ?? []) as DbProjectServiceRow[]).map(mapProjectService)
    );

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
    const supabase = getSupabaseBrowserClient();
    const payload: Record<string, unknown> = {};
    if (patch.clientId !== undefined) payload.client_id = patch.clientId;
    if (patch.projectType !== undefined) payload.project_type = patch.projectType;
    if (patch.title !== undefined) payload.title = patch.title.trim();
    if (patch.quoteTitle !== undefined) payload.quote_title = patch.quoteTitle.trim();
    if (patch.address !== undefined) payload.address = patch.address.trim();
    if (patch.commune !== undefined) payload.commune = patch.commune.trim();
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.startDate !== undefined) payload.start_date = patch.startDate;
    if (patch.estimatedEndDate !== undefined)
      payload.estimated_end_date = patch.estimatedEndDate;
    if (patch.actualEndDate !== undefined) payload.actual_end_date = patch.actualEndDate;
    if (patch.workedDays !== undefined) payload.worked_days = patch.workedDays;
    if (patch.reservePct !== undefined) payload.repair_reserve_pct = patch.reservePct;
    if (patch.includeIva !== undefined) payload.include_iva = patch.includeIva;
    if (patch.ivaPct !== undefined) payload.iva_pct = patch.ivaPct;
    if (patch.quoteConditions !== undefined)
      payload.quote_conditions = patch.quoteConditions;
    if (patch.measurements !== undefined) payload.measurements = patch.measurements;
    if (patch.eps !== undefined) payload.execution_eps = patch.eps;
    if (patch.defaultWorkerId !== undefined)
      payload.default_worker_id = patch.defaultWorkerId;
    if (patch.notes !== undefined) payload.notes = patch.notes;

    const [{ data: projRow, error: projErr }, { data: srvRows, error: srvErr }] =
      await Promise.all([
        supabase.from("projects").update(payload).eq("id", id).select().single(),
        supabase
          .from("project_services")
          .select("*")
          .eq("project_id", id)
          .order("sort_order", { ascending: true }),
      ]);

    if (projErr || !projRow)
      throw new Error(projErr?.message ?? "Error al actualizar proyecto");
    if (srvErr) throw new Error(srvErr.message);

    return mapProject(
      projRow as DbProjectRow,
      ((srvRows ?? []) as DbProjectServiceRow[]).map(mapProjectService)
    );
  }

  async updateProjectStatus(id: string, status: ProjectStatus): Promise<Project> {
    return this.updateProject(id, { status });
  }

  async deleteProject(id: string): Promise<string> {
    const supabase = getSupabaseBrowserClient();
    const deletedAt = new Date().toISOString();
    const { error } = await supabase
      .from("projects")
      .update({ deleted_at: deletedAt })
      .eq("id", id);
    if (error) throw new Error(error.message);
    return deletedAt;
  }

  async addProjectService(
    projectId: string,
    input: ProjectServiceInput
  ): Promise<ProjectService> {
    const supabase = getSupabaseBrowserClient();
    const userId = await this.requireUserId();
    const { data, error } = await supabase
      .from("project_services")
      .insert({
        user_id: userId,
        project_id: projectId,
        catalog_id: input.catalogId ?? null,
        item_code: input.itemCode.trim(),
        area_name: input.area.trim(),
        section_name: input.section.trim() || "Instalación",
        name: input.name.trim(),
        quantity: input.unit === "global" ? 1 : input.qty,
        unit: input.unit,
        unit_price_clp: input.unitPrice,
        worker_unit_cost_clp: input.workerUnitCost ?? 0,
        status: "pendiente",
        assigned_worker_id: input.assignedWorkerId ?? null,
        description_for_worker: input.note.trim(),
        ep_allocations: input.epAllocations ?? {},
      })
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al agregar servicio");
    return mapProjectService(data as DbProjectServiceRow);
  }

  async updateProjectService(
    _projectId: string,
    serviceId: string,
    patch: Partial<ProjectServiceInput>
  ): Promise<ProjectService> {
    const supabase = getSupabaseBrowserClient();
    const payload: Record<string, unknown> = {};
    if (patch.catalogId !== undefined) payload.catalog_id = patch.catalogId;
    if (patch.itemCode !== undefined) payload.item_code = patch.itemCode.trim();
    if (patch.area !== undefined) payload.area_name = patch.area.trim();
    if (patch.section !== undefined)
      payload.section_name = patch.section.trim() || "Instalación";
    if (patch.name !== undefined) payload.name = patch.name.trim();
    if (patch.qty !== undefined) payload.quantity = patch.qty;
    if (patch.unit !== undefined) {
      payload.unit = patch.unit;
      if (patch.unit === "global") payload.quantity = 1;
    }
    if (patch.unitPrice !== undefined) payload.unit_price_clp = patch.unitPrice;
    if (patch.workerUnitCost !== undefined)
      payload.worker_unit_cost_clp = patch.workerUnitCost;
    if (patch.assignedWorkerId !== undefined)
      payload.assigned_worker_id = patch.assignedWorkerId;
    if (patch.note !== undefined) payload.description_for_worker = patch.note.trim();
    if (patch.epAllocations !== undefined)
      payload.ep_allocations = patch.epAllocations;

    const { data, error } = await supabase
      .from("project_services")
      .update(payload)
      .eq("id", serviceId)
      .select()
      .single();

    if (error || !data)
      throw new Error(error?.message ?? "Error al actualizar servicio");
    return mapProjectService(data as DbProjectServiceRow);
  }

  async updateProjectServiceStatus(
    _projectId: string,
    serviceId: string,
    status: ServiceStatus,
    assignedWorkerId?: string | null
  ): Promise<ProjectService> {
    const supabase = getSupabaseBrowserClient();
    const payload: Record<string, unknown> = { status };
    if (assignedWorkerId !== undefined) {
      payload.assigned_worker_id = assignedWorkerId;
    }
    const { data, error } = await supabase
      .from("project_services")
      .update(payload)
      .eq("id", serviceId)
      .select()
      .single();

    if (error || !data)
      throw new Error(error?.message ?? "Error al actualizar estado del servicio");
    return mapProjectService(data as DbProjectServiceRow);
  }

  async deleteProjectService(_projectId: string, serviceId: string): Promise<string> {
    const supabase = getSupabaseBrowserClient();
    const deletedAt = new Date().toISOString();
    const { error } = await supabase
      .from("project_services")
      .update({ deleted_at: deletedAt })
      .eq("id", serviceId);
    if (error) throw new Error(error.message);
    return deletedAt;
  }

  async createExpense(input: ExpenseInput): Promise<Expense> {
    const supabase = getSupabaseBrowserClient();
    const userId = await this.requireUserId();
    const { data, error } = await supabase
      .from("expenses")
      .insert({
        user_id: userId,
        project_id: input.projectId,
        worker_id: input.workerId ?? null,
        category: input.category,
        description: input.detail.trim(),
        vendor_name: input.vendor.trim(),
        amount_clp: input.amount,
        expense_date: input.date,
      })
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al registrar gasto");
    return mapExpense(data as DbExpenseRow);
  }

  async updateExpense(id: string, input: ExpenseInput): Promise<Expense> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("expenses")
      .update({
        project_id: input.projectId,
        worker_id: input.workerId ?? null,
        category: input.category,
        description: input.detail.trim(),
        vendor_name: input.vendor.trim(),
        amount_clp: input.amount,
        expense_date: input.date,
      })
      .eq("id", id)
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al actualizar gasto");
    return mapExpense(data as DbExpenseRow);
  }

  async deleteExpense(id: string): Promise<string> {
    const supabase = getSupabaseBrowserClient();
    const deletedAt = new Date().toISOString();
    const { error } = await supabase
      .from("expenses")
      .update({ deleted_at: deletedAt })
      .eq("id", id);
    if (error) throw new Error(error.message);
    return deletedAt;
  }

  async createPayment(input: PaymentInput): Promise<Payment> {
    const supabase = getSupabaseBrowserClient();
    const userId = await this.requireUserId();
    const { data, error } = await supabase
      .from("payments")
      .insert({
        user_id: userId,
        project_id: input.projectId,
        amount_clp: input.amount,
        payment_date: input.date,
        method: input.method,
        notes: input.note.trim(),
      })
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al registrar cobro");
    return mapPayment(data as DbPaymentRow);
  }

  async updatePayment(id: string, input: PaymentInput): Promise<Payment> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("payments")
      .update({
        project_id: input.projectId,
        amount_clp: input.amount,
        payment_date: input.date,
        method: input.method,
        notes: input.note.trim(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al actualizar cobro");
    return mapPayment(data as DbPaymentRow);
  }

  async deletePayment(id: string): Promise<string> {
    const supabase = getSupabaseBrowserClient();
    const deletedAt = new Date().toISOString();
    const { error } = await supabase
      .from("payments")
      .update({ deleted_at: deletedAt })
      .eq("id", id);
    if (error) throw new Error(error.message);
    return deletedAt;
  }

  async createWorkOrder(input: WorkOrderInput): Promise<{
    workOrder: WorkOrder;
    createdExpense?: Expense;
    updatedProject: Project;
  }> {
    const supabase = getSupabaseBrowserClient();
    const userId = await this.requireUserId();

    const { data: woRow, error: woErr } = await supabase
      .from("work_orders")
      .insert({
        user_id: userId,
        project_id: input.projectId,
        worker_id: input.workerId,
        scheduled_date: input.scheduledDate,
        agreed_labor_cost_clp: input.agreedLaborCost,
        status: "programada",
        instructions: input.instructions.trim(),
      })
      .select()
      .single();

    if (woErr || !woRow)
      throw new Error(woErr?.message ?? "Error al crear orden de trabajo");

    if (input.serviceIds.length > 0) {
      await supabase.from("work_order_services").insert(
        input.serviceIds.map((serviceId) => ({
          work_order_id: woRow.id,
          project_service_id: serviceId,
        }))
      );

      await supabase
        .from("project_services")
        .update({ status: "asignado", assigned_worker_id: input.workerId })
        .in("id", input.serviceIds)
        .eq("status", "pendiente");

      await supabase
        .from("project_services")
        .update({ assigned_worker_id: input.workerId })
        .in("id", input.serviceIds)
        .neq("status", "pendiente");
    }

    const { data: currentProj } = await supabase
      .from("projects")
      .select("worked_days")
      .eq("id", input.projectId)
      .single();

    const nextDays =
      Number((currentProj as { worked_days?: number } | null)?.worked_days ?? 0) +
      (input.addWorkedDay ? 1 : 0);

    const updatedProject = await this.updateProject(input.projectId, {
      defaultWorkerId: input.workerId,
      workedDays: nextDays,
    });

    let createdExpense: Expense | undefined;
    if (input.registerLaborExpense && input.agreedLaborCost > 0) {
      const { data: workerRow } = await supabase
        .from("workers")
        .select("full_name")
        .eq("id", input.workerId)
        .maybeSingle();

      const count = input.serviceIds.length;
      createdExpense = await this.createExpense({
        projectId: input.projectId,
        workerId: input.workerId,
        category: "mano_obra",
        detail: `Visita: ${count} ${count === 1 ? "servicio" : "servicios"}`,
        vendor: (workerRow as { full_name?: string } | null)?.full_name ?? "",
        amount: input.agreedLaborCost,
        date: input.scheduledDate,
      });
    }

    return {
      workOrder: {
        ...mapWorkOrder(woRow as DbWorkOrderRow),
        serviceIds: input.serviceIds,
      },
      createdExpense,
      updatedProject,
    };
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
    const supabase = getSupabaseBrowserClient();
    const payload: Record<string, unknown> = {};
    if (patch.workerId !== undefined) payload.worker_id = patch.workerId;
    if (patch.scheduledDate !== undefined) payload.scheduled_date = patch.scheduledDate;
    if (patch.agreedLaborCost !== undefined)
      payload.agreed_labor_cost_clp = Math.max(0, Math.round(patch.agreedLaborCost));
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.instructions !== undefined)
      payload.instructions = patch.instructions.trim();

    const { data, error } = await supabase
      .from("work_orders")
      .update(payload)
      .eq("id", id)
      .select("*, work_order_services(project_service_id)")
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al actualizar visita");
    return mapWorkOrder(data as DbWorkOrderRow);
  }

  async deleteWorkOrder(id: string): Promise<string> {
    const supabase = getSupabaseBrowserClient();
    const deletedAt = new Date().toISOString();
    const { error } = await supabase
      .from("work_orders")
      .update({ deleted_at: deletedAt })
      .eq("id", id);
    if (error) throw new Error(error.message);
    return deletedAt;
  }

  async restoreEntity(kind: ArchivedEntityKind, id: string): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    const tableMap: Record<ArchivedEntityKind, string> = {
      client: "clients",
      project: "projects",
      service: "project_services",
      expense: "expenses",
      payment: "payments",
      catalog: "service_catalog",
      worker: "workers",
      workOrder: "work_orders",
    };
    const payload =
      kind === "catalog" || kind === "worker"
        ? { deleted_at: null, active: true }
        : { deleted_at: null };
    const { error } = await supabase
      .from(tableMap[kind])
      .update(payload)
      .eq("id", id);
    if (error) throw new Error(error.message);
  }

  async updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    const supabase = getSupabaseBrowserClient();
    const userId = await this.requireUserId();
    const payload: Record<string, unknown> = { user_id: userId };
    if (patch.defaultReservePct !== undefined)
      payload.default_reserve_pct = patch.defaultReservePct;
    if (patch.currencyLocale !== undefined)
      payload.currency_locale = patch.currencyLocale;
    if (patch.contractorName !== undefined)
      payload.contractor_name = patch.contractorName;
    if (patch.defaultQuoteTitle !== undefined)
      payload.default_quote_title = patch.defaultQuoteTitle;
    if (patch.defaultQuoteConditions !== undefined)
      payload.default_quote_conditions = patch.defaultQuoteConditions;
    if (patch.quoteFooterSlogan !== undefined)
      payload.quote_footer_slogan = patch.quoteFooterSlogan;
    if (patch.defaultIvaPct !== undefined)
      payload.default_iva_pct = patch.defaultIvaPct;

    const { data, error } = await supabase
      .from("app_settings")
      .upsert(payload)
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Error al guardar configuración");
    const row = data as DbAppSettingsRow;
    return {
      defaultReservePct: Number(row.default_reserve_pct),
      currencyLocale: row.currency_locale,
      contractorName: row.contractor_name ?? "Luis Carrasco Fernandez",
      defaultQuoteTitle: row.default_quote_title ?? DEFAULT_QUOTE_TITLE,
      defaultQuoteConditions: Array.isArray(row.default_quote_conditions)
        ? row.default_quote_conditions
        : [...DEFAULT_QUOTE_CONDITIONS],
      quoteFooterSlogan: row.quote_footer_slogan ?? "UN SERVICIO CONFIABLE!",
      defaultIvaPct: Number(row.default_iva_pct ?? 19),
    };
  }
}
