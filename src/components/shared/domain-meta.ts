"use client";

import type { PhosphorIcon } from "@/components/icons";
import {
  Package,
  Receipt,
  ShieldCheck,
  Truck,
  Users,
  Wrench,
} from "@/components/icons";
import type { ComboboxOption } from "@/components/ui/combobox";
import { ALL_COMMUNES } from "@/domain/communes";
import type {
  ClientType,
  ExpenseCategory,
  PaymentMethod,
  ProjectStatus,
  ProjectType,
  ServiceStatus,
  ServiceUnit,
} from "@/domain/types";

export const COMMUNE_COMBOBOX_OPTIONS: ComboboxOption[] = ALL_COMMUNES.map(
  (c) => ({
    id: c.id,
    label: c.label,
    sub: c.region,
  })
);

export const SERVICE_UNITS: readonly ServiceUnit[] = [
  "m²",
  "ml",
  "unid",
  "peldaño",
  "global",
];

export const DEFAULT_QUOTE_SECTIONS: readonly string[] = [
  "Instalación",
  "Pintura",
  "Trabajo de albañilería",
  "Cerámica",
  "Terminaciones",
  "Otros",
];

export const CLIENT_TYPE_LABELS: Record<ClientType, string> = {
  particular: "Cliente directo",
  contratista: "Contratista",
};

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  directo: "Cotización directa",
  subcontrato: "Encargo de contratista",
};

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; color: string }
> = {
  cotizado: { label: "Cotizado", color: "var(--muted-foreground)" },
  en_curso: { label: "En curso", color: "var(--brand)" },
  terminado: { label: "Terminado", color: "var(--success)" },
  garantia: { label: "En garantía", color: "var(--warning)" },
  cancelado: { label: "Cancelado", color: "var(--error)" },
};

export const SERVICE_STATUS_META: Record<
  ServiceStatus,
  { label: string; color: string }
> = {
  pendiente: { label: "Pendiente", color: "var(--muted-foreground)" },
  asignado: { label: "Asignado", color: "var(--brand)" },
  en_curso: { label: "En curso", color: "var(--warning)" },
  completado: { label: "Hecho", color: "var(--success)" },
};

export const EXPENSE_CATEGORY_META: Record<
  ExpenseCategory,
  { label: string; icon: PhosphorIcon }
> = {
  materiales: { label: "Materiales", icon: Package },
  mano_obra: { label: "Mano de obra", icon: Users },
  traslado: { label: "Traslado", icon: Truck },
  herramientas: { label: "Herramientas", icon: Wrench },
  otros: { label: "Otros", icon: Receipt },
  garantia: { label: "Arreglo en garantía", icon: ShieldCheck },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  transferencia: "Transferencia",
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
};
