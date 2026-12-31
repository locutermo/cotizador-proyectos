"use client";

import * as React from "react";
import {
  DEFAULT_QUOTE_SECTIONS,
  SERVICE_UNITS,
} from "@/components/shared/domain-meta";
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
  const isSubcontract = project?.projectType === "subcontrato";
  const editingService =
    project && drawer?.editId
      ? project.services.find((s) => s.id === drawer.editId)
      : undefined;
  const isEditing = Boolean(editingService);

  const defaultCat = snapshot.catalog[0];
  const lastArea =
    project?.services[project.services.length - 1]?.area || "Primer Piso";

  const [itemCode, setItemCode] = React.useState(
    () => editingService?.itemCode ?? ""
  );
  const [area, setArea] = React.useState(
    () => editingService?.area ?? (isSubcontract ? lastArea : "")
  );
  const [catalogId, setCatalogId] = React.useState<string | null>(
    () =>
      editingService?.catalogId ?? (isEditing ? null : defaultCat?.id ?? null)
  );
  const [section, setSection] = React.useState(
    () =>
      editingService?.section ??
      (isEditing ? "Instalación" : defaultCat?.defaultSection ?? "Instalación")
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
    () =>
      editingService?.unitPrice ??
      (isEditing ? 0 : defaultCat?.referencePrice ?? 0)
  );
  const [workerUnitCost, setWorkerUnitCost] = React.useState(
    () => editingService?.workerUnitCost ?? 0
  );
  const [note, setNote] = React.useState(() => editingService?.note ?? "");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  const priceInputRef = React.useRef<HTMLInputElement>(null);

  const isGlobal = unit === "global";

  const areaOptions = React.useMemo<ComboboxOption[]>(() => {
    const existing = new Set<string>(["Primer Piso", "Segundo Piso", "General"]);
    if (project) {
      for (const s of project.services) {
        if (s.area) existing.add(s.area);
      }
    }
    if (area) existing.add(area);
    return Array.from(existing).map((a) => ({ id: a, label: a }));
  }, [project, area]);

  const sectionOptions = React.useMemo<ComboboxOption[]>(() => {
    const existing = new Set<string>(DEFAULT_QUOTE_SECTIONS);
    if (project) {
      for (const s of project.services) {
        if (s.section) existing.add(s.section);
      }
    }
    if (section) existing.add(section);
    return Array.from(existing).map((sec) => ({ id: sec, label: sec }));
  }, [project, section]);

  const catalogOptions = React.useMemo<ComboboxOption[]>(
    () =>
      snapshot.catalog.map((c) => ({
        id: c.id,
        label: c.name,
        sub:
          c.unit === "global"
            ? c.referencePrice
              ? `${formatMoney(c.referencePrice)} global`
              : "global"
            : c.referencePrice
              ? `${formatMoney(c.referencePrice)}/${c.unit}`
              : c.unit,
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

  const subtotal = serviceSubtotal({ qty: isGlobal ? 1 : qty, unitPrice, unit });
  const laborTotal = serviceEstimatedLabor({
    qty: isGlobal ? 1 : qty,
    workerUnitCost,
    unit,
  });

  const handleSelectCatalog = (nextCatId: string) => {
    const cat = snapshot.catalog.find((c) => c.id === nextCatId);
    if (!cat) return;
    setCatalogId(cat.id);
    if (cat.defaultSection) setSection(cat.defaultSection);
    setName(cat.name);
    setUnit(cat.unit);
    if (cat.unit === "global") {
      setQty(1);
      setQtyInput("1");
    }
    setUnitPrice(cat.referencePrice);
    if (workerUnitCost > 0) setWorkerUnitCost(cat.referenceWorkerCost);
    setErrors((prev) => ({ ...prev, name: "" }));
  };

  const handleCreateCatalog = async (newName: string, newUnit: string) => {
    const created = await createCatalogItem({
      name: newName,
      defaultSection: section,
      unit: newUnit,
      referencePrice: 0,
      referenceWorkerCost: 0,
    });
    setCatalogId(created.id);
    setName(created.name);
    setUnit(created.unit);
    if (created.unit === "global") {
      setQty(1);
      setQtyInput("1");
    }
    setUnitPrice(0);
    setWorkerUnitCost(0);
    showToast(`Servicio "${created.name}" agregado al catálogo`);
    window.setTimeout(() => priceInputRef.current?.focus(), 30);
  };

  const handleSave = async () => {
    if (!project) return;
    const parsed = projectServiceInputSchema.safeParse({
      catalogId,
      itemCode: isSubcontract ? itemCode : undefined,
      area: isSubcontract ? area : undefined,
      section,
      name,
      qty: isGlobal ? 1 : qty,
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
      title={
        isEditing
          ? isSubcontract
            ? "Editar partida"
            : "Editar servicio"
          : isSubcontract
            ? "Agregar partida"
            : "Agregar servicio"
      }
      onClose={closeDrawer}
      widthClass="max-w-[480px]"
      summary={
        <div className="flex items-baseline gap-4">
          <div>
            <div className="text-xs text-[var(--muted-foreground)]">
              Subtotal
            </div>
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
            {isEditing
              ? "Guardar cambios"
              : isSubcontract
                ? "Agregar partida"
                : "Agregar servicio"}
          </Button>
        </>
      }
    >
      {isSubcontract ? (
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <Field id="srv-area" label="Bloque / Área">
              <Combobox
                id="srv-area"
                value={area}
                displayValue={area}
                options={areaOptions}
                placeholder="Primer Piso, Pizzería..."
                creatable
                createPrefix="Usar bloque"
                onSelect={(opt) => setArea(opt.id)}
                onCreate={(label) => setArea(label)}
              />
            </Field>
          </div>
          <Field id="srv-code" label="Código" optional>
            <TextInput
              id="srv-code"
              value={itemCode}
              placeholder="Ej: 1.5"
              onChange={(e) => setItemCode(e.target.value)}
              className="font-mono"
            />
          </Field>
        </div>
      ) : null}

      <Field
        id="srv-section"
        label={isSubcontract ? "Capítulo / Sección" : "Sección del presupuesto"}
      >
        <Combobox
          id="srv-section"
          value={section}
          displayValue={section}
          options={sectionOptions}
          placeholder={
            isSubcontract
              ? "1. Tabiquería, 3. Piso, 5. Pintura..."
              : "Instalación, Pintura, Trabajo de albañilería..."
          }
          creatable
          createPrefix="Usar sección"
          onSelect={(opt) => setSection(opt.id)}
          onCreate={(label) => setSection(label)}
        />
      </Field>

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

      <Field
        id="srv-name"
        label={
          isSubcontract
            ? "Descripción de la partida"
            : "Descripción en el presupuesto"
        }
      >
        <TextInput
          id="srv-name"
          value={name}
          placeholder="Ej: Dos manos de esmalte al agua (perimetral exterior)"
          onChange={(e) => {
            setName(e.target.value);
            setErrors((prev) => ({ ...prev, name: "" }));
          }}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field id="srv-unit" label="Unidad / modalidad">
          <Select
            id="srv-unit"
            value={unit}
            onChange={(e) => {
              const nextUnit = e.target.value;
              setUnit(nextUnit);
              if (nextUnit === "global") {
                setQty(1);
                setQtyInput("1");
              }
            }}
          >
            {SERVICE_UNITS.map((u) => (
              <option key={u} value={u}>
                {u === "global" ? "Global (precio fijo)" : u}
              </option>
            ))}
            {!SERVICE_UNITS.includes(unit as (typeof SERVICE_UNITS)[number]) &&
            unit ? (
              <option value={unit}>{unit}</option>
            ) : null}
          </Select>
        </Field>

        {!isGlobal ? (
          <Field id="srv-qty" label="Cantidad" error={errors.qty}>
            <TextInput
              id="srv-qty"
              inputMode="decimal"
              value={qtyInput}
              invalid={Boolean(errors.qty)}
              onChange={(e) => {
                const raw = e.target.value;
                const numVal =
                  parseFloat(raw.replace(/\s/g, "").replace(",", ".")) || 0;
                setQtyInput(raw);
                setQty(numVal);
                setErrors((prev) => ({ ...prev, qty: "" }));
              }}
              className="tabular-nums"
            />
          </Field>
        ) : (
          <div className="flex items-end pb-2 text-xs text-[var(--muted-foreground)]">
            Partida a suma alzada (sin cantidad unitaria en el PDF).
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field
          id="srv-price"
          label={
            isSubcontract
              ? isGlobal
                ? "Precio fijo (global)"
                : `Precio fijo contratista / ${unit}`
              : isGlobal
                ? "Monto total"
                : `Cobro por ${unit}`
          }
        >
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
          label={isGlobal ? "Pago maestro total" : `Pago maestro / ${unit}`}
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
                usar {formatMoney(selectedCatalog.referenceWorkerCost)}
                {isGlobal ? "" : `/${unit}`}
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
