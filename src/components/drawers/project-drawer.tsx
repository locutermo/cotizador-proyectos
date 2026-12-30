"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "@/components/icons";
import { SERVICE_UNITS } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Drawer } from "@/components/ui/drawer";
import { MoneyInput } from "@/components/ui/money-input";
import { Field, TextInput } from "@/components/ui/primitives";
import { useApp, type PendingProjectDraft } from "@/contexts/app-context";
import { ALL_COMMUNES } from "@/domain/communes";
import {
  daysBetween,
  formatMoney,
  serviceEstimatedLabor,
  serviceSubtotal,
} from "@/domain/finance";
import { addDaysIsoDate, todayIsoDate } from "@/lib/utils";
import { projectInputSchema } from "@/lib/validation";

const COMMUNE_OPTIONS: ComboboxOption[] = ALL_COMMUNES.map((c) => ({
  id: c.id,
  label: c.label,
  sub: c.region,
}));

interface DraftServiceRow {
  rowKey: string;
  catalogId: string | null;
  name: string;
  qty: number;
  qtyInput: string;
  unit: string;
  unitPrice: number;
  workerUnitCost: number;
  note: string;
}

export function ProjectDrawer() {
  const router = useRouter();
  const {
    snapshot,
    drawer,
    closeDrawer,
    openDrawer,
    pendingProjectDraft,
    setPendingProjectDraft,
    createProject,
    createCatalogItem,
    showToast,
  } = useApp();

  const isOpen = drawer?.type === "project";

  const initialState = React.useMemo(() => {
    if (pendingProjectDraft) {
      return {
        clientId: pendingProjectDraft.clientId,
        title: pendingProjectDraft.title,
        address: pendingProjectDraft.address,
        commune: pendingProjectDraft.commune,
        startDate: pendingProjectDraft.startDate,
        estimatedEndDate: pendingProjectDraft.estimatedEndDate,
        reservePct: pendingProjectDraft.reservePct,
        advancePayment: pendingProjectDraft.advancePayment,
        services: pendingProjectDraft.services.map((s, idx) => ({
          rowKey: `restored-${idx}`,
          catalogId: s.catalogId,
          name: s.name,
          qty: s.qty,
          qtyInput: String(s.qty),
          unit: s.unit,
          unitPrice: s.unitPrice,
          workerUnitCost: s.workerUnitCost,
          note: s.note,
        })),
      };
    }

    const defaultClientId = drawer?.clientId || snapshot.clients[0]?.id || "";
    const sc = snapshot.clients.find((c) => c.id === defaultClientId);
    const isContractor = sc?.kind === "contratista";
    const firstCat = snapshot.catalog[0];
    const start = todayIsoDate();

    return {
      clientId: defaultClientId,
      title: "",
      address: isContractor ? "" : sc?.address ?? "",
      commune: isContractor ? "" : sc?.commune ?? "",
      startDate: start,
      estimatedEndDate: addDaysIsoDate(start, 4),
      reservePct: snapshot.settings.defaultReservePct,
      advancePayment: 0,
      services: [
        {
          rowKey: "row-0",
          catalogId: firstCat?.id ?? null,
          name: firstCat?.name ?? "",
          qty: 1,
          qtyInput: "1",
          unit: firstCat?.unit ?? "m²",
          unitPrice: firstCat?.referencePrice ?? 0,
          workerUnitCost: 0,
          note: "",
        },
      ],
    };
  }, [
    pendingProjectDraft,
    drawer?.clientId,
    snapshot.clients,
    snapshot.catalog,
    snapshot.settings.defaultReservePct,
  ]);

  const [clientId, setClientId] = React.useState(() => initialState.clientId);
  const [title, setTitle] = React.useState(() => initialState.title);
  const [address, setAddress] = React.useState(() => initialState.address);
  const [commune, setCommune] = React.useState(() => initialState.commune);
  const [startDate, setStartDate] = React.useState(() => initialState.startDate);
  const [estimatedEndDate, setEstimatedEndDate] = React.useState(
    () => initialState.estimatedEndDate
  );
  const [reservePct, setReservePct] = React.useState(
    () => initialState.reservePct
  );
  const [advancePayment, setAdvancePayment] = React.useState(
    () => initialState.advancePayment
  );
  const [services, setServices] = React.useState<DraftServiceRow[]>(
    () => initialState.services
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  const priceInputRefs = React.useRef<Record<string, HTMLInputElement | null>>({});

  // Clear restored stashed draft after mount
  React.useEffect(() => {
    if (pendingProjectDraft) {
      setPendingProjectDraft(null);
    }
  }, [pendingProjectDraft, setPendingProjectDraft]);

  const selectedClient = snapshot.clients.find((c) => c.id === clientId);

  const clientOptions = React.useMemo<ComboboxOption[]>(
    () =>
      snapshot.clients.map((c) => ({
        id: c.id,
        label: c.fullName,
        sub: c.kind === "contratista" ? "Contratista" : c.commune,
      })),
    [snapshot.clients]
  );

  const catalogOptions = React.useMemo<ComboboxOption[]>(
    () =>
      snapshot.catalog.map((c) => ({
        id: c.id,
        label: c.name,
        sub: c.referencePrice ? `${formatMoney(c.referencePrice)}/${c.unit}` : c.unit,
      })),
    [snapshot.catalog]
  );

  const total = services.reduce((acc, s) => acc + serviceSubtotal(s), 0);
  const laborEst = services.reduce((acc, s) => acc + serviceEstimatedLabor(s), 0);
  const reserve = Math.round(total * ((reservePct || 0) / 100));
  const estNet = total - laborEst - reserve;
  const days = daysBetween(startDate, estimatedEndDate);

  const stashDraftForClientCreation = (prefillName: string) => {
    const draft: PendingProjectDraft = {
      clientId,
      title,
      address,
      commune,
      startDate,
      estimatedEndDate,
      reservePct,
      advancePayment,
      services: services.map((s) => ({
        catalogId: s.catalogId,
        name: s.name,
        qty: s.qty,
        unit: s.unit,
        unitPrice: s.unitPrice,
        workerUnitCost: s.workerUnitCost,
        note: s.note,
      })),
    };
    setPendingProjectDraft(draft);
    openDrawer("client", {
      returnToProject: true,
      prefillClientName: prefillName,
    });
  };

  const handleSelectClient = (nextId: string) => {
    setClientId(nextId);
    const nextClient = snapshot.clients.find((c) => c.id === nextId);
    if (nextClient) {
      const isContractor = nextClient.kind === "contratista";
      setAddress(isContractor ? "" : nextClient.address);
      setCommune(isContractor ? "" : nextClient.commune);
    }
    setErrors((prev) => ({ ...prev, clientId: "" }));
  };

  const updateRow = (index: number, patch: Partial<DraftServiceRow>) => {
    setServices((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    );
  };

  const handleSelectCatalog = (index: number, catalogId: string) => {
    const cat = snapshot.catalog.find((c) => c.id === catalogId);
    if (!cat) return;
    setServices((prev) =>
      prev.map((row, idx) =>
        idx === index
          ? {
              ...row,
              catalogId: cat.id,
              name: cat.name,
              unit: cat.unit,
              unitPrice: cat.referencePrice,
              workerUnitCost: row.workerUnitCost > 0 ? cat.referenceWorkerCost : 0,
            }
          : row
      )
    );
  };

  const handleCreateService = async (index: number, name: string, unit: string) => {
    const created = await createCatalogItem({
      name,
      unit,
      referencePrice: 0,
      referenceWorkerCost: 0,
    });
    const rowKey = services[index]?.rowKey;
    updateRow(index, {
      catalogId: created.id,
      name: created.name,
      unit: created.unit,
      unitPrice: 0,
      workerUnitCost: 0,
    });
    showToast(`Servicio "${created.name}" agregado al catálogo`);
    if (rowKey) {
      window.setTimeout(() => priceInputRefs.current[rowKey]?.focus(), 30);
    }
  };

  const handleAddRow = () => {
    const usedIds = new Set(services.map((s) => s.catalogId));
    const nextCat =
      snapshot.catalog.find((c) => !usedIds.has(c.id)) ?? snapshot.catalog[0];
    setServices((prev) => [
      ...prev,
      {
        rowKey: `row-${prev.length}-${Date.now()}`,
        catalogId: nextCat?.id ?? null,
        name: nextCat?.name ?? "",
        qty: 1,
        qtyInput: "1",
        unit: nextCat?.unit ?? "unid",
        unitPrice: nextCat?.referencePrice ?? 0,
        workerUnitCost: 0,
        note: "",
      },
    ]);
  };

  const handleRemoveRow = (index: number) => {
    setServices((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = async () => {
    const parsed = projectInputSchema.safeParse({
      clientId,
      title,
      address,
      commune,
      startDate,
      estimatedEndDate,
      reservePct,
      advancePayment,
      notes: "",
      services: services.map((s) => ({
        catalogId: s.catalogId,
        name: s.name,
        qty: s.qty,
        unit: s.unit,
        unitPrice: s.unitPrice,
        workerUnitCost: s.workerUnitCost,
        note: s.note,
      })),
    });

    if (!parsed.success || total <= 0) {
      const nextErrors: Record<string, string> = {};
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "");
          if (key && !nextErrors[key]) nextErrors[key] = issue.message;
        }
      }
      if (total <= 0) {
        nextErrors.total = "Ingresa un cobro mayor a $0 en al menos un servicio";
      }
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const { project } = await createProject(parsed.data);
      closeDrawer();
      showToast(`Proyecto ${project.code} creado`);
      router.push(`/proyectos/${project.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={isOpen}
      title="Nuevo proyecto"
      onClose={closeDrawer}
      widthClass="max-w-[700px]"
      summary={
        <div className="flex items-baseline gap-4 flex-wrap">
          <div>
            <div className="text-xs text-[var(--muted-foreground)]">Total</div>
            <div className="text-base font-semibold tabular-nums">
              {formatMoney(total)}
            </div>
          </div>
          {laborEst > 0 && (
            <div className="hidden sm:block">
              <div className="text-xs text-[var(--muted-foreground)]">
                Maestro est.
              </div>
              <div className="text-[13px] tabular-nums">
                {formatMoney(laborEst)}
              </div>
            </div>
          )}
          <div className="hidden sm:block">
            <div className="text-xs text-[var(--muted-foreground)]">Reserva</div>
            <div className="text-[13px] tabular-nums">{formatMoney(reserve)}</div>
          </div>
          <div className="hidden sm:block">
            <div className="text-xs text-[var(--muted-foreground)]">
              {laborEst > 0 ? "Te quedaría" : "Saldo"}
            </div>
            <div
              className="text-[13px] tabular-nums font-medium"
              style={laborEst > 0 ? { color: "var(--success)" } : undefined}
            >
              {formatMoney(
                laborEst > 0 ? estNet : Math.max(0, total - (advancePayment || 0))
              )}
            </div>
          </div>
        </div>
      }
      actions={
        <>
          <Button variant="ghost" onClick={closeDrawer}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={saving} onClick={handleSave}>
            Crear proyecto
          </Button>
        </>
      }
    >
      {/* Cliente */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-[var(--muted-foreground)]">
          Cliente
        </div>
        <Combobox
          id="pj-client"
          value={clientId}
          displayValue={selectedClient?.fullName ?? ""}
          options={clientOptions}
          placeholder="Buscar o registrar cliente..."
          creatable
          createPrefix="Nuevo cliente"
          invalid={Boolean(errors.clientId)}
          onSelect={(opt) => handleSelectClient(opt.id)}
          onCreate={(name) => stashDraftForClientCreation(name)}
        />
        {selectedClient && (
          <div className="text-xs text-[var(--muted-foreground)]">
            {selectedClient.phone}
            {selectedClient.email ? ` · ${selectedClient.email}` : ""}
          </div>
        )}
      </div>

      {/* Obra */}
      <div className="space-y-3 pt-5 border-t border-[var(--border)]">
        <div className="text-xs font-semibold text-[var(--muted-foreground)]">
          Obra
        </div>

        <Field id="pj-title" label="Nombre de la obra" error={errors.title}>
          <TextInput
            id="pj-title"
            autoFocus
            value={title}
            invalid={Boolean(errors.title)}
            placeholder="Remodelación dormitorio principal"
            onChange={(e) => {
              setTitle(e.target.value);
              setErrors((prev) => ({ ...prev, title: "" }));
            }}
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <Field id="pj-address" label="Dirección">
              <TextInput
                id="pj-address"
                value={address}
                placeholder="Dirección donde se hará el trabajo"
                onChange={(e) => setAddress(e.target.value)}
              />
            </Field>
          </div>
          <Field id="pj-commune" label="Comuna">
            <Combobox
              id="pj-commune"
              value={commune}
              displayValue={commune}
              options={COMMUNE_OPTIONS}
              placeholder="Buscar comuna..."
              onSelect={(opt) => setCommune(opt.id)}
              onClear={() => setCommune("")}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field id="pj-start" label="Inicio">
            <TextInput
              id="pj-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </Field>
          <Field
            id="pj-end"
            label="Término estimado"
            hint={days > 0 ? `${days} ${days === 1 ? "día" : "días"}` : "Revisa las fechas"}
          >
            <TextInput
              id="pj-end"
              type="date"
              value={estimatedEndDate}
              onChange={(e) => setEstimatedEndDate(e.target.value)}
            />
          </Field>
        </div>
      </div>

      {/* Servicios */}
      <div className="space-y-3 pt-5 border-t border-[var(--border)]">
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <span className="text-xs font-semibold text-[var(--muted-foreground)]">
            Servicios
          </span>
          <span className="text-xs text-[var(--muted-foreground)]">
            Escribe para buscar o crear uno nuevo
          </span>
        </div>

        <div className="hidden sm:grid grid-cols-12 gap-2 text-xs text-[var(--muted-foreground)] px-3">
          <div className="col-span-4">Servicio</div>
          <div className="col-span-2">Cantidad</div>
          <div className="col-span-3">Cobro unit.</div>
          <div className="col-span-2 text-right">Subtotal</div>
        </div>

        {services.map((row, idx) => {
          const cat = row.catalogId
            ? snapshot.catalog.find((c) => c.id === row.catalogId)
            : undefined;
          const diffRef = Boolean(
            cat && cat.referencePrice > 0 && row.unitPrice !== cat.referencePrice
          );

          return (
            <div
              key={row.rowKey}
              className="rounded-md border border-[var(--border)] p-3 space-y-2.5"
            >
              <div className="grid grid-cols-12 gap-2 items-start">
                <div className="col-span-12 sm:col-span-4">
                  <label className="block sm:hidden text-xs font-medium mb-1.5">
                    Servicio
                  </label>
                  <Combobox
                    id={`svc-cb-${idx}`}
                    value={row.catalogId ?? ""}
                    displayValue={row.name}
                    options={catalogOptions}
                    placeholder="Buscar o crear servicio..."
                    creatable
                    createPrefix="Crear servicio"
                    unitOptions={SERVICE_UNITS}
                    defaultUnit="m²"
                    onSelect={(opt) => handleSelectCatalog(idx, opt.id)}
                    onCreate={(name, unit) => handleCreateService(idx, name, unit)}
                  />
                </div>

                <div className="col-span-4 sm:col-span-2">
                  <label className="block sm:hidden text-xs font-medium mb-1.5">
                    Cantidad
                  </label>
                  <div className="relative">
                    <TextInput
                      inputMode="decimal"
                      aria-label="Cantidad"
                      value={row.qtyInput}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const numVal =
                          parseFloat(raw.replace(/\./g, "").replace(",", ".")) || 0;
                        updateRow(idx, { qtyInput: raw, qty: numVal });
                      }}
                      className="tabular-nums pr-11"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)]">
                      {row.unit}
                    </span>
                  </div>
                </div>

                <div className="col-span-4 sm:col-span-3">
                  <label className="block sm:hidden text-xs font-medium mb-1.5">
                    Cobro unit.
                  </label>
                  <MoneyInput
                    ref={(el) => {
                      priceInputRefs.current[row.rowKey] = el;
                    }}
                    value={row.unitPrice}
                    ariaLabel="Cobro unitario"
                    invalid={Boolean(errors.total) && idx === 0}
                    onChange={(amt) => {
                      updateRow(idx, { unitPrice: amt });
                      setErrors((prev) => ({ ...prev, total: "" }));
                    }}
                  />
                  {diffRef && cat && (
                    <div className="text-xs text-[var(--muted-foreground)] mt-1">
                      Ref. {formatMoney(cat.referencePrice)} ·{" "}
                      <button
                        type="button"
                        onClick={() =>
                          updateRow(idx, { unitPrice: cat.referencePrice })
                        }
                        className="underline hover:text-[var(--foreground)] cursor-pointer"
                      >
                        usar
                      </button>
                    </div>
                  )}
                </div>

                <div className="col-span-3 sm:col-span-2">
                  <label className="block sm:hidden text-xs font-medium mb-1.5 text-right">
                    Subtotal
                  </label>
                  <div className="h-9 flex items-center justify-end tabular-nums text-[13px] font-medium">
                    {formatMoney(serviceSubtotal(row))}
                  </div>
                </div>

                <div className="col-span-1 h-9 flex items-center justify-end">
                  {services.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(idx)}
                      aria-label="Quitar servicio"
                      className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--sidebar)] hover:text-[var(--foreground)] cursor-pointer"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-5">
                  <MoneyInput
                    value={row.workerUnitCost}
                    ariaLabel="Pago maestro por unidad"
                    placeholder={`Pago maestro / ${row.unit} (opcional)`}
                    onChange={(amt) => updateRow(idx, { workerUnitCost: amt })}
                  />
                  {cat && cat.referenceWorkerCost > 0 && row.workerUnitCost === 0 ? (
                    <div className="text-xs text-[var(--muted-foreground)] mt-1">
                      Si subcontratas ·{" "}
                      <button
                        type="button"
                        onClick={() =>
                          updateRow(idx, {
                            workerUnitCost: cat.referenceWorkerCost,
                          })
                        }
                        className="underline hover:text-[var(--foreground)] cursor-pointer"
                      >
                        usar ref. {formatMoney(cat.referenceWorkerCost)}/{row.unit}
                      </button>
                    </div>
                  ) : row.workerUnitCost > 0 ? (
                    <div className="text-xs text-[var(--muted-foreground)] mt-1 tabular-nums">
                      Pago maestro: {formatMoney(serviceEstimatedLabor(row))}
                    </div>
                  ) : null}
                </div>

                <div className="sm:col-span-7">
                  <TextInput
                    placeholder="Indicaciones para el maestro (opcional)"
                    value={row.note}
                    onChange={(e) => updateRow(idx, { note: e.target.value })}
                  />
                </div>
              </div>
            </div>
          );
        })}

        {errors.total && (
          <div className="text-xs text-[var(--error)]">{errors.total}</div>
        )}

        <Button variant="outline" size="sm" onClick={handleAddRow}>
          <Plus size={14} />
          Agregar servicio
        </Button>
      </div>

      {/* Cobro */}
      <div className="space-y-3 pt-5 border-t border-[var(--border)]">
        <div className="text-xs font-semibold text-[var(--muted-foreground)]">
          Cobro
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field id="pj-reserve" label="Reserva para arreglos">
            <div className="relative">
              <TextInput
                id="pj-reserve"
                type="number"
                min={0}
                max={50}
                value={reservePct}
                onChange={(e) => setReservePct(Number(e.target.value) || 0)}
                className="tabular-nums pr-8"
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)]">
                %
              </span>
            </div>
          </Field>

          <Field id="pj-advance" label="Abono recibido" optional>
            <MoneyInput
              id="pj-advance"
              value={advancePayment}
              onChange={setAdvancePayment}
            />
          </Field>
        </div>
      </div>
    </Drawer>
  );
}
