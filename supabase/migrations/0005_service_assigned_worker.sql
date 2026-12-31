-- 0005: Maestro asignado por partida / servicio
-- Permite asignar un maestro directamente desde el estado de cada servicio

alter table public.project_services
  add column if not exists assigned_worker_id uuid references public.workers(id) on delete set null;

create index if not exists idx_project_services_assigned_worker
  on public.project_services(assigned_worker_id)
  where assigned_worker_id is not null;
