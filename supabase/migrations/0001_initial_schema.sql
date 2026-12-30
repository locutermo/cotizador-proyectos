-- ============================================================================
-- Luis Carrasco — Esquema Inicial PostgreSQL / Supabase
-- Migración: 0001_initial_schema.sql
-- ============================================================================
-- Convenciones:
-- - Todos los montos en pesos se almacenan como INTEGER/BIGINT (sin decimales)
--   para evitar errores de redondeo de punto flotante.
-- - Las cantidades (m2, ml, unidades) y porcentajes usan NUMERIC.
-- - RLS habilitado en todas las tablas, filtrado por user_id = auth.uid().
-- ============================================================================

create extension if not exists "pgcrypto";

-- ── Función reutilizable para actualizar updated_at ──
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── 1. Configuración general de la cuenta ──
create table if not exists public.app_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  default_reserve_pct numeric(5,2) not null default 8.00 check (default_reserve_pct >= 0 and default_reserve_pct <= 50),
  currency_locale text not null default 'es-CL',
  updated_at timestamptz not null default now()
);

-- ── 2. Clientes (Directos y Contratistas) ──
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null,
  client_type text not null default 'particular' check (client_type in ('particular', 'contratista')),
  full_name text not null,
  phone text not null default '',
  email text not null default '',
  default_address text not null default '',
  default_commune text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, code)
);

create index if not exists idx_clients_user_id on public.clients(user_id);
create index if not exists idx_clients_full_name on public.clients(user_id, full_name);

-- ── 3. Catálogo Referencial de Servicios ──
create table if not exists public.service_catalog (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  default_unit text not null default 'm²',
  reference_unit_price_clp integer not null default 0 check (reference_unit_price_clp >= 0),
  reference_worker_cost_clp integer not null default 0 check (reference_worker_cost_clp >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_service_catalog_user on public.service_catalog(user_id, active);

-- ── 4. Maestros / Instaladores ──
create table if not exists public.workers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  phone_whatsapp text not null default '',
  specialty text not null default '',
  daily_rate_clp integer not null default 0 check (daily_rate_clp >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workers_user on public.workers(user_id, active);

-- ── 5. Proyectos / Obras ──
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete restrict,
  code text not null,
  title text not null,
  address text not null default '',
  commune text not null default '',
  status text not null default 'en_curso' check (status in ('cotizado', 'en_curso', 'terminado', 'garantia', 'cancelado')),
  start_date date not null default current_date,
  estimated_end_date date not null default current_date,
  actual_end_date date,
  worked_days numeric(6,2) not null default 0 check (worked_days >= 0),
  repair_reserve_pct numeric(5,2) not null default 8.00 check (repair_reserve_pct >= 0 and repair_reserve_pct <= 50),
  default_worker_id uuid references public.workers(id) on delete set null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, code)
);

create index if not exists idx_projects_user_status on public.projects(user_id, status);
create index if not exists idx_projects_client on public.projects(client_id);
create index if not exists idx_projects_start_date on public.projects(user_id, start_date desc);

-- ── 6. Servicios por Proyecto (con precio unitario editable y costo maestro opcional) ──
create table if not exists public.project_services (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  catalog_id uuid references public.service_catalog(id) on delete set null,
  name text not null,
  quantity numeric(10,2) not null default 1 check (quantity >= 0),
  unit text not null default 'm²',
  unit_price_clp integer not null default 0 check (unit_price_clp >= 0),
  worker_unit_cost_clp integer not null default 0 check (worker_unit_cost_clp >= 0),
  agreed_price_clp bigint generated always as (round(quantity * unit_price_clp)) stored,
  status text not null default 'pendiente' check (status in ('pendiente', 'asignado', 'en_curso', 'completado')),
  description_for_worker text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_project_services_project on public.project_services(project_id);
create index if not exists idx_project_services_status on public.project_services(user_id, status);

-- ── 7. Compras, Gastos y Uso del Fondo de Garantías ──
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  worker_id uuid references public.workers(id) on delete set null,
  category text not null check (category in ('materiales', 'mano_obra', 'traslado', 'herramientas', 'otros', 'garantia')),
  description text not null,
  vendor_name text not null default '',
  amount_clp integer not null check (amount_clp > 0),
  expense_date date not null default current_date,
  receipt_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_expenses_project on public.expenses(project_id);
create index if not exists idx_expenses_user_date on public.expenses(user_id, expense_date desc);
create index if not exists idx_expenses_category on public.expenses(user_id, category);

-- ── 8. Cobros y Abonos de Clientes ──
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  amount_clp integer not null check (amount_clp > 0),
  payment_date date not null default current_date,
  method text not null default 'transferencia' check (method in ('transferencia', 'efectivo', 'tarjeta')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_project on public.payments(project_id);
create index if not exists idx_payments_user_date on public.payments(user_id, payment_date desc);

-- ── 9. Órdenes de Trabajo / Visitas a Terreno ──
create table if not exists public.work_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  worker_id uuid references public.workers(id) on delete set null,
  scheduled_date date not null default current_date,
  agreed_labor_cost_clp integer not null default 0 check (agreed_labor_cost_clp >= 0),
  status text not null default 'programada' check (status in ('programada', 'en_terreno', 'completada', 'cancelada')),
  instructions text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_work_orders_project on public.work_orders(project_id);
create index if not exists idx_work_orders_date on public.work_orders(user_id, scheduled_date desc);

create table if not exists public.work_order_services (
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  project_service_id uuid not null references public.project_services(id) on delete cascade,
  primary key (work_order_id, project_service_id)
);

-- ── Triggers updated_at ──
create trigger trg_app_settings_updated_at before update on public.app_settings for each row execute function public.handle_updated_at();
create trigger trg_clients_updated_at before update on public.clients for each row execute function public.handle_updated_at();
create trigger trg_service_catalog_updated_at before update on public.service_catalog for each row execute function public.handle_updated_at();
create trigger trg_workers_updated_at before update on public.workers for each row execute function public.handle_updated_at();
create trigger trg_projects_updated_at before update on public.projects for each row execute function public.handle_updated_at();
create trigger trg_project_services_updated_at before update on public.project_services for each row execute function public.handle_updated_at();
create trigger trg_expenses_updated_at before update on public.expenses for each row execute function public.handle_updated_at();
create trigger trg_work_orders_updated_at before update on public.work_orders for each row execute function public.handle_updated_at();

-- ── Row Level Security (RLS) ──
alter table public.app_settings enable row level security;
alter table public.clients enable row level security;
alter table public.service_catalog enable row level security;
alter table public.workers enable row level security;
alter table public.projects enable row level security;
alter table public.project_services enable row level security;
alter table public.expenses enable row level security;
alter table public.payments enable row level security;
alter table public.work_orders enable row level security;
alter table public.work_order_services enable row level security;

create policy "owner_all_app_settings" on public.app_settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_all_clients" on public.clients for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_all_service_catalog" on public.service_catalog for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_all_workers" on public.workers for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_all_projects" on public.projects for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_all_project_services" on public.project_services for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_all_expenses" on public.expenses for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_all_payments" on public.payments for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_all_work_orders" on public.work_orders for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_all_work_order_services" on public.work_order_services
  for all
  using (exists (select 1 from public.work_orders wo where wo.id = work_order_id and wo.user_id = auth.uid()))
  with check (exists (select 1 from public.work_orders wo where wo.id = work_order_id and wo.user_id = auth.uid()));
