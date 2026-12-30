"use client";

import { useRouter } from "next/navigation";
import { PROJECT_STATUS_META } from "@/components/shared/domain-meta";
import {
  EmptyState,
  MarginText,
  StatusDot,
} from "@/components/ui/primitives";
import { calculateProjectFinancials, formatMoney } from "@/domain/finance";
import type { Client, Expense, Payment, Project } from "@/domain/types";

export function ProjectsTable({
  projects,
  clients,
  expenses,
  payments,
  emptyText = "Sin proyectos",
}: {
  projects: Project[];
  clients: Client[];
  expenses: Expense[];
  payments: Payment[];
  emptyText?: string;
}) {
  const router = useRouter();
  const clientMap = new Map(clients.map((c) => [c.id, c]));

  if (projects.length === 0) {
    return <EmptyState text={emptyText} />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
            <th className="py-2.5 px-3.5 text-left whitespace-nowrap">Proyecto</th>
            <th className="py-2.5 px-3.5 text-left whitespace-nowrap">Estado</th>
            <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Cobrado</th>
            <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Gastado</th>
            <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Reserva</th>
            <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Te queda</th>
            <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Margen</th>
            <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Días</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {projects.map((p) => {
            const fin = calculateProjectFinancials(p, expenses, payments);
            const cl = clientMap.get(p.clientId);
            const statusMeta = PROJECT_STATUS_META[p.status];
            return (
              <tr
                key={p.id}
                onClick={() => router.push(`/proyectos/${p.id}`)}
                className="text-[13px] cursor-pointer hover:bg-[var(--sidebar)] transition-colors"
              >
                <td className="py-2.5 px-3.5">
                  <div className="font-medium">{p.title}</div>
                  <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                    {cl?.fullName ?? "—"} · {p.commune}
                  </div>
                </td>
                <td className="py-2.5 px-3.5">
                  <StatusDot label={statusMeta.label} color={statusMeta.color} />
                </td>
                <td className="py-2.5 px-3.5 text-right tabular-nums">
                  {formatMoney(fin.totalCharged)}
                </td>
                <td className="py-2.5 px-3.5 text-right tabular-nums text-[var(--muted-foreground)]">
                  {formatMoney(fin.totalExpenses)}
                </td>
                <td className="py-2.5 px-3.5 text-right tabular-nums text-[var(--muted-foreground)]">
                  {formatMoney(fin.repairReserve)}
                </td>
                <td className="py-2.5 px-3.5 text-right tabular-nums font-medium">
                  {formatMoney(fin.netProfit)}
                </td>
                <td className="py-2.5 px-3.5 text-right">
                  <MarginText marginPct={fin.netMarginPct} />
                </td>
                <td className="py-2.5 px-3.5 text-right tabular-nums text-[var(--muted-foreground)]">
                  {p.workedDays}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
