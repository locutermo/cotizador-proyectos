"use client";

import * as React from "react";
import { EXPENSE_CATEGORY_META } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { FilterChips } from "@/components/ui/filter-chips";
import { MoneyInput } from "@/components/ui/money-input";
import { Field, TextInput } from "@/components/ui/primitives";
import { Select } from "@/components/ui/select";
import { useApp } from "@/contexts/app-context";
import {
  calculateProjectFinancials,
  calculateWarrantyFund,
  formatMoney,
} from "@/domain/finance";
import type { ExpenseCategory } from "@/domain/types";
import { todayIsoDate } from "@/lib/utils";
import { expenseInputSchema, extractFieldErrors } from "@/lib/validation";

const CATEGORY_OPTIONS = (
  [
    "materiales",
    "mano_obra",
    "traslado",
    "herramientas",
    "otros",
    "garantia",
  ] as ExpenseCategory[]
).map((cat) => ({
  value: cat,
  label: EXPENSE_CATEGORY_META[cat].label,
  icon: EXPENSE_CATEGORY_META[cat].icon,
}));

export function ExpenseDrawer() {
  const {
    snapshot,
    drawer,
    closeDrawer,
    createExpense,
    updateExpense,
    showToast,
  } = useApp();
  const isOpen = drawer?.type === "expense";

  const editingExpense = drawer?.editId
    ? snapshot.expenses.find((e) => e.id === drawer.editId)
    : undefined;
  const isEditing = Boolean(editingExpense);

  const [projectId, setProjectId] = React.useState(
    () =>
      editingExpense?.projectId ||
      drawer?.projectId ||
      snapshot.projects.find((p) => p.status === "en_curso")?.id ||
      snapshot.projects[0]?.id ||
      ""
  );
  const [category, setCategory] = React.useState<ExpenseCategory>(
    () => editingExpense?.category ?? drawer?.expenseCategory ?? "materiales"
  );
  const [amount, setAmount] = React.useState(() => editingExpense?.amount ?? 0);
  const [detail, setDetail] = React.useState(() => editingExpense?.detail ?? "");
  const [vendor, setVendor] = React.useState(() => editingExpense?.vendor ?? "");
  const [date, setDate] = React.useState(
    () => editingExpense?.date ?? todayIsoDate()
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  const baseExpenses = React.useMemo(
    () =>
      editingExpense
        ? snapshot.expenses.filter((e) => e.id !== editingExpense.id)
        : snapshot.expenses,
    [snapshot.expenses, editingExpense]
  );

  const selectedProject = snapshot.projects.find((p) => p.id === projectId);
  const projectFin = selectedProject
    ? calculateProjectFinancials(selectedProject, baseExpenses, snapshot.payments)
    : null;
  const warrantyFund = calculateWarrantyFund(
    snapshot.projects,
    baseExpenses,
    snapshot.payments
  );

  const isWarranty = category === "garantia";
  const beforeValue = isWarranty
    ? warrantyFund.available
    : projectFin?.netProfit ?? 0;
  const afterValue = beforeValue - (amount || 0);

  const clientMap = React.useMemo(
    () => new Map(snapshot.clients.map((c) => [c.id, c.fullName])),
    [snapshot.clients]
  );

  const handleSave = async () => {
    const parsed = expenseInputSchema.safeParse({
      projectId,
      category,
      amount,
      detail,
      vendor,
      date,
    });

    if (!parsed.success) {
      setErrors(extractFieldErrors(parsed.error));
      return;
    }

    setSaving(true);
    try {
      if (editingExpense) {
        await updateExpense(editingExpense.id, parsed.data);
        closeDrawer();
        showToast("Gasto actualizado");
      } else {
        await createExpense(parsed.data);
        closeDrawer();
        showToast(`Gasto de ${formatMoney(parsed.data.amount)} guardado`);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={isOpen}
      title={isEditing ? "Editar gasto" : "Registrar gasto"}
      onClose={closeDrawer}
      widthClass="max-w-[480px]"
      summary={
        <div>
          <div className="text-xs text-[var(--muted-foreground)]">
            {isWarranty ? "Fondo disponible" : "Te queda en el proyecto"}
          </div>
          <div className="text-[13px] tabular-nums">
            <span className="text-[var(--muted-foreground)]">
              {formatMoney(beforeValue)}
            </span>{" "}
            →{" "}
            <span className="font-semibold">{formatMoney(afterValue)}</span>
          </div>
        </div>
      }
      actions={
        <>
          <Button variant="ghost" onClick={closeDrawer}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={saving} onClick={handleSave}>
            {isEditing ? "Guardar cambios" : "Guardar gasto"}
          </Button>
        </>
      }
    >
      <Field id="ex-project" label="Proyecto" error={errors.projectId}>
        <Select
          id="ex-project"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
        >
          {snapshot.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title} · {clientMap.get(p.clientId) ?? ""}
            </option>
          ))}
        </Select>
      </Field>

      <div>
        <div className="block text-xs font-medium mb-1.5">Tipo</div>
        <FilterChips
          layout="grid"
          value={category}
          onChange={setCategory}
          options={CATEGORY_OPTIONS}
        />
        {isWarranty && (
          <div className="text-xs text-[var(--muted-foreground)] mt-1.5">
            Se descuenta del fondo para arreglos, no de la ganancia del proyecto.
          </div>
        )}
      </div>

      <Field id="ex-amount" label="Monto" error={errors.amount}>
        <MoneyInput
          id="ex-amount"
          autoFocus
          size="lg"
          value={amount}
          invalid={Boolean(errors.amount)}
          onChange={(amt) => {
            setAmount(amt);
            setErrors((prev) => ({ ...prev, amount: "" }));
          }}
        />
      </Field>

      <Field id="ex-detail" label="Detalle" error={errors.detail}>
        <TextInput
          id="ex-detail"
          value={detail}
          invalid={Boolean(errors.detail)}
          placeholder="Adhesivo de montaje y tornillos"
          onChange={(e) => {
            setDetail(e.target.value);
            setErrors((prev) => ({ ...prev, detail: "" }));
          }}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field id="ex-vendor" label="Proveedor" optional>
          <TextInput
            id="ex-vendor"
            value={vendor}
            placeholder="Sodimac"
            onChange={(e) => setVendor(e.target.value)}
          />
        </Field>

        <Field id="ex-date" label="Fecha">
          <TextInput
            id="ex-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
      </div>
    </Drawer>
  );
}
