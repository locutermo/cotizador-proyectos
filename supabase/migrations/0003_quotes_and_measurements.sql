-- ============================================================================
-- Luis Carrasco — Presupuestos Formales, Secciones, RUT, IVA y Cubicaciones
-- Migración: 0003_quotes_and_measurements.sql
-- ============================================================================

alter table public.app_settings
  add column if not exists contractor_name text not null default 'Luis Carrasco Fernandez',
  add column if not exists default_quote_title text not null default 'PRESUPUESTO DE INSTALACIÓN DE PISO FLOTANTE, PINTURA Y CERÁMICA',
  add column if not exists default_quote_conditions jsonb not null default '["Forma de pago con el 50% al inicio y al término", "Instalación incluye mano de obra, con materiales."]'::jsonb,
  add column if not exists quote_footer_slogan text not null default 'UN SERVICIO CONFIABLE!',
  add column if not exists default_iva_pct numeric(5,2) not null default 19.00;

alter table public.clients
  add column if not exists rut text not null default '';

alter table public.service_catalog
  add column if not exists default_section text not null default 'Instalación';

alter table public.projects
  add column if not exists project_type text not null default 'directo' check (project_type in ('directo', 'subcontrato')),
  add column if not exists quote_title text not null default '',
  add column if not exists include_iva boolean not null default false,
  add column if not exists iva_pct numeric(5,2) not null default 19.00,
  add column if not exists quote_conditions jsonb not null default '[]'::jsonb,
  add column if not exists measurements jsonb not null default '[]'::jsonb;

alter table public.project_services
  add column if not exists section_name text not null default 'Instalación';
