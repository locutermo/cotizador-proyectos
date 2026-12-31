"use client";

import * as React from "react";
import { Plus } from "@/components/icons";
import { EXPENSE_CATEGORY_META } from "@/components/shared/domain-meta";
import { ExpensesList } from "@/components/shared/expenses-list";
import { Button } from "@/components/ui/button";
import { FilterChips, type FilterChipOption } from "@/components/ui/filter-chips";
import { PageHeader, Panel } from "@/components/ui/primitives";
import { Select } from "@/components/ui/select";
import { useApp } from "@/contexts/app-context";
import { formatMoney } from "@/domain/finance";
import type { Expense, ExpenseCategory } from "@/domain/types";

const CATEGORY_FILTERS: FilterChipOption<"todos" | ExpenseCategory>[] = [
  { value: "todos", label: "Todos" },
  { value: "materiales", label: EXPENSE_CATEGORY_META.materiales.label },
  { value: "mano_obra", label: EXPENSE_CATEGORY_META.mano_obra.label },
  { value: "traslado", label: EXPENSE_CATEGORY_META.traslado.label },
  { value: "herramientas", label: EXPENSE_CATEGORY_META.herramientas.label },
  { value: "otros", label: EXPENSE_CATEGORY_META.otros.label },
  { value: "garantia", label: EXPENSE_CATEGORY_META.garantia.label },
];

export default function GastosPage() {
  const {
    snapshot,
    openDrawer,
    updateExpense,
    deleteExpense,
    confirm,
    showToast,
  } = useApp();
  const [catFilter, setCatFilter] = React.useState<"todos" | ExpenseCategory>(
    "todos"
  );
  const [projectFilter, setProjectFilter] = React.useState("todos");

  const list = React.useMemo(() => {
    return snapshot.expenses
      .filter((e) => (catFilter === "todos" ? true : e.category === catFilter))
      .filter((e) =>
        projectFilter === "todos" ? true : e.projectId === projectFilter
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [snapshot.expenses, catFilter, projectFilter]);

  const handleDelete = async (exp: Expense) => {
    const ok = await confirm({
      title: "Eliminar gasto",
      description: `Se archivará "${exp.detail}" (${formatMoney(exp.amount)}). Podrás restaurarlo desde Configuración si lo necesitas.`,
      confirmLabel: "Eliminar",
      variant: "danger",
    });
    if (!ok) return;
    await deleteExpense(exp.id);
    showToast("Gasto eliminado");
  };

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
        <div className="p-3 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <FilterChips
            options={CATEGORY_FILTERS}
            value={catFilter}
            onChange={setCatFilter}
            className="flex-1 min-w-0"
          />

          <Select
            aria-label="Filtrar por proyecto"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="w-full sm:w-auto sm:min-w-[210px] shrink-0"
          >
            <option value="todos">Todos los proyectos</option>
            {snapshot.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </Select>
        </div>

        <ExpensesList
          expenses={list}
          projects={snapshot.projects}
          clients={snapshot.clients}
          showProject
          emptyText="Sin gastos con estos filtros"
          onInlineUpdate={async (id, input) => {
            await updateExpense(id, input);
            showToast("Gasto actualizado");
          }}
          onDelete={handleDelete}
        />
      </Panel>
    </div>
  );
}
