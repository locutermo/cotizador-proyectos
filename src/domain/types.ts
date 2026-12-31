export type ClientType = "particular" | "contratista";

export type ProjectType = "directo" | "subcontrato";

export type ProjectStatus =
  | "cotizado"
  | "en_curso"
  | "terminado"
  | "garantia"
  | "cancelado";

export type ServiceStatus =
  | "pendiente"
  | "asignado"
  | "en_curso"
  | "completado";

export type ExpenseCategory =
  | "materiales"
  | "mano_obra"
  | "traslado"
  | "herramientas"
  | "otros"
  | "garantia";

export type PaymentMethod = "transferencia" | "efectivo" | "tarjeta";

export type WorkOrderStatus =
  | "programada"
  | "en_terreno"
  | "completada"
  | "cancelada";

export type ServiceUnit = "m²" | "unid" | "ml" | "peldaño" | "global";

export type ArchivedEntityKind =
  | "client"
  | "project"
  | "service"
  | "expense"
  | "payment"
  | "catalog"
  | "worker"
  | "workOrder";

export interface AppSettings {
  defaultReservePct: number;
  currencyLocale: string;
  contractorName: string;
  defaultQuoteTitle: string;
  defaultQuoteConditions: string[];
  quoteFooterSlogan: string;
  defaultIvaPct: number;
}

export interface Client {
  id: string;
  code: string;
  kind: ClientType;
  fullName: string;
  rut?: string;
  phone: string;
  email: string;
  address: string;
  commune: string;
  notes: string;
  createdAt: string;
  deletedAt?: string | null;
}

export interface ServiceCatalogItem {
  id: string;
  name: string;
  defaultSection?: string;
  unit: ServiceUnit | string;
  referencePrice: number;
  referenceWorkerCost: number;
  active: boolean;
  deletedAt?: string | null;
}

export interface Worker {
  id: string;
  fullName: string;
  phone: string;
  specialty: string;
  dailyRate: number;
  active: boolean;
  deletedAt?: string | null;
}

export interface ProjectService {
  id: string;
  catalogId?: string | null;
  itemCode?: string;
  area?: string;
  section?: string;
  name: string;
  qty: number;
  unit: string;
  unitPrice: number;
  workerUnitCost: number;
  status: ServiceStatus;
  assignedWorkerId?: string | null;
  note: string;
  epAllocations?: Record<string, number>;
  deletedAt?: string | null;
}

export interface MeasurementItem {
  id: string;
  label: string;
  quantity: number;
}

export interface MeasurementGroup {
  id: string;
  title: string;
  unit: string;
  wastePct: number;
  linkedServiceId?: string | null;
  items: MeasurementItem[];
}

export interface ProjectEp {
  id: string;
  number: number;
  label: string;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface Project {
  id: string;
  code: string;
  clientId: string;
  projectType: ProjectType;
  title: string;
  quoteTitle?: string;
  address: string;
  commune: string;
  status: ProjectStatus;
  startDate: string; // YYYY-MM-DD
  estimatedEndDate: string; // YYYY-MM-DD
  actualEndDate?: string | null;
  workedDays: number;
  reservePct: number;
  includeIva: boolean;
  ivaPct: number;
  quoteConditions: string[];
  measurements: MeasurementGroup[];
  eps: ProjectEp[];
  defaultWorkerId?: string | null;
  notes: string;
  services: ProjectService[];
  createdAt: string;
  deletedAt?: string | null;
}

export interface Expense {
  id: string;
  projectId: string;
  workerId?: string | null;
  category: ExpenseCategory;
  detail: string;
  vendor: string;
  amount: number;
  date: string; // YYYY-MM-DD
  receiptUrl?: string | null;
  deletedAt?: string | null;
}

export interface Payment {
  id: string;
  projectId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  method: PaymentMethod;
  note: string;
  deletedAt?: string | null;
}

export interface WorkOrder {
  id: string;
  projectId: string;
  workerId: string;
  scheduledDate: string; // YYYY-MM-DD
  agreedLaborCost: number;
  status: WorkOrderStatus;
  serviceIds: string[];
  instructions: string;
  createdAt: string;
  deletedAt?: string | null;
}

export interface AppSnapshot {
  settings: AppSettings;
  clients: Client[];
  catalog: ServiceCatalogItem[];
  workers: Worker[];
  projects: Project[];
  expenses: Expense[];
  payments: Payment[];
  workOrders: WorkOrder[];
}

export interface ProjectFinancials {
  subtotalNet: number;
  ivaAmount: number;
  totalCharged: number;
  materiales: number;
  manoObra: number;
  traslado: number;
  otros: number;
  totalExpenses: number;
  operatingMargin: number;
  repairReserve: number;
  netProfit: number;
  netMarginPct: number;
  profitPerDay: number;
  paidByClient: number;
  pendingToCollect: number;
  pendingServicesCount: number;
  unassignedServicesCount: number;
}

export interface WarrantyFundSummary {
  totalReserved: number;
  totalUsed: number;
  available: number;
}

export interface ClientStats {
  projects: Project[];
  projectCount: number;
  totalServices: number;
  totalCharged: number;
  totalNetProfit: number;
  pendingToCollect: number;
}

export interface ServiceProfitabilityRow {
  key: string;
  label: string;
  jobs: number;
  totalCharged: number;
  estimatedNetProfit: number;
  marginPct: number;
  profitPerDay: number;
}
