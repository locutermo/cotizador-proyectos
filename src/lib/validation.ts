import { z } from "zod";

export const clientInputSchema = z.object({
  kind: z.enum(["particular", "contratista"]),
  fullName: z.string().trim().min(1, "Ingresa el nombre o razón social"),
  rut: z.string().trim().default(""),
  phone: z.string().trim().min(1, "Ingresa un teléfono de contacto"),
  email: z.string().trim().email("Correo inválido").or(z.literal("")),
  address: z.string().trim().min(1, "Ingresa la dirección"),
  commune: z.string().trim().min(1, "Selecciona una comuna"),
  notes: z.string().trim().default(""),
});

export const projectServiceInputSchema = z.object({
  catalogId: z.string().nullable().optional(),
  itemCode: z.string().trim().default(""),
  area: z.string().trim().default(""),
  section: z.string().trim().default("Instalación"),
  name: z.string().trim().min(1, "Indica el servicio"),
  qty: z.number().min(0, "La cantidad debe ser 0 o mayor"),
  unit: z.string().trim().min(1),
  unitPrice: z.number().int().min(0, "El cobro debe ser 0 o mayor"),
  workerUnitCost: z.number().int().min(0).default(0),
  assignedWorkerId: z.string().nullable().optional(),
  note: z.string().trim().default(""),
  epAllocations: z.record(z.string(), z.number().int().min(0)).optional(),
});

export const measurementItemSchema = z.object({
  id: z.string(),
  label: z.string().trim().min(1),
  quantity: z.number().min(0),
});

export const measurementGroupSchema = z.object({
  id: z.string(),
  title: z.string().trim().min(1),
  unit: z.string().trim().default("m²"),
  wastePct: z.number().min(0).max(50).default(10),
  linkedServiceId: z.string().nullable().optional(),
  items: z.array(measurementItemSchema).default([]),
});

export const projectEpSchema = z.object({
  id: z.string(),
  number: z.number().int().positive(),
  label: z.string().trim().min(1),
  date: z.string().min(1),
  note: z.string().optional(),
});

export const projectInputSchema = z.object({
  clientId: z.string().min(1, "Selecciona un cliente"),
  projectType: z.enum(["directo", "subcontrato"]).default("directo"),
  title: z.string().trim().min(1, "Ingresa el nombre de la obra"),
  quoteTitle: z.string().trim().default(""),
  address: z.string().trim().default(""),
  commune: z.string().trim().default(""),
  startDate: z.string().min(1),
  estimatedEndDate: z.string().min(1),
  reservePct: z.number().min(0).max(50),
  includeIva: z.boolean().default(false),
  ivaPct: z.number().min(0).max(30).default(19),
  quoteConditions: z.array(z.string()).default([]),
  measurements: z.array(measurementGroupSchema).default([]),
  eps: z.array(projectEpSchema).default([]),
  advancePayment: z.number().int().min(0).default(0),
  notes: z.string().trim().default(""),
  services: z
    .array(projectServiceInputSchema)
    .min(1, "Agrega al menos un servicio"),
});

export const expenseInputSchema = z.object({
  projectId: z.string().min(1, "Selecciona un proyecto"),
  workerId: z.string().nullable().optional(),
  category: z.enum([
    "materiales",
    "mano_obra",
    "traslado",
    "herramientas",
    "otros",
    "garantia",
  ]),
  amount: z.number().int().positive("El monto debe ser mayor a 0"),
  detail: z.string().trim().min(1, "Ingresa el detalle del gasto"),
  vendor: z.string().trim().default(""),
  date: z.string().min(1),
});

export const paymentInputSchema = z.object({
  projectId: z.string().min(1, "Selecciona un proyecto"),
  amount: z.number().int().positive("El monto debe ser mayor a 0"),
  method: z.enum(["transferencia", "efectivo", "tarjeta"]),
  date: z.string().min(1),
  note: z.string().trim().default(""),
});

export const workOrderInputSchema = z.object({
  projectId: z.string().min(1),
  workerId: z.string().min(1),
  scheduledDate: z.string().min(1),
  agreedLaborCost: z.number().int().min(0),
  serviceIds: z.array(z.string()).min(1, "Selecciona al menos un servicio"),
  instructions: z.string().trim().default(""),
  registerLaborExpense: z.boolean().default(true),
  addWorkedDay: z.boolean().default(true),
});

export type ClientInput = z.infer<typeof clientInputSchema>;
export type ProjectServiceInput = z.infer<typeof projectServiceInputSchema>;
export type ProjectInput = z.infer<typeof projectInputSchema>;
export type ExpenseInput = z.infer<typeof expenseInputSchema>;
export type PaymentInput = z.infer<typeof paymentInputSchema>;
export type WorkOrderInput = z.infer<typeof workOrderInputSchema>;

export function extractFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
