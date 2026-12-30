"use client";

import * as React from "react";
import { PAYMENT_METHOD_LABELS } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { MoneyInput } from "@/components/ui/money-input";
import { Field, SegmentedControl, TextInput } from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import { calculateProjectFinancials, formatMoney } from "@/domain/finance";
import type { PaymentMethod } from "@/domain/types";
import { todayIsoDate } from "@/lib/utils";
import { paymentInputSchema } from "@/lib/validation";

export function PaymentDrawer() {
  const { snapshot, drawer, closeDrawer, createPayment, showToast } = useApp();
  const isOpen = drawer?.type === "payment";

  const projectBalances = React.useMemo(() => {
    const map = new Map<string, { total: number; pending: number }>();
    for (const p of snapshot.projects) {
      const fin = calculateProjectFinancials(p, snapshot.expenses, snapshot.payments);
      map.set(p.id, { total: fin.totalCharged, pending: fin.pendingToCollect });
    }
    return map;
  }, [snapshot.projects, snapshot.expenses, snapshot.payments]);

  const computeInitialProjectId = () => {
    if (drawer?.projectId) return drawer.projectId;
    const sorted = [...snapshot.projects].sort(
      (a, b) =>
        (projectBalances.get(b.id)?.pending ?? 0) -
        (projectBalances.get(a.id)?.pending ?? 0)
    );
    return sorted[0]?.id ?? "";
  };

  const [projectId, setProjectId] = React.useState(computeInitialProjectId);
  const [amount, setAmount] = React.useState(
    () => projectBalances.get(computeInitialProjectId())?.pending ?? 0
  );
  const [method, setMethod] = React.useState<PaymentMethod>("transferencia");
  const [date, setDate] = React.useState(() => todayIsoDate());
  const [note, setNote] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  const currentBalance = projectBalances.get(projectId) ?? {
    total: 0,
    pending: 0,
  };
  const afterPending = Math.max(0, currentBalance.pending - (amount || 0));

  const handleProjectChange = (nextPid: string) => {
    setProjectId(nextPid);
    setAmount(projectBalances.get(nextPid)?.pending ?? 0);
  };

  const handleSave = async () => {
    const parsed = paymentInputSchema.safeParse({
      projectId,
      amount,
      method,
      date,
      note,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      await createPayment(parsed.data);
      closeDrawer();
      showToast(`Cobro de ${formatMoney(parsed.data.amount)} guardado`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={isOpen}
      title="Registrar cobro"
      onClose={closeDrawer}
      widthClass="max-w-[480px]"
      summary={
        <div>
          <div className="text-xs text-[var(--muted-foreground)]">
            Saldo después del cobro
          </div>
          <div className="text-[13px] tabular-nums font-semibold">
            {afterPending > 0 ? formatMoney(afterPending) : "Pagado"}
          </div>
        </div>
      }
      actions={
        <>
          <Button variant="ghost" onClick={closeDrawer}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={saving} onClick={handleSave}>
            Guardar cobro
          </Button>
        </>
      }
    >
      <Field id="pg-project" label="Proyecto" error={errors.projectId}>
        <select
          id="pg-project"
          value={projectId}
          onChange={(e) => handleProjectChange(e.target.value)}
          className="w-full h-9 px-2.5 rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-[13px] focus:outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-soft)]"
        >
          {snapshot.projects.map((p) => {
            const bal = projectBalances.get(p.id)?.pending ?? 0;
            return (
              <option key={p.id} value={p.id}>
                {p.title} · saldo {formatMoney(bal)}
              </option>
            );
          })}
        </select>
      </Field>

      <div>
        <Field id="pg-amount" label="Monto recibido" error={errors.amount}>
          <MoneyInput
            id="pg-amount"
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

        {currentBalance.pending > 0 ? (
          <div className="flex gap-1.5 mt-2 flex-wrap">
            <button
              type="button"
              onClick={() => setAmount(currentBalance.pending)}
              className="h-7 px-2.5 rounded-md border border-[var(--border)] bg-[var(--background)] text-xs hover:border-[var(--muted-foreground)] cursor-pointer tabular-nums"
            >
              Saldo completo · {formatMoney(currentBalance.pending)}
            </button>
            {currentBalance.pending > currentBalance.total / 2 && (
              <button
                type="button"
                onClick={() => setAmount(Math.round(currentBalance.total / 2))}
                className="h-7 px-2.5 rounded-md border border-[var(--border)] bg-[var(--background)] text-xs hover:border-[var(--muted-foreground)] cursor-pointer tabular-nums"
              >
                50% · {formatMoney(Math.round(currentBalance.total / 2))}
              </button>
            )}
          </div>
        ) : (
          <div className="text-xs text-[var(--muted-foreground)] mt-1.5">
            Este proyecto ya está pagado.
          </div>
        )}
      </div>

      <div>
        <div className="block text-xs font-medium mb-1.5">Medio de pago</div>
        <SegmentedControl
          value={method}
          onChange={setMethod}
          options={[
            { value: "transferencia", label: PAYMENT_METHOD_LABELS.transferencia },
            { value: "efectivo", label: PAYMENT_METHOD_LABELS.efectivo },
            { value: "tarjeta", label: PAYMENT_METHOD_LABELS.tarjeta },
          ]}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field id="pg-date" label="Fecha">
          <TextInput
            id="pg-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>

        <Field id="pg-note" label="Nota" optional>
          <TextInput
            id="pg-note"
            value={note}
            placeholder="Abono 50%"
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
      </div>
    </Drawer>
  );
}
