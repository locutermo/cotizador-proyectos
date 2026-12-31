-- ============================================================================
-- Luis Carrasco — Baja Lógica (Soft Delete) y Auditoría de Pagos
-- Migración: 0002_soft_deletes.sql
-- ============================================================================
-- Ninguna entidad del sistema se elimina físicamente; todas usan deleted_at.
-- ============================================================================

alter table public.clients add column if not exists deleted_at timestamptz;
alter table public.service_catalog add column if not exists deleted_at timestamptz;
alter table public.workers add column if not exists deleted_at timestamptz;
alter table public.projects add column if not exists deleted_at timestamptz;
alter table public.project_services add column if not exists deleted_at timestamptz;
alter table public.expenses add column if not exists deleted_at timestamptz;
alter table public.payments add column if not exists deleted_at timestamptz;
alter table public.payments add column if not exists updated_at timestamptz not null default now();
alter table public.work_orders add column if not exists deleted_at timestamptz;

drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.handle_updated_at();

create index if not exists idx_clients_active on public.clients(user_id) where deleted_at is null;
create index if not exists idx_service_catalog_not_deleted on public.service_catalog(user_id) where deleted_at is null;
create index if not exists idx_workers_not_deleted on public.workers(user_id) where deleted_at is null;
create index if not exists idx_projects_active on public.projects(user_id, start_date desc) where deleted_at is null;
create index if not exists idx_project_services_active on public.project_services(project_id) where deleted_at is null;
create index if not exists idx_expenses_active on public.expenses(user_id, expense_date desc) where deleted_at is null;
create index if not exists idx_payments_active on public.payments(user_id, payment_date desc) where deleted_at is null;
create index if not exists idx_work_orders_active on public.work_orders(user_id, scheduled_date desc) where deleted_at is null;
