import type {
  ClientStats,
  Expense,
  MeasurementGroup,
  Payment,
  Project,
  ProjectEp,
  ProjectFinancials,
  ProjectService,
  ServiceCatalogItem,
  ServiceProfitabilityRow,
  WarrantyFundSummary,
} from "./types";

export function serviceSubtotal(
  service: Pick<ProjectService, "qty" | "unitPrice" | "unit">
): number {
  if (service.unit === "global") {
    return Math.round(Number(service.unitPrice) || 0);
  }
  return Math.round((Number(service.qty) || 0) * (Number(service.unitPrice) || 0));
}

export function serviceEstimatedLabor(
  service: Pick<ProjectService, "qty" | "workerUnitCost" | "unit">
): number {
  if (service.unit === "global") {
    return Math.round(Number(service.workerUnitCost) || 0);
  }
  return Math.round(
    (Number(service.qty) || 0) * (Number(service.workerUnitCost) || 0)
  );
}

export function serviceEpExecuted(
  service: Pick<ProjectService, "epAllocations">,
  validEpIds?: Set<string>
): number {
  const map = service.epAllocations;
  if (!map) return 0;
  let sum = 0;
  for (const [epId, val] of Object.entries(map)) {
    if (validEpIds && !validEpIds.has(epId)) continue;
    sum += Math.max(0, Math.round(Number(val) || 0));
  }
  return sum;
}

export function serviceEpRemaining(
  service: Pick<ProjectService, "qty" | "unitPrice" | "unit" | "epAllocations">,
  validEpIds?: Set<string>
): number {
  return Math.max(
    0,
    serviceSubtotal(service) - serviceEpExecuted(service, validEpIds)
  );
}

export function calculateMeasurementGroup(group: MeasurementGroup): {
  rawTotal: number;
  wasteAmount: number;
  total: number;
} {
  const rawTotal =
    Math.round(
      group.items.reduce((acc, item) => acc + (Number(item.quantity) || 0), 0) *
        100
    ) / 100;
  const pct = Math.max(0, Number(group.wastePct) || 0);
  const wasteAmount = Math.round(rawTotal * (pct / 100) * 100) / 100;
  const total = Math.round((rawTotal + wasteAmount) * 100) / 100;
  return { rawTotal, wasteAmount, total };
}

export interface ServiceSectionGroup {
  section: string;
  services: ProjectService[];
  subtotal: number;
}

export function groupServicesBySection(
  services: ProjectService[]
): ServiceSectionGroup[] {
  const order: string[] = [];
  const map = new Map<string, ProjectService[]>();

  for (const srv of services) {
    const key = srv.section?.trim() || "Instalación";
    if (!map.has(key)) {
      order.push(key);
      map.set(key, []);
    }
    map.get(key)!.push(srv);
  }

  return order.map((section) => {
    const items = map.get(section) ?? [];
    return {
      section,
      services: items,
      subtotal: items.reduce((acc, s) => acc + serviceSubtotal(s), 0),
    };
  });
}

export interface EpAreaBlock {
  area: string;
  sections: ServiceSectionGroup[];
  totalNet: number;
  epTotals: Record<string, number>;
  executedTotal: number;
}

export function groupServicesForEp(
  services: ProjectService[],
  eps: ProjectEp[]
): EpAreaBlock[] {
  const areaOrder: string[] = [];
  const areaMap = new Map<string, ProjectService[]>();
  const validEpIds = new Set(eps.map((e) => e.id));

  for (const srv of services) {
    const areaKey = srv.area?.trim() || "General";
    if (!areaMap.has(areaKey)) {
      areaOrder.push(areaKey);
      areaMap.set(areaKey, []);
    }
    areaMap.get(areaKey)!.push(srv);
  }

  return areaOrder.map((area) => {
    const items = areaMap.get(area) ?? [];
    const epTotals: Record<string, number> = {};
    for (const ep of eps) {
      epTotals[ep.id] = items.reduce(
        (acc, srv) =>
          acc + Math.max(0, Math.round(Number(srv.epAllocations?.[ep.id]) || 0)),
        0
      );
    }
    const totalNet = items.reduce((acc, s) => acc + serviceSubtotal(s), 0);
    const executedTotal = items.reduce(
      (acc, s) => acc + serviceEpExecuted(s, validEpIds),
      0
    );
    return {
      area,
      sections: groupServicesBySection(items),
      totalNet,
      epTotals,
      executedTotal,
    };
  });
}

