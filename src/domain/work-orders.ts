import {
  formatMoney,
  formatQty,
  formatShortDateWithYear,
  serviceEstimatedLabor,
} from "./finance";
import type { Client, Project, ProjectService, Worker } from "./types";

export function calculateSuggestedVisitPay(
  services: ProjectService[],
  selectedIds: Record<string, boolean>,
  worker: Worker | undefined
): number {
  const byUnit = services
    .filter((s) => selectedIds[s.id] && s.status !== "completado")
    .reduce((acc, s) => acc + serviceEstimatedLabor(s), 0);

  if (byUnit > 0) return byUnit;
  return worker?.dailyRate ?? 0;
}

export function buildWorkerWhatsAppMessage(params: {
  project: Project;
  client: Client | undefined;
  selectedServices: ProjectService[];
  scheduledDate: string;
  agreedPay: number;
}): string {
  const { project, client, selectedServices, scheduledDate, agreedPay } = params;
  const fullAddress = [project.address, project.commune].filter(Boolean).join(", ");
  const mapsUrl = `https://maps.google.com/?q=${encodeURIComponent(fullAddress)}`;
  const contactLine = client
    ? `${client.fullName}${client.phone ? ` ${client.phone}` : ""}`
    : "Por confirmar";

  return [
    `*Visita ${formatShortDateWithYear(scheduledDate)}*`,
    fullAddress || "Dirección por confirmar",
    mapsUrl,
    `Contacto: ${contactLine}`,
    "",
    `*Trabajos (${selectedServices.length})*`,
    ...selectedServices.map(
      (s, i) =>
        `${i + 1}. ${s.name}${
          s.unit === "global" ? "" : ` — ${formatQty(s.qty)} ${s.unit}`
        }${s.note ? `\n   ${s.note}` : ""}`
    ),
    "",
    `Pago acordado: ${formatMoney(agreedPay)}`,
  ].join("\n");
}

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const digits = phone.replace(/\D/g, "");
  const base = digits ? `https://wa.me/${digits}` : "https://wa.me/";
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}
