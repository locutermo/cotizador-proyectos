"use client";

import * as React from "react";
import { SERVICE_UNITS } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Drawer } from "@/components/ui/drawer";
import { MoneyInput } from "@/components/ui/money-input";
import { Field, TextInput } from "@/components/ui/primitives";
import { Select } from "@/components/ui/select";
import { useApp } from "@/contexts/app-context";
import {
  formatMoney,
  serviceEstimatedLabor,
  serviceSubtotal,
} from "@/domain/finance";
import { extractFieldErrors, projectServiceInputSchema } from "@/lib/validation";

export function ServiceDrawer() {
  const {
    snapshot,
    drawer,
    closeDrawer,
    createCatalogItem,
    addProjectService,
    updateProjectService,
    showToast,
  } = useApp();

  const isOpen = drawer?.type === "service";
  const projectId = drawer?.projectId ?? "";
  const project = snapshot.projects.find((p) => p.id === projectId);
  const editingService =
    project && drawer?.editId
      ? project.services.find((s) => s.id === drawer.editId)
      : undefined;
  const isEditing = Boolean(editingService);

  const defaultCat = snapshot.catalog[0];

  const [catalogId, setCatalogId] = React.useState<string | null>(
    () => editingService?.catalogId ?? (isEditing ? null : defaultCat?.id ?? null)
  );
  const [name, setName] = React.useState(
    () => editingService?.name ?? (isEditing ? "" : defaultCat?.name ?? "")
  );
  const [qty, setQty] = React.useState(() => editingService?.qty ?? 1);
  const [qtyInput, setQtyInput] = React.useState(() =>
    String(editingService?.qty ?? 1)
  );
  const [unit, setUnit] = React.useState(
    () => editingService?.unit ?? defaultCat?.unit ?? "m²"
  );
  const [unitPrice, setUnitPrice] = React.useState(
    () => editingService?.unitPrice ?? (isEditing ? 0 : defaultCat?.referencePrice ?? 0)
  );
  const [workerUnitCost, setWorkerUnitCost] = React.useState(
    () => editingService?.workerUnitCost ?? 0
  );
  const [note, setNote] = React.useState(() => editingService?.note ?? "");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  const priceInputRef = React.useRef<HTMLInputElement>(null);

  const catalogOptions = React.useMemo<ComboboxOption[]>(
    () =>
      snapshot.catalog.map((c) => ({
        id: c.id,
        label: c.name,
        sub: c.referencePrice ? `${formatMoney(c.referencePrice)}/${c.unit}` : c.unit,
      })),
    [snapshot.catalog]
  );

  const selectedCatalog = catalogId
    ? snapshot.catalog.find((c) => c.id === catalogId)
    : undefined;
  const diffRef = Boolean(
    selectedCatalog &&
      selectedCatalog.referencePrice > 0 &&
      unitPrice !== selectedCatalog.referencePrice
  );

  const subtotal = serviceSubtotal({ qty, unitPrice });
  const laborTotal = serviceEstimatedLabor({ qty, workerUnitCost });

  const handleSelectCatalog = (nextCatId: string) => {
    const cat = snapshot.catalog.find((c) => c.id === nextCatId);
    if (!cat) return;
    setCatalogId(cat.id);
    setName(cat.name);
    setUnit(cat.unit);
    setUnitPrice(cat.referencePrice);
    if (workerUnitCost > 0) setWorkerUnitCost(cat.referenceWorkerCost);
    setErrors((prev) => ({ ...prev, name: "" }));
  };

  const handleCreateCatalog = async (newName: string, newUnit: string) => {
    const created = await createCatalogItem({
      name: newName,
      unit: newUnit,
      referencePrice: 0,
      referenceWorkerCost: 0,
    });
    setCatalogId(created.id);
    setName(created.name);
    setUnit(created.unit);
    setUnitPrice(0);
    setWorkerUnitCost(0);
    showToast(`Servicio "${created.name}" agregado al catálogo`);
    window.setTimeout(() => priceInputRef.current?.focus(), 30);
  };

  const handleSave = async () => {
    if (!project) return;
    const parsed = projectServiceInputSchema.safeParse({
      catalogId,
      name,
      qty,
      unit,
      unitPrice,
      workerUnitCost,
      note,
    });

    if (!parsed.success) {
      setErrors(extractFieldErrors(parsed.error));
      return;
    }

    setSaving(true);
    try {
      if (editingService) {
        await updateProjectService(project.id, editingService.id, parsed.data);
        closeDrawer();
        showToast("Servicio actualizado");
      } else {
        await addProjectService(project.id, parsed.data);
        closeDrawer();
        showToast("Servicio agregado al proyecto");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={isOpen && Boolean(project)}
      title={isEditing ? "Editar servicio" : "Agregar servicio"}
      onClose={closeDrawer}
      widthClass="max-w-[480px]"
      summary={
        <div className="flex items-baseline gap-4">
          <div>
            <div className="text-xs text-[var(--muted-foreground)]">Subtotal</div>
            <div className="text-base font-semibold tabular-nums">
              {formatMoney(subtotal)}
            </div>
          </div>
          {laborTotal > 0 ? (
            <div>
              <div className="text-xs text-[var(--muted-foreground)]">
                Pago maestro
              </div>
              <div className="text-[13px] tabular-nums">
                {formatMoney(laborTotal)}
              </div>
            </div>
          ) : null}
        </div>
      }
      actions={
        <>
          <Button variant="ghost" onClick={closeDrawer}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={saving} onClick={handleSave}>
            {isEditing ? "Guardar cambios" : "Agregar servicio"}
          </Button>
        </>
      }
    >
      <Field id="srv-catalog" label="Servicio del catálogo" error={errors.name}>
        <Combobox
          id="srv-catalog"
          value={catalogId ?? ""}
          displayValue={name}
          options={catalogOptions}
          placeholder="Buscar o crear servicio..."
          creatable
          createPrefix="Crear servicio"
          unitOptions={SERVICE_UNITS}
          defaultUnit="m²"
          invalid={Boolean(errors.name)}
          onSelect={(opt) => handleSelectCatalog(opt.id)}
          onCreate={(n, u) => handleCreateCatalog(n, u)}
        />
      </Field>

      <Field id="srv-name" label="Nombre en este proyecto">
        <TextInput
          id="srv-name"
          value={name}
          placeholder="Ej: Piso flotante 8 mm dormitorio"
          onChange={(e) => {
            setName(e.target.value);
            setErrors((prev) => ({ ...prev, name: "" }));
          }}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field id="srv-qty" label="Cantidad" error={errors.qty}>
          <TextInput
            id="srv-qty"
            inputMode="decimal"
            value={qtyInput}
            invalid={Boolean(errors.qty)}
            onChange={(e) => {
              const raw = e.target.value;
              const numVal =
                parseFloat(raw.replace(/\./g, "").replace(",", ".")) || 0;
              setQtyInput(raw);
              setQty(numVal);
              setErrors((prev) => ({ ...prev, qty: "" }));
            }}
            className="tabular-nums"
          />
        </Field>

        <Field id="srv-unit" label="Unidad">
          <Select
            id="srv-unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          >
            {SERVICE_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
            {!SERVICE_UNITS.includes(unit as (typeof SERVICE_UNITS)[number]) &&
            unit ? (
              <option value={unit}>{unit}</option>
            ) : null}
          </Select>
        </Field>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field id="srv-price" label={`Cobro por ${unit}`}>
          <MoneyInput
            ref={priceInputRef}
            id="srv-price"
            value={unitPrice}
            onChange={setUnitPrice}
          />
          {diffRef && selectedCatalog ? (
            <div className="text-xs text-[var(--muted-foreground)] mt-1">
              Ref. {formatMoney(selectedCatalog.referencePrice)} ·{" "}
              <button
                type="button"
                onClick={() => setUnitPrice(selectedCatalog.referencePrice)}
                className="underline hover:text-[var(--foreground)] cursor-pointer"
              >
                usar
              </button>
            </div>
          ) : null}
        </Field>

        <Field
          id="srv-worker-cost"
          label={`Pago maestro / ${unit}`}
          optional
        >
          <MoneyInput
            id="srv-worker-cost"
            value={workerUnitCost}
            onChange={setWorkerUnitCost}
          />
          {selectedCatalog &&
          selectedCatalog.referenceWorkerCost > 0 &&
          workerUnitCost === 0 ? (
            <div className="text-xs text-[var(--muted-foreground)] mt-1">
              Ref.{" "}
              <button
                type="button"
                onClick={() =>
                  setWorkerUnitCost(selectedCatalog.referenceWorkerCost)
                }
                className="underline hover:text-[var(--foreground)] cursor-pointer"
              >
                usar {formatMoney(selectedCatalog.referenceWorkerCost)}/{unit}
              </button>
            </div>
          ) : null}
        </Field>
      </div>

      <Field id="srv-note" label="Indicaciones para el maestro" optional>
        <TextInput
          id="srv-note"
          value={note}
          placeholder="Materiales a llevar, cortes, terminaciones..."
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
    </Drawer>
  );
}
