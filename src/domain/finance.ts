import type {
  ClientStats,
  Expense,
  Payment,
  Project,
  ProjectFinancials,
  ProjectService,
  ServiceCatalogItem,
  ServiceProfitabilityRow,
  WarrantyFundSummary,
} from "./types";

export function serviceSubtotal(service: Pick<ProjectService, "qty" | "unitPrice">): number {
  return Math.round((Number(service.qty) || 0) * (Number(service.unitPrice) || 0));
}

export function serviceEstimatedLabor(
  service: Pick<ProjectService, "qty" | "workerUnitCost">
): number {
  return Math.round((Number(service.qty) || 0) * (Number(service.workerUnitCost) || 0));
}

export function calculateProjectFinancials(
  project: Project,
  expenses: Expense[],
  payments: Payment[]
): ProjectFinancials {
  const totalCharged = project.services.reduce(
    (acc, srv) => acc + serviceSubtotal(srv),
    0
  );

  const projectExpenses = expenses.filter(
    (e) => e.projectId === project.id && e.category !== "garantia"
  );

  const sumBy = (category: Expense["category"]) =>
    projectExpenses
      .filter((e) => e.category === category)
      .reduce((acc, e) => acc + e.amount, 0);

  const materiales = sumBy("materiales");
  const manoObra = sumBy("mano_obra");
  const traslado = sumBy("traslado");
  const otros = sumBy("herramientas") + sumBy("otros");
  const totalExpenses = materiales + manoObra + traslado + otros;

  const operatingMargin = totalCharged - totalExpenses;
  const repairReserve = Math.round(totalCharged * ((project.reservePct || 0) / 100));
  const netProfit = operatingMargin - repairReserve;
  const netMarginPct = totalCharged > 0 ? (netProfit / totalCharged) * 100 : 0;
  const profitPerDay = project.workedDays > 0 ? netProfit / project.workedDays : 0;

  const paidByClient = payments
    .filter((p) => p.projectId === project.id)
    .reduce((acc, p) => acc + p.amount, 0);
  const pendingToCollect = Math.max(0, totalCharged - paidByClient);

  const pendingServicesCount = project.services.filter(
    (s) => s.status !== "completado"
  ).length;
  const unassignedServicesCount = project.services.filter(
    (s) => s.status === "pendiente"
  ).length;

  return {
    totalCharged,
    materiales,
    manoObra,
    traslado,
    otros,
    totalExpenses,
    operatingMargin,
    repairReserve,
    netProfit,
    netMarginPct,
    profitPerDay,
    paidByClient,
    pendingToCollect,
    pendingServicesCount,
    unassignedServicesCount,
  };
}

export function calculateWarrantyFund(
  projects: Project[],
  expenses: Expense[],
  payments: Payment[]
): WarrantyFundSummary {
  const totalReserved = projects.reduce(
    (acc, p) => acc + calculateProjectFinancials(p, expenses, payments).repairReserve,
    0
  );
  const totalUsed = expenses
    .filter((e) => e.category === "garantia")
    .reduce((acc, e) => acc + e.amount, 0);

  return {
    totalReserved,
    totalUsed,
    available: totalReserved - totalUsed,
  };
}

export function calculateClientStats(
  clientId: string,
  projects: Project[],
  expenses: Expense[],
  payments: Payment[]
): ClientStats {
  const clientProjects = projects.filter((p) => p.clientId === clientId);
  let totalServices = 0;
  let totalCharged = 0;
  let totalNetProfit = 0;
  let pendingToCollect = 0;

  for (const project of clientProjects) {
    const fin = calculateProjectFinancials(project, expenses, payments);
    totalServices += project.services.length;
    totalCharged += fin.totalCharged;
    totalNetProfit += fin.netProfit;
    pendingToCollect += fin.pendingToCollect;
  }

  return {
    projects: clientProjects,
    projectCount: clientProjects.length,
    totalServices,
    totalCharged,
    totalNetProfit,
    pendingToCollect,
  };
}

export function calculateServiceProfitability(
  projects: Project[],
  expenses: Expense[],
  payments: Payment[],
  catalog: ServiceCatalogItem[]
): ServiceProfitabilityRow[] {
  const map = new Map<
    string,
    { label: string; jobs: number; totalCharged: number; net: number; days: number }
  >();

  for (const project of projects) {
    const fin = calculateProjectFinancials(project, expenses, payments);
    if (fin.totalCharged <= 0) continue;

    for (const srv of project.services) {
      const subtotal = serviceSubtotal(srv);
      const share = subtotal / fin.totalCharged;
      const cat = srv.catalogId
        ? catalog.find((c) => c.id === srv.catalogId)
        : undefined;
      const key = cat ? cat.id : srv.name.toLowerCase().trim();
      const label = cat ? cat.name : srv.name;

      const entry = map.get(key) ?? {
        label,
        jobs: 0,
        totalCharged: 0,
        net: 0,
        days: 0,
      };
      entry.jobs += 1;
      entry.totalCharged += subtotal;
      entry.net += fin.netProfit * share;
      entry.days += project.workedDays * share;
      map.set(key, entry);
    }
  }

  return Array.from(map.entries())
    .map(([key, item]) => ({
      key,
      label: item.label,
      jobs: item.jobs,
      totalCharged: Math.round(item.totalCharged),
      estimatedNetProfit: Math.round(item.net),
      marginPct: item.totalCharged > 0 ? (item.net / item.totalCharged) * 100 : 0,
      profitPerDay: item.days > 0 ? Math.round(item.net / item.days) : 0,
    }))
    .sort((a, b) => b.totalCharged - a.totalCharged);
}

export function formatMoney(amount: number): string {
  const value = Math.round(Number(amount) || 0);
  const abs = Math.abs(value).toLocaleString("es-CL");
  return value < 0 ? `-$${abs}` : `$${abs}`;
}

export function formatNumber(amount: number): string {
  return Math.round(Number(amount) || 0).toLocaleString("es-CL");
}

export function formatQty(value: number): string {
  return (Number(value) || 0).toLocaleString("es-CL", {
    maximumFractionDigits: 2,
  });
}

export function formatPct(part: number, total: number): string {
  if (!total) return "0%";
  return `${Math.round((part / total) * 100)}%`;
}

export function daysBetween(startIso: string, endIso: string): number {
  if (!startIso || !endIso) return 0;
  const start = new Date(`${startIso}T00:00:00`);
  const end = new Date(`${endIso}T00:00:00`);
  const diff = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  return diff > 0 ? diff : 0;
}

const SHORT_MONTHS = [
  "ene", "feb", "mar", "abr", "may", "jun",
  "jul", "ago", "sep", "oct", "nov", "dic",
];

export function formatShortDate(iso?: string | null): string {
  if (!iso) return "";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const day = parseInt(parts[2], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  return `${day} ${SHORT_MONTHS[monthIdx] ?? ""}`.trim();
}

export function formatShortDateWithYear(iso?: string | null): string {
  if (!iso) return "";
  const short = formatShortDate(iso);
  return `${short} ${iso.slice(0, 4)}`.trim();
}

export function nextSequentialCode(
  prefix: string,
  existingCodes: string[],
  minNumber = 1
): string {
  const max = existingCodes.reduce((acc, code) => {
    const numPart = parseInt(code.split("-")[1] ?? "0", 10);
    return Number.isFinite(numPart) && numPart > acc ? numPart : acc;
  }, minNumber - 1);
  return `${prefix}-${String(max + 1).padStart(3, "0")}`;
}
