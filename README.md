# Luis Carrasco — Gestión de Proyectos

Aplicación web construida con **Next.js (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4** y **@phosphor-icons/react**, preparada para operar inicialmente con datos de prueba locales y conectarse a **Supabase** sin modificar componentes de interfaz.

## Arranque rápido (modo local con datos de prueba)

```bash
npm install
npm run dev
```

Abre `http://localhost:3000`. Los cambios se guardan automáticamente en `localStorage` (puedes restaurar los datos iniciales en **Ajustes → Servicios y maestros**).

## Módulos incluidos

- **Inicio:** Resumen contable en palabras sencillas (`Cobrado`, `Gastado`, `Reservado para arreglos`, `Te queda`, margen y ganancia por día), distribución del ingreso y lista de pendientes.
- **Clientes:** Registro de clientes directos y contratistas, buscador por comuna/teléfono, ficha con historial completo de proyectos y servicios realizados.
- **Proyectos:** Cotización y seguimiento con catálogo referencial editable por proyecto, pago maestro por unidad opcional, creación directa de servicios en línea (`Combobox`), selector buscable de las 346 comunas oficiales, control de días trabajados y deslizador de `%` de reserva para arreglos.
- **Visitas:** Planificador por dirección que agrupa todos los servicios pendientes para evitar visitas dobles, alerta si queda un servicio fuera, pago al maestro auto-calculado y mensaje listo para copiar/enviar por WhatsApp sin precios del cliente.
- **Gastos y Cobros:** Registro rápido en panel lateral (incluyendo categoría `Arreglo en garantía` que descuenta del fondo reservado sin castigar la ganancia) y control de abonos/saldos pendientes.
- **Reportes y Ajustes:** Estado del fondo para arreglos, rentabilidad por servicio, rentabilidad por cliente y administración de precios referenciales y maestros.

## Conectar con Supabase

Consulta [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) y el esquema SQL en [supabase/migrations/0001_initial_schema.sql](./supabase/migrations/0001_initial_schema.sql).
