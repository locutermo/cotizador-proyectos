# Guía de Configuración de Supabase

La aplicación funciona de inmediato en modo local (`NEXT_PUBLIC_DATA_SOURCE=mock`) con datos de prueba persistidos en `localStorage`.

Cuando tengas tu proyecto de Supabase listo, sigue estos pasos para activar la persistencia real en PostgreSQL:

## 1. Crear proyecto y ejecutar migración SQL

1. Crea un proyecto en [Supabase](https://supabase.com).
2. Abre **SQL Editor** y ejecuta en orden las migraciones:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_soft_deletes.sql`
   - `supabase/migrations/0003_quotes_and_measurements.sql`
   - `supabase/migrations/0004_execution_progress.sql`
   - `supabase/migrations/0005_service_assigned_worker.sql`
   Esto crea todas las tablas (`clients`, `service_catalog`, `workers`, `projects`, `project_services`, `expenses`, `payments`, `work_orders`, `work_order_services`), columnas `deleted_at` para baja lógica, índices, triggers `updated_at` y políticas de Row Level Security (RLS).

## 2. Configurar variables de entorno

Copia `.env.example` a `.env.local` y completa tus credenciales:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_DATA_SOURCE=supabase
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=TU-ANON-KEY
```

## 3. Autenticación (Opcional / Recomendado)

Las políticas RLS protegen cada tabla con `auth.uid() = user_id`.
- En **Supabase → Authentication → Users**, crea el usuario de Luis Carrasco.
- El cliente `src/lib/supabase/client.ts` y `src/repositories/supabase-repository.ts` leen automáticamente el `user_id` autenticado de la sesión activa.

## Arquitectura de Repositorios

Ningún componente UI importa Supabase directamente. Todo el acceso a datos pasa por la interfaz `AppRepository` (`src/repositories/interfaces.ts`):

- `NEXT_PUBLIC_DATA_SOURCE=mock` → `src/repositories/mock-repository.ts`
- `NEXT_PUBLIC_DATA_SOURCE=supabase` → `src/repositories/supabase-repository.ts`
