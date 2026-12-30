"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash } from "@/components/icons";
import { EXPENSE_CATEGORY_META } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel } from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import { formatMoney, formatShortDate } from "@/domain/finance";
import type { ExpenseCategory } from "@/domain/types";
import { cn } from "@/lib/utils";

const CATEGORY_FILTERS: { id: "todos" | ExpenseCategory; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "materiales", label: "Materiales" },
  { id: "mano_obra", label: "Mano de obra" },
  { id: "traslado", label: "Traslado" },
  { id: "herramientas", label: "Herramientas" },
  { id: "otros", label: "Otros" },
  { id: "garantia", label: "Arreglo en garantía" },
];

export default function GastosPage() {
  const router = useRouter();
  const { snapshot, openDrawer, deleteExpense, showToast } = useApp();
  const [catFilter, setCatFilter] = React.useState<"todos" | ExpenseCategory>(
    "todos"
  );
  const [projectFilter, setProjectFilter] = React.useState("todos");

  const projectMap = React.useMemo(
    () => new Map(snapshot.projects.map((p) => [p.id, p])),
    [snapshot.projects]
  );
  const clientMap = React.useMemo(
    () => new Map(snapshot.clients.map((c) => [c.id, c.fullName])),
    [snapshot.clients]
  );

  const list = React.useMemo(() => {
    return snapshot.expenses
      .filter((e) => (catFilter === "todos" ? true : e.category === catFilter))
      .filter((e) =>
        projectFilter === "todos" ? true : e.projectId === projectFilter
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [snapshot.expenses, catFilter, projectFilter]);

  const totalAmount = list.reduce((acc, e) => acc + e.amount, 0);

  return (
    <div>
      <PageHeader
        title="Gastos"
        actions={
          <Button variant="primary" onClick={() => openDrawer("expense")}>
            <Plus size={15} />
            Registrar gasto
          </Button>
        }
      />

      <Panel className="overflow-hidden">
        <div className="p-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5 overflow-x-auto">
            {CATEGORY_FILTERS.map((f) => {
              const active = catFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCatFilter(f.id)}
                  className={cn(
                    "h-8 px-2.5 rounded-md border text-xs whitespace-nowrap cursor-pointer transition-colors",
                    active
                      ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)] font-medium"
                      : "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:border-[var(--muted-foreground)]"
                  )}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <select
            aria-label="Filtrar por proyecto"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="h-9 px-2.5 rounded-md border border-[var(--border)] bg-[var(--background)] text-[13px] min-w-[210px] focus:outline-none focus:border-[var(--brand)]"
          >
            <option value="todos">Todos los proyectos</option>
            {snapshot.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        {list.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                  <th className="py-2.5 px-3.5 text-left">Fecha</th>
                  <th className="py-2.5 px-3.5 text-left">Detalle</th>
                  <th className="py-2.5 px-3.5 text-left">Proyecto</th>
                  <th className="py-2.5 px-3.5 text-left">Tipo</th>
                  <th className="py-2.5 px-3.5 text-right">Monto</th>
                  <th className="py-2.5 px-2 w-9" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {list.map((exp) => {
                  const proj = projectMap.get(exp.projectId);
                  const catMeta = EXPENSE_CATEGORY_META[exp.category];
                  const CatIcon = catMeta.icon;
                  return (
                    <tr
                      key={exp.id}
                      onClick={() =>
                        proj && router.push(`/proyectos/${proj.id}`)
                      }
                      className="text-[13px] cursor-pointer hover:bg-[var(--sidebar)] transition-colors"
                    >
                      <td className="py-2.5 px-3.5 text-[var(--muted-foreground)] whitespace-nowrap">
                        {formatShortDate(exp.date)}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div>{exp.detail}</div>
                        {exp.vendor && (
                          <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                            {exp.vendor}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div>{proj?.title ?? "—"}</div>
                        <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                          {proj ? clientMap.get(proj.clientId) ?? "" : ""}
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] whitespace-nowrap">
                          <CatIcon size={14} />
                          {catMeta.label}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-right tabular-nums">
                        {formatMoney(exp.amount)}
                      </td>
                      <td
                        className="py-2.5 px-2 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          aria-label="Eliminar gasto"
                          onClick={() => {
                            deleteExpense(exp.id);
                            showToast("Gasto eliminado");
                          }}
                          className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--card)] cursor-pointer"
                        >
                          <Trash size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-[var(--border)] text-[13px]">
                  <td colSpan={4} className="py-2.5 px-3.5 font-medium">
                    {list.length} {list.length === 1 ? "gasto" : "gastos"}
                  </td>
                  <td className="py-2.5 px-3.5 text-right tabular-nums font-semibold">
                    {formatMoney(totalAmount)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <EmptyState text="Sin gastos con estos filtros" />
        )}
      </Panel>
    </div>
  );
}
