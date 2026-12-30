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

  createCatalogItem(input: {
    name: string;
    unit: string;
    referencePrice?: number;
    referenceWorkerCost?: number;
  }): Promise<ServiceCatalogItem>;
  updateCatalogItem(
    id: string,
    patch: Partial<Pick<ServiceCatalogItem, "name" | "unit" | "referencePrice" | "referenceWorkerCost" | "active">>
  ): Promise<ServiceCatalogItem>;

  createWorker(input: {
    fullName: string;
    phone?: string;
    specialty?: string;
    dailyRate?: number;
  }): Promise<Worker>;
  updateWorker(
    id: string,
    patch: Partial<Pick<Worker, "fullName" | "phone" | "specialty" | "dailyRate" | "active">>
  ): Promise<Worker>;

  createProject(input: ProjectInput): Promise<{ project: Project; initialPayment?: Payment }>;
  updateProject(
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
  ): Promise<Project>;
  updateProjectStatus(id: string, status: ProjectStatus): Promise<Project>;
  addProjectService(projectId: string, input: ProjectServiceInput): Promise<ProjectService>;
  updateProjectServiceStatus(
    projectId: string,
    serviceId: string,
    status: ServiceStatus
  ): Promise<ProjectService>;

  createExpense(input: ExpenseInput): Promise<Expense>;
  deleteExpense(id: string): Promise<void>;

  createPayment(input: PaymentInput): Promise<Payment>;
  deletePayment(id: string): Promise<void>;

  createWorkOrder(input: WorkOrderInput): Promise<{
    workOrder: WorkOrder;
    createdExpense?: Expense;
    updatedProject: Project;
  }>;

  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>;
  resetDemoData?(): Promise<AppSnapshot>;
}
