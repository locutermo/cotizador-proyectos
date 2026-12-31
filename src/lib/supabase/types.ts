import type {
  ClientType,
  ExpenseCategory,
  MeasurementGroup,
  PaymentMethod,
  ProjectEp,
  ProjectStatus,
  ProjectType,
  ServiceStatus,
  WorkOrderStatus,
} from "@/domain/types";

export interface DbAppSettingsRow {
  user_id: string;
  default_reserve_pct: number;
  currency_locale: string;
  contractor_name: string | null;
  default_quote_title: string | null;
  default_quote_conditions: string[] | null;
  quote_footer_slogan: string | null;
  default_iva_pct: number | null;
  updated_at: string;
}

export interface DbClientRow {
  id: string;
  user_id: string;
  code: string;
  client_type: ClientType;
  full_name: string;
  rut: string | null;
  phone: string;
  email: string;
  default_address: string;
  default_commune: string;
  notes: string;
  created_at: string;
  deleted_at: string | null;
}

export interface DbServiceCatalogRow {
  id: string;
  user_id: string;
  name: string;
  default_section: string | null;
  default_unit: string;
  reference_unit_price_clp: number;
  reference_worker_cost_clp: number;
  active: boolean;
  deleted_at: string | null;
}

export interface DbWorkerRow {
  id: string;
  user_id: string;
  full_name: string;
  phone_whatsapp: string;
  specialty: string;
  daily_rate_clp: number;
  active: boolean;
  deleted_at: string | null;
}

export interface DbProjectRow {
  id: string;
  user_id: string;
  client_id: string;
  project_type: ProjectType | null;
  code: string;
  title: string;
  quote_title: string | null;
  address: string;
  commune: string;
  status: ProjectStatus;
  start_date: string;
  estimated_end_date: string;
  actual_end_date: string | null;
  worked_days: number;
  repair_reserve_pct: number;
  include_iva: boolean | null;
  iva_pct: number | null;
  quote_conditions: string[] | null;
  measurements: MeasurementGroup[] | null;
  execution_eps: ProjectEp[] | null;
  default_worker_id: string | null;
  notes: string;
  created_at: string;
  deleted_at: string | null;
}

export interface DbProjectServiceRow {
  id: string;
  user_id: string;
  project_id: string;
  catalog_id: string | null;
  item_code: string | null;
  area_name: string | null;
  section_name: string | null;
  name: string;
  quantity: number;
  unit: string;
  unit_price_clp: number;
  worker_unit_cost_clp: number;
  status: ServiceStatus;
  assigned_worker_id: string | null;
  description_for_worker: string;
  ep_allocations: Record<string, number> | null;
  sort_order: number;
  deleted_at: string | null;
}

export interface DbExpenseRow {
  id: string;
  user_id: string;
  project_id: string;
  worker_id: string | null;
  category: ExpenseCategory;
  description: string;
  vendor_name: string;
  amount_clp: number;
  expense_date: string;
  receipt_url: string | null;
  deleted_at: string | null;
}

export interface DbPaymentRow {
  id: string;
  user_id: string;
  project_id: string;
  amount_clp: number;
  payment_date: string;
  method: PaymentMethod;
  notes: string;
  deleted_at: string | null;
}

export interface DbWorkOrderRow {
  id: string;
  user_id: string;
  project_id: string;
  worker_id: string | null;
  scheduled_date: string;
  agreed_labor_cost_clp: number;
  status: WorkOrderStatus;
  instructions: string;
  created_at: string;
  deleted_at: string | null;
  work_order_services?: { project_service_id: string }[];
}
