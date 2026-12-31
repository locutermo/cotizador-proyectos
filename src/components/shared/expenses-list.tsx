"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, PencilSimple, Trash, X } from "@/components/icons";
import { EXPENSE_CATEGORY_META } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { MoneyInput } from "@/components/ui/money-input";
import { TextInput } from "@/components/ui/primitives";
import { Select } from "@/components/ui/select";
import { formatMoney, formatShortDate } from "@/domain/finance";
import type { Client, Expense, ExpenseCategory, Project } from "@/domain/types";
import type { ExpenseInput } from "@/lib/validation";

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "materiales",
  "mano_obra",
  "traslado",
  "herramientas",
  "otros",
  "garantia",
];

function InlineExpenseEditor({
  expense,
  onSave,
  onCancel,
}: {
  expense: Expense;
  onSave: (input: ExpenseInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const [date, setDate] = React.useState(expense.date);
  const [category, setCategory] = React.useState<ExpenseCategory>(
    expense.category
  );
  const [detail, setDetail] = React.useState(expense.detail);
  const [vendor, setVendor] = React.useState(expense.vendor);
  const [amount, setAmount] = React.useState(expense.amount);
  const [saving, setSaving] = React.useState(false);

  const handleSave = async () => {
    const cleanDetail = detail.trim();
    if (!cleanDetail || amount <= 0) return;
    setSaving(true);
    try {
      await onSave({
        projectId: expense.projectId,
        workerId: expense.workerId ?? null,
        category,
        detail: cleanDetail,
        vendor: vendor.trim(),
        amount,
        date,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="p-3 bg-[var(--sidebar)]/65 border-y border-[var(--brand)]/35 space-y-2.5"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onCancel();
        }
      }}
    >
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="sm:col-span-3">
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            Fecha
          </label>
          <TextInput
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="!h-8 text-xs"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            Tipo
          </label>
          <Select
            compact
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
          >
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {EXPENSE_CATEGORY_META[cat].label}
              </option>
            ))}
          </Select>
        </div>
        <div className="sm:col-span-5">
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            Monto
          </label>
          <MoneyInput size="sm" value={amount} onChange={setAmount} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
        <div className="sm:col-span-6">
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            Detalle
          </label>
          <TextInput
            autoFocus
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
            }}
            className="!h-8 text-xs"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            Proveedor
          </label>
          <TextInput
            value={vendor}
            placeholder="Opcional"
            onChange={(e) => setVendor(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
            }}
            className="!h-8 text-xs"
          />
        </div>
        <div className="sm:col-span-3 flex items-center justify-end gap-1.5">
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <X size={13} />
            Cancelar
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={saving || !detail.trim() || amount <= 0}
            onClick={handleSave}
          >
            <Check size={13} />
            Guardar
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ExpensesList({
  expenses,
  projects = [],
  clients = [],
  showProject = false,
  footerLabel,
  footerAmount,
  emptyText = "Sin gastos registrados",
  onInlineUpdate,
  onEdit,
  onDelete,
}: {
  expenses: Expense[];
  projects?: Project[];
  clients?: Client[];
  showProject?: boolean;
  footerLabel?: string;
  footerAmount?: number;
  emptyText?: string;
  onInlineUpdate?: (id: string, input: ExpenseInput) => Promise<void> | void;
  onEdit?: (expense: Expense) => void;
  onDelete?: (expense: Expense) => void;
}) {
  const router = useRouter();
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const projectMap = React.useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );
  const clientMap = React.useMemo(
    () => new Map(clients.map((c) => [c.id, c.fullName])),
    [clients]
  );

  const computedTotal =
    footerAmount ?? expenses.reduce((acc, e) => acc + e.amount, 0);
  const resolvedFooterLabel =
    footerLabel ??
    `${expenses.length} ${expenses.length === 1 ? "gasto" : "gastos"}`;

  const hasActions = Boolean(onInlineUpdate || onEdit || onDelete);

  const handleEditTrigger = (exp: Expense) => {
    if (onInlineUpdate) {
      setEditingId((curr) => (curr === exp.id ? null : exp.id));
    } else if (onEdit) {
      onEdit(exp);
    }
  };

  const columns: DataTableColumn<Expense>[] = [
    {
      id: "date",
      header: "Fecha",
      cellClassName: "text-[var(--muted-foreground)] whitespace-nowrap",
      cell: (exp) => formatShortDate(exp.date),
      footer: <span className="font-medium">{resolvedFooterLabel}</span>,
    },
    {
      id: "detail",
      header: "Detalle",
      cell: (exp) => (
        <>
          <div>{exp.detail}</div>
          {exp.vendor ? (
            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
              {exp.vendor}
            </div>
          ) : null}
        </>
      ),
    },
    ...(showProject
      ? ([
          {
            id: "project",
            header: "Proyecto",
            cell: (exp: Expense) => {
              const proj = projectMap.get(exp.projectId);
              return (
                <>
                  <div>{proj?.title ?? "—"}</div>
                  <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                    {proj ? clientMap.get(proj.clientId) ?? "" : ""}
                  </div>
                </>
              );
            },
          },
        ] as DataTableColumn<Expense>[])
      : []),
    {
      id: "type",
      header: "Tipo",
      cell: (exp) => {
        const meta = EXPENSE_CATEGORY_META[exp.category];
        const CatIcon = meta.icon;
        return (
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] whitespace-nowrap">
            <CatIcon size={14} />
            {meta.label}
          </span>
        );
      },
    },
    {
      id: "amount",
      header: "Monto",
      align: "right",
      cellClassName: "tabular-nums whitespace-nowrap",
      cell: (exp) => (
        <span
          className={
            exp.category === "garantia" ? "text-[var(--muted-foreground)]" : ""
          }
        >
          {formatMoney(exp.amount)}
        </span>
      ),
      footer: (
        <span className="tabular-nums font-semibold">
          {formatMoney(computedTotal)}
        </span>
      ),
    },
    ...(hasActions
      ? ([
          {
            id: "actions",
            header: "",
            align: "right",
            widthClass: "w-[74px]",
            cell: (exp: Expense) => (
              <div className="inline-flex items-center justify-end gap-0.5 sm:opacity-35 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                {onInlineUpdate || onEdit ? (
                  <button
                    type="button"
                    aria-label="Editar gasto"
                    title="Editar en línea"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditTrigger(exp);
                    }}
                    className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <PencilSimple size={14} />
                  </button>
                ) : null}
                {onDelete ? (
                  <button
                    type="button"
                    aria-label="Eliminar gasto"
                    title="Eliminar gasto"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(exp);
                    }}
                    className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <Trash size={14} />
                  </button>
                ) : null}
              </div>
            ),
          },
        ] as DataTableColumn<Expense>[])
      : []),
  ];

  return (
    <DataTable
      data={expenses}
      columns={columns}
      keyExtractor={(e) => e.id}
      isRowEditing={(e) => e.id === editingId}
      renderEditingRow={(exp) =>
        onInlineUpdate ? (
          <InlineExpenseEditor
            expense={exp}
            onSave={async (input) => {
              await onInlineUpdate(exp.id, input);
              setEditingId(null);
            }}
            onCancel={() => setEditingId(null)}
          />
        ) : null
      }
      onRowClick={
        showProject
          ? (exp) => {
              if (projectMap.has(exp.projectId)) {
                router.push(`/proyectos/${exp.projectId}`);
              }
            }
          : undefined
      }
      emptyText={emptyText}
      mobileFooter={
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-medium">{resolvedFooterLabel}</span>
          <span className="tabular-nums font-semibold">
            {formatMoney(computedTotal)}
          </span>
        </div>
      }
      renderMobileCard={(exp) => {
        const meta = EXPENSE_CATEGORY_META[exp.category];
        const CatIcon = meta.icon;
        const proj = showProject ? projectMap.get(exp.projectId) : undefined;
        return (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[13px] font-medium">{exp.detail}</div>
                <div className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                  {formatShortDate(exp.date)}
                  {exp.vendor ? ` · ${exp.vendor}` : ""}
                  {proj ? ` · ${proj.title}` : ""}
                </div>
              </div>
              <span className="text-[13px] font-semibold tabular-nums shrink-0">
                {formatMoney(exp.amount)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                <CatIcon size={13} />
                {meta.label}
              </span>
              {hasActions ? (
                <div className="inline-flex items-center gap-0.5 -mr-1.5">
                  {onInlineUpdate || onEdit ? (
                    <button
                      type="button"
                      aria-label="Editar gasto"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditTrigger(exp);
                      }}
                      className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <PencilSimple size={14} />
                    </button>
                  ) : null}
                  {onDelete ? (
                    <button
                      type="button"
                      aria-label="Eliminar gasto"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(exp);
                      }}
                      className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <Trash size={14} />
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        );
      }}
    />
  );
}