export interface ProjectEpSummary {
  totalContracted: number;
  totalExecuted: number;
  totalRemaining: number;
  progressPct: number;
  epTotals: Record<string, number>;
}

export function calculateProjectEpSummary(project: Project): ProjectEpSummary {
  const eps = project.eps ?? [];
  const validEpIds = new Set(eps.map((e) => e.id));
  const totalContracted = project.services.reduce(
    (acc, s) => acc + serviceSubtotal(s),
    0
  );
  const epTotals: Record<string, number> = {};
  for (const ep of eps) {
    epTotals[ep.id] = project.services.reduce(
      (acc, s) =>
        acc + Math.max(0, Math.round(Number(s.epAllocations?.[ep.id]) || 0)),
      0
    );
  }
  const totalExecuted = project.services.reduce(
    (acc, s) => acc + serviceEpExecuted(s, validEpIds),
    0
  );
  const totalRemaining = Math.max(0, totalContracted - totalExecuted);
  const progressPct =
    totalContracted > 0 ? Math.min(100, (totalExecuted / totalContracted) * 100) : 0;

  return {
    totalContracted,
    totalExecuted,
    totalRemaining,
    progressPct,
    epTotals,
  };
}

export function calculateProjectFinancials(
  project: Project,
  expenses: Expense[],
  payments: Payment[]
): ProjectFinancials {
  const subtotalNet = project.services.reduce(
    (acc, srv) => acc + serviceSubtotal(srv),
    0
  );
  const ivaAmount = project.includeIva
    ? Math.round(subtotalNet * ((project.ivaPct || 19) / 100))
    : 0;
  const totalCharged = subtotalNet + ivaAmount;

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

  // Real profit and repair reserve are calculated on net revenue (excluding pass-through IVA)
  const operatingMargin = subtotalNet - totalExpenses;
  const repairReserve = Math.round(
    subtotalNet * ((project.reservePct || 0) / 100)
  );
  const netProfit = operatingMargin - repairReserve;
  const netMarginPct = subtotalNet > 0 ? (netProfit / subtotalNet) * 100 : 0;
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
    subtotalNet,
    ivaAmount,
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

export function isApprovedProject(project: Pick<Project, "status">): boolean {
  return (
    project.status === "en_curso" ||
    project.status === "terminado" ||
    project.status === "garantia"
  );
}

export function isProjectActiveInPeriod(
  project: Project,
  expenses: Expense[],
  payments: Payment[],
  startIso: string,
  endIso: string
): boolean {
  const projEnd = project.actualEndDate || project.estimatedEndDate || project.startDate;
  if (project.startDate <= endIso && projEnd >= startIso) return true;
  if (project.status === "en_curso") return true;
  if (
    (project.eps ?? []).some(
      (ep) => ep.date >= startIso && ep.date <= endIso
    )
  ) {
    return true;
  }
  if (
    expenses.some(
      (e) => e.projectId === project.id && e.date >= startIso && e.date <= endIso
    )
  ) {
    return true;
  }
  if (
    payments.some(
      (p) => p.projectId === project.id && p.date >= startIso && p.date <= endIso
    )
  ) {
    return true;
  }
  return false;
}

export function calculateWarrantyFund(
  projects: Project[],
  expenses: Expense[],
  payments: Payment[]
): WarrantyFundSummary {
  const approved = projects.filter(isApprovedProject);
  const totalReserved = approved.reduce(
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
    if (!isApprovedProject(project)) continue;
    const fin = calculateProjectFinancials(project, expenses, payments);
    if (fin.subtotalNet <= 0) continue;

    for (const srv of project.services) {
      const subtotal = serviceSubtotal(srv);
      const share = subtotal / fin.subtotalNet;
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
    maximumFractionDigits: 4,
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
