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
import type {
  ClientInput,
  ExpenseInput,
  PaymentInput,
  ProjectInput,
  ProjectServiceInput,
  WorkOrderInput,
} from "@/lib/validation";

export type DataSourceMode = "mock" | "supabase";

export interface AppRepository {
  readonly mode: DataSourceMode;

  loadSnapshot(): Promise<AppSnapshot>;

  createClient(input: ClientInput): Promise<Client>;
  updateClient(id: string, patch: Partial<ClientInput>): Promise<Client>;
  deleteClient(id: string): Promise<string>;

  createCatalogItem(input: {
    name: string;
    defaultSection?: string;
    unit: string;
    referencePrice?: number;
    referenceWorkerCost?: number;
  }): Promise<ServiceCatalogItem>;
  updateCatalogItem(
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
  ): Promise<ServiceCatalogItem>;
  deleteCatalogItem(id: string): Promise<string>;

  createWorker(input: {
    fullName: string;
    phone?: string;
    specialty?: string;
    dailyRate?: number;
  }): Promise<Worker>;
  updateWorker(
    id: string,
    patch: Partial<
      Pick<Worker, "fullName" | "phone" | "specialty" | "dailyRate" | "active">
    >
  ): Promise<Worker>;
  deleteWorker(id: string): Promise<string>;

  createProject(
    input: ProjectInput
  ): Promise<{ project: Project; initialPayment?: Payment }>;
  updateProject(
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
  ): Promise<Project>;
  updateProjectStatus(id: string, status: ProjectStatus): Promise<Project>;
  deleteProject(id: string): Promise<string>;

  addProjectService(
    projectId: string,
    input: ProjectServiceInput
  ): Promise<ProjectService>;
  updateProjectService(
    projectId: string,
    serviceId: string,
    patch: Partial<ProjectServiceInput>
  ): Promise<ProjectService>;
  updateProjectServiceStatus(
    projectId: string,
    serviceId: string,
    status: ServiceStatus,
    assignedWorkerId?: string | null
  ): Promise<ProjectService>;
  deleteProjectService(projectId: string, serviceId: string): Promise<string>;

  createExpense(input: ExpenseInput): Promise<Expense>;
  updateExpense(id: string, input: ExpenseInput): Promise<Expense>;
  deleteExpense(id: string): Promise<string>;

  createPayment(input: PaymentInput): Promise<Payment>;
  updatePayment(id: string, input: PaymentInput): Promise<Payment>;
  deletePayment(id: string): Promise<string>;

  createWorkOrder(input: WorkOrderInput): Promise<{
    workOrder: WorkOrder;
    createdExpense?: Expense;
    updatedProject: Project;
  }>;
  updateWorkOrder(
    id: string,
    patch: Partial<
      Pick<
        WorkOrder,
        | "workerId"
        | "scheduledDate"
        | "agreedLaborCost"
        | "status"
        | "instructions"
      >
    >
  ): Promise<WorkOrder>;
  deleteWorkOrder(id: string): Promise<string>;

  restoreEntity(
    kind: ArchivedEntityKind,
    id: string,
    parentProjectId?: string
  ): Promise<void>;

  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>;
  resetDemoData?(): Promise<AppSnapshot>;
}
