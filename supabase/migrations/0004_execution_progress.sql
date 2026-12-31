-- ============================================================================
-- Luis Carrasco — Ejecución de Proyecto (EP) para Encargos de Contratistas
-- Migración: 0004_execution_progress.sql
-- ============================================================================

alter table public.projects
  add column if not exists execution_eps jsonb not null default '[]'::jsonb;

alter table public.project_services
  add column if not exists item_code text not null default '',
  add column if not exists area_name text not null default '',
  add column if not exists ep_allocations jsonb not null default '{}'::jsonb;
