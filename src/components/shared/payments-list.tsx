"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, PencilSimple, Trash, X } from "@/components/icons";
import { PAYMENT_METHOD_LABELS } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { MoneyInput } from "@/components/ui/money-input";
import { TextInput } from "@/components/ui/primitives";
import { Select } from "@/components/ui/select";
import { formatMoney, formatShortDate } from "@/domain/finance";
import type { Payment, PaymentMethod, Project } from "@/domain/types";
import type { PaymentInput } from "@/lib/validation";

const PAYMENT_METHODS: PaymentMethod[] = ["transferencia", "efectivo", "tarjeta"];

function InlinePaymentEditor({
  payment,
  onSave,
  onCancel,
}: {
  payment: Payment;
  onSave: (input: PaymentInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const [date, setDate] = React.useState(payment.date);
  const [method, setMethod] = React.useState<PaymentMethod>(payment.method);
  const [note, setNote] = React.useState(payment.note);
  const [amount, setAmount] = React.useState(payment.amount);
  const [saving, setSaving] = React.useState(false);

  const handleSave = async () => {
    if (amount <= 0) return;
    setSaving(true);
    try {
      await onSave({
        projectId: payment.projectId,
        amount,
        date,
        method,
        note: note.trim(),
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
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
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
        <div className="sm:col-span-3">
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            Medio
          </label>
          <Select
            compact
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </Select>
        </div>
        <div className="sm:col-span-3">
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            Monto
          </label>
          <MoneyInput size="sm" value={amount} onChange={setAmount} />
        </div>
        <div className="sm:col-span-3">
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            Nota
          </label>
          <TextInput
            autoFocus
            value={note}
            placeholder="Abono 50%, EP 1..."
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
            }}
            className="!h-8 text-xs"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-1.5">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          <X size={13} />
          Cancelar
        </Button>
        <Button
          variant="primary"
          size="sm"
          disabled={saving || amount <= 0}
          onClick={handleSave}
        >
          <Check size={13} />
          Guardar
        </Button>
      </div>
    </div>
  );
}

export function PaymentsList({
  payments,
  projects = [],
  showProject = false,
  emptyText = "Sin cobros registrados",
  onInlineUpdate,
  onEdit,
  onDelete,
}: {
  payments: Payment[];
  projects?: Project[];
  showProject?: boolean;
  emptyText?: string;
  onInlineUpdate?: (id: string, input: PaymentInput) => Promise<void> | void;
  onEdit?: (payment: Payment) => void;
  onDelete?: (payment: Payment) => void;
}) {
  const router = useRouter();
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const projectMap = React.useMemo(
    () => new Map(projects.map((p) => [p.id, p.title])),
    [projects]
  );

  const hasActions = Boolean(onInlineUpdate || onEdit || onDelete);

  const handleEditTrigger = (pay: Payment) => {
    if (onInlineUpdate) {
      setEditingId((curr) => (curr === pay.id ? null : pay.id));
    } else if (onEdit) {
      onEdit(pay);
    }
  };

  const columns: DataTableColumn<Payment>[] = [
    {
      id: "date",
      header: "Fecha",
      cellClassName: "text-[var(--muted-foreground)] whitespace-nowrap",
      cell: (pay) => formatShortDate(pay.date),
    },
    ...(showProject
      ? ([
          {
            id: "project",
            header: "Proyecto",
            cell: (pay: Payment) => projectMap.get(pay.projectId) ?? "—",
          },
        ] as DataTableColumn<Payment>[])
      : []),
    {
      id: "method",
      header: "Medio",
      cell: (pay) => PAYMENT_METHOD_LABELS[pay.method],
    },
    {
      id: "note",
      header: "Nota",
      cellClassName: "text-[var(--muted-foreground)]",
      cell: (pay) => pay.note || "—",
    },
    {
      id: "amount",
      header: "Monto",
      align: "right",
      cellClassName: "tabular-nums whitespace-nowrap",
      cell: (pay) => formatMoney(pay.amount),
    },
    ...(hasActions
      ? ([
          {
            id: "actions",
            header: "",
            align: "right",
            widthClass: "w-[74px]",
            cell: (pay: Payment) => (
              <div className="inline-flex items-center justify-end gap-0.5 sm:opacity-35 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                {onInlineUpdate || onEdit ? (
                  <button
                    type="button"
                    aria-label="Editar cobro"
                    title="Editar en línea"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditTrigger(pay);
                    }}
                    className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <PencilSimple size={14} />
                  </button>
                ) : null}
                {onDelete ? (
                  <button
                    type="button"
                    aria-label="Eliminar cobro"
                    title="Eliminar cobro"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(pay);
                    }}
                    className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <Trash size={14} />
                  </button>
                ) : null}
              </div>
            ),
          },
        ] as DataTableColumn<Payment>[])
      : []),
  ];

  return (
    <DataTable
      data={payments}
      columns={columns}
      keyExtractor={(p) => p.id}
      isRowEditing={(p) => p.id === editingId}
      renderEditingRow={(pay) =>
        onInlineUpdate ? (
          <InlinePaymentEditor
            payment={pay}
            onSave={async (input) => {
              await onInlineUpdate(pay.id, input);
              setEditingId(null);
            }}
            onCancel={() => setEditingId(null)}
          />
        ) : null
      }
      onRowClick={
        showProject
          ? (pay) => {
              if (projectMap.has(pay.projectId)) {
                router.push(`/proyectos/${pay.projectId}`);
              }
            }
          : undefined
      }
      emptyText={emptyText}
      renderMobileCard={(pay) => (
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[13px] font-medium truncate">
                {showProject
                  ? projectMap.get(pay.projectId) ?? "—"
                  : PAYMENT_METHOD_LABELS[pay.method]}
              </div>
              <div className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                {formatShortDate(pay.date)}
                {showProject ? ` · ${PAYMENT_METHOD_LABELS[pay.method]}` : ""}
                {pay.note ? ` · ${pay.note}` : ""}
              </div>
            </div>
            <span className="text-[13px] font-semibold tabular-nums shrink-0">
              {formatMoney(pay.amount)}
            </span>
          </div>
          {hasActions ? (
            <div className="flex justify-end gap-0.5 -mr-1.5">
              {onInlineUpdate || onEdit ? (
                <button
                  type="button"
                  aria-label="Editar cobro"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditTrigger(pay);
                  }}
                  className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <PencilSimple size={14} />
                </button>
              ) : null}
              {onDelete ? (
                <button
                  type="button"
                  aria-label="Eliminar cobro"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(pay);
                  }}
                  className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <Trash size={14} />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    />
  );
}
