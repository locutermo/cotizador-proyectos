import { z } from "zod";

export const clientInputSchema = z.object({
  kind: z.enum(["particular", "contratista"]),
  fullName: z.string().trim().min(1, "Ingresa el nombre o razón social"),
  phone: z.string().trim().min(1, "Ingresa un teléfono de contacto"),
  email: z.string().trim().email("Correo inválido").or(z.literal("")),
  address: z.string().trim().min(1, "Ingresa la dirección"),
  commune: z.string().trim().min(1, "Selecciona una comuna"),
  notes: z.string().trim().default(""),
});

export const projectServiceInputSchema = z.object({
  catalogId: z.string().nullable().optional(),
  name: z.string().trim().min(1, "Indica el servicio"),
  qty: z.number().positive("La cantidad debe ser mayor a 0"),
  unit: z.string().trim().min(1),
  unitPrice: z.number().int().min(0, "El cobro unitario debe ser 0 o mayor"),
  workerUnitCost: z.number().int().min(0).default(0),
  note: z.string().trim().default(""),
});

export const projectInputSchema = z.object({
  clientId: z.string().min(1, "Selecciona un cliente"),
  title: z.string().trim().min(1, "Ingresa el nombre de la obra"),
  address: z.string().trim().default(""),
  commune: z.string().trim().default(""),
  startDate: z.string().min(1),
  estimatedEndDate: z.string().min(1),
  reservePct: z.number().min(0).max(50),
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
