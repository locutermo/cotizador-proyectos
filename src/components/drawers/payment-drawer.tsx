"use client";

import * as React from "react";
import { PAYMENT_METHOD_LABELS } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { MoneyInput } from "@/components/ui/money-input";
import { Field, SegmentedControl, TextInput } from "@/components/ui/primitives";
import { Select } from "@/components/ui/select";
import { useApp } from "@/contexts/app-context";
import {
  calculateProjectEpSummary,
  calculateProjectFinancials,
  formatMoney,
} from "@/domain/finance";
import type { PaymentMethod, ProjectEp } from "@/domain/types";
import { normalizeText, todayIsoDate } from "@/lib/utils";
import { extractFieldErrors, paymentInputSchema } from "@/lib/validation";

function isEpPaidByNote(ep: ProjectEp, notes: string[]): boolean {
  const target = normalizeText(ep.label);
  const compact = target.replace(/\s+/g, "");
  const rx = new RegExp(`(^|[^a-z0-9])${target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`);
  const rxCompact = new RegExp(`(^|[^a-z0-9])${compact.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`);
  return notes.some((n) => {
    const norm = normalizeText(n);
    return rx.test(norm) || rxCompact.test(norm.replace(/\s+/g, ""));
  });
}

export function PaymentDrawer() {
  const {
    snapshot,
    drawer,
    closeDrawer,
    createPayment,
    updatePayment,
    showToast,
  } = useApp();
  const isOpen = drawer?.type === "payment";

  const editingPayment = drawer?.editId
    ? snapshot.payments.find((p) => p.id === drawer.editId)
    : undefined;
  const isEditing = Boolean(editingPayment);

  const basePayments = React.useMemo(
    () =>
      editingPayment
        ? snapshot.payments.filter((p) => p.id !== editingPayment.id)
        : snapshot.payments,
    [snapshot.payments, editingPayment]
  );

  const projectBalances = React.useMemo(() => {
    const map = new Map<
      string,
      {
        total: number;
        pending: number;
        isEp: boolean;
        executedPending: number;
        unpaidEps: { ep: ProjectEp; amount: number }[];
      }
    >();
    for (const p of snapshot.projects) {
      const fin = calculateProjectFinancials(p, snapshot.expenses, basePayments);
      const isEp = p.projectType === "subcontrato";
      if (isEp) {
        const epSum = calculateProjectEpSummary(p);
        const notes = basePayments
          .filter((pay) => pay.projectId === p.id)
          .map((pay) => pay.note);
        const unpaidEps = (p.eps ?? [])
          .map((ep) => ({ ep, amount: epSum.epTotals[ep.id] ?? 0 }))
          .filter((x) => x.amount > 0 && !isEpPaidByNote(x.ep, notes));
        const executedPending = Math.max(0, epSum.totalExecuted - fin.paidByClient);
        map.set(p.id, {
          total: fin.totalCharged,
          pending: fin.pendingToCollect,
          isEp: true,
          executedPending,
          unpaidEps,
        });
      } else {
        map.set(p.id, {
          total: fin.totalCharged,
          pending: fin.pendingToCollect,
          isEp: false,
          executedPending: fin.pendingToCollect,
          unpaidEps: [],
        });
      }
    }
    return map;
  }, [snapshot.projects, snapshot.expenses, basePayments]);

  const computeInitialProjectId = () => {
    if (editingPayment) return editingPayment.projectId;
    if (drawer?.projectId) return drawer.projectId;
    const sorted = [...snapshot.projects].sort(
      (a, b) =>
        (projectBalances.get(b.id)?.executedPending ?? 0) -
        (projectBalances.get(a.id)?.executedPending ?? 0)
    );
    return sorted[0]?.id ?? "";
  };

  const initialProjectId = computeInitialProjectId();
  const initialBal = projectBalances.get(initialProjectId);

  const computeSuggestedAmount = (bal?: {
    pending: number;
    isEp: boolean;
    executedPending: number;
    unpaidEps: { ep: ProjectEp; amount: number }[];
  }) => {
    if (!bal) return 0;
    if (bal.isEp) {
      if (bal.unpaidEps.length === 1) return bal.unpaidEps[0].amount;
      return bal.executedPending > 0 ? bal.executedPending : bal.pending;
    }
    return bal.pending;
  };

  const [projectId, setProjectId] = React.useState(initialProjectId);
  const [amount, setAmount] = React.useState(
    () =>
      editingPayment?.amount ??
      (drawer?.prefillAmount !== undefined
        ? drawer.prefillAmount
        : computeSuggestedAmount(initialBal))
  );
  const [method, setMethod] = React.useState<PaymentMethod>(
    () => editingPayment?.method ?? "transferencia"
  );
  const [date, setDate] = React.useState(
    () => editingPayment?.date ?? todayIsoDate()
  );
  const [note, setNote] = React.useState(
    () =>
      editingPayment?.note ??
      drawer?.prefillNote ??
      (initialBal?.isEp && initialBal.unpaidEps.length === 1
        ? initialBal.unpaidEps[0].ep.label
        : "")
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  const currentBalance = projectBalances.get(projectId) ?? {
    total: 0,
    pending: 0,
    isEp: false,
    executedPending: 0,
    unpaidEps: [],
  };
  const referenceBalance = currentBalance.isEp
    ? currentBalance.executedPending
    : currentBalance.pending;
  const afterPending = Math.max(0, referenceBalance - (amount || 0));

  const handleProjectChange = (nextPid: string) => {
    setProjectId(nextPid);
    if (!isEditing) {
      const bal = projectBalances.get(nextPid);
      setAmount(computeSuggestedAmount(bal));
      if (bal?.isEp && bal.unpaidEps.length === 1) {
        setNote(bal.unpaidEps[0].ep.label);
      } else {
        setNote("");
      }
    }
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
      setErrors(extractFieldErrors(parsed.error));
      return;
    }

    setSaving(true);
    try {
      if (editingPayment) {
        await updatePayment(editingPayment.id, parsed.data);
        closeDrawer();
        showToast("Cobro actualizado");
      } else {
        await createPayment(parsed.data);
        closeDrawer();
        showToast(`Cobro de ${formatMoney(parsed.data.amount)} guardado`);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={isOpen}
      title={isEditing ? "Editar cobro" : "Registrar cobro"}
      onClose={closeDrawer}
      widthClass="max-w-[480px]"
      summary={
        <div>
          <div className="text-xs text-[var(--muted-foreground)]">
            {currentBalance.isEp
              ? "Saldo de EPs ejecutados después del cobro"
              : "Saldo después del cobro"}
          </div>
          <div className="text-[13px] tabular-nums font-semibold">
            {afterPending > 0 ? formatMoney(afterPending) : "Al día"}
          </div>
        </div>
      }
      actions={
        <>
          <Button variant="ghost" onClick={closeDrawer}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={saving} onClick={handleSave}>
            {isEditing ? "Guardar cambios" : "Guardar cobro"}
          </Button>
        </>
      }
    >
      <Field id="pg-project" label="Proyecto" error={errors.projectId}>
        <Select
          id="pg-project"
          value={projectId}
          onChange={(e) => handleProjectChange(e.target.value)}
        >
          {snapshot.projects.map((p) => {
            const bal = projectBalances.get(p.id);
            const shown = bal?.isEp ? bal.executedPending : bal?.pending ?? 0;
            return (
              <option key={p.id} value={p.id}>
                {p.title} · {bal?.isEp ? "EPs por cobrar" : "saldo"}{" "}
                {formatMoney(shown)}
              </option>
            );
          })}
        </Select>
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

        {currentBalance.isEp ? (
          currentBalance.unpaidEps.length > 0 ||
          currentBalance.executedPending > 0 ? (
            <div className="flex gap-1.5 mt-2 flex-wrap">
              {currentBalance.unpaidEps.map(({ ep, amount: epAmt }) => (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => {
                    setAmount(epAmt);
                    setNote(ep.label);
                  }}
                  className="h-7 px-2.5 rounded-md border border-[var(--input-border)] bg-[var(--input-bg)] text-xs hover:bg-[var(--surface-hover)] hover:border-[var(--muted-foreground)] cursor-pointer tabular-nums"
                >
                  {ep.label} · {formatMoney(epAmt)}
                </button>
              ))}
              {currentBalance.executedPending > 0 &&
              currentBalance.unpaidEps.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setAmount(currentBalance.executedPending);
                    setNote("EPs acumulados");
                  }}
                  className="h-7 px-2.5 rounded-md border border-[var(--brand)]/50 bg-[var(--brand-soft)] text-xs font-medium hover:bg-[var(--brand-soft)] cursor-pointer tabular-nums"
                >
                  Todos los EPs · {formatMoney(currentBalance.executedPending)}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="text-xs text-[var(--muted-foreground)] mt-1.5">
              Los EPs ejecutados hasta hoy ya están al día.
            </div>
          )
        ) : currentBalance.pending > 0 ? (
          <div className="flex gap-1.5 mt-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setAmount(currentBalance.pending);
                if (!note) setNote("Saldo final");
              }}
              className="h-7 px-2.5 rounded-md border border-[var(--input-border)] bg-[var(--input-bg)] text-xs hover:bg-[var(--surface-hover)] hover:border-[var(--muted-foreground)] cursor-pointer tabular-nums"
            >
              Saldo completo · {formatMoney(currentBalance.pending)}
            </button>
            {currentBalance.pending > currentBalance.total / 2 && (
              <button
                type="button"
                onClick={() => {
                  setAmount(Math.round(currentBalance.total / 2));
                  setNote("Abono 50% al inicio");
                }}
                className="h-7 px-2.5 rounded-md border border-[var(--input-border)] bg-[var(--input-bg)] text-xs hover:bg-[var(--surface-hover)] hover:border-[var(--muted-foreground)] cursor-pointer tabular-nums"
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
            placeholder={currentBalance.isEp ? "EP 1" : "Abono 50%"}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
      </div>
    </Drawer>
  );
}
