"use client";

import * as React from "react";
import { Check, Plus, X } from "@/components/icons";
import {
  DEFAULT_QUOTE_SECTIONS,
  SERVICE_UNITS,
} from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { MoneyInput } from "@/components/ui/money-input";
import { TextInput } from "@/components/ui/primitives";
import { Select } from "@/components/ui/select";
import { formatMoney, serviceSubtotal } from "@/domain/finance";
import type { ServiceCatalogItem } from "@/domain/types";
import type { ProjectServiceInput } from "@/lib/validation";

export function InlineServiceAdder({
  catalog,
  existingSections = [],
  existingAreas = [],
  defaultSection = "Instalación",
  defaultArea = "Primer Piso",
  showEpFields = false,
  onCreateCatalogItem,
  onAdd,
  onCancel,
}: {
  catalog: ServiceCatalogItem[];
  existingSections?: string[];
  existingAreas?: string[];
  defaultSection?: string;
  defaultArea?: string;
  showEpFields?: boolean;
  onCreateCatalogItem: (input: {
    name: string;
    defaultSection?: string;
    unit: string;
  }) => Promise<ServiceCatalogItem>;
  onAdd: (input: ProjectServiceInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const [catalogId, setCatalogId] = React.useState<string | null>(null);
  const [itemCode, setItemCode] = React.useState("");
  const [area, setArea] = React.useState(defaultArea);
  const [section, setSection] = React.useState(defaultSection);
  const [name, setName] = React.useState("");
  const [unit, setUnit] = React.useState<string>("m²");
  const [qty, setQty] = React.useState(1);
  const [qtyInput, setQtyInput] = React.useState("1");
  const [unitPrice, setUnitPrice] = React.useState(0);
  const [workerUnitCost, setWorkerUnitCost] = React.useState(0);
  const [note, setNote] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const isGlobal = unit === "global";

  const areaOptions = React.useMemo<ComboboxOption[]>(() => {
    const set = new Set<string>(["Primer Piso", "Segundo Piso", "General"]);
    existingAreas.forEach((a) => a && set.add(a));
    if (area) set.add(area);
    return Array.from(set).map((a) => ({ id: a, label: a }));
  }, [existingAreas, area]);

  const sectionOptions = React.useMemo<ComboboxOption[]>(() => {
    const set = new Set<string>(DEFAULT_QUOTE_SECTIONS);
    existingSections.forEach((s) => s && set.add(s));
    if (section) set.add(section);
    return Array.from(set).map((s) => ({ id: s, label: s }));
  }, [existingSections, section]);

  const catalogOptions = React.useMemo<ComboboxOption[]>(
    () =>
      catalog.map((c) => ({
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
    [catalog]
  );

  const handleSelectCatalog = (id: string) => {
    const cat = catalog.find((c) => c.id === id);
    if (!cat) return;
    setCatalogId(cat.id);
    setName(cat.name);
    if (cat.defaultSection && !showEpFields) setSection(cat.defaultSection);
    setUnit(cat.unit);
    if (cat.unit === "global") {
      setQty(1);
      setQtyInput("1");
    }
    setUnitPrice(cat.referencePrice);
    if (cat.referenceWorkerCost > 0) setWorkerUnitCost(cat.referenceWorkerCost);
  };

  const handleCreateCatalog = async (newName: string, newUnit: string) => {
    const created = await onCreateCatalogItem({
      name: newName,
      defaultSection: section,
      unit: newUnit,
    });
    setCatalogId(created.id);
    setName(created.name);
    setUnit(created.unit);
    if (created.unit === "global") {
      setQty(1);
      setQtyInput("1");
    }
  };

  const resetForNext = () => {
    setCatalogId(null);
    setItemCode("");
    setName("");
    setQty(1);
    setQtyInput("1");
    setUnitPrice(0);
    setWorkerUnitCost(0);
    setNote("");
  };

  const submit = async (keepOpen: boolean) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    setSaving(true);
    try {
      await onAdd({
        catalogId,
        itemCode: showEpFields ? itemCode.trim() : "",
        area: showEpFields ? area.trim() || "General" : "",
        section: section.trim() || "Instalación",
        name: cleanName,
        qty: isGlobal ? 1 : Math.max(0, qty),
        unit,
        unitPrice: Math.max(0, Math.round(unitPrice || 0)),
        workerUnitCost: Math.max(0, Math.round(workerUnitCost || 0)),
        note: note.trim(),
      });
      if (keepOpen) {
        resetForNext();
      } else {
        onCancel();
      }
    } finally {
      setSaving(false);
    }
  };

  const previewSubtotal = serviceSubtotal({
    qty: isGlobal ? 1 : qty,
    unitPrice,
    unit,
  });

  return (
    <div
      className="p-3.5 bg-[var(--sidebar)]/70 border-b border-[var(--brand)]/40 space-y-2.5"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onCancel();
        }
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--brand)]">
          {showEpFields ? "Nueva partida (en línea)" : "Nuevo servicio (en línea)"}
        </span>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cerrar alta rápida"
          className="w-6 h-6 rounded flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
        >
          <X size={13} />
        </button>
      </div>

      {showEpFields ? (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <div className="sm:col-span-2">
            <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
              Código
            </label>
            <TextInput
              value={itemCode}
              placeholder="Ej: 1.9"
              onChange={(e) => setItemCode(e.target.value)}
              className="font-mono !h-8 text-xs"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
              Bloque / Área
            </label>
            <Combobox
              value={area}
              displayValue={area}
              options={areaOptions}
              placeholder="Primer Piso, Pizzería..."
              creatable
              createPrefix="Usar bloque"
              onSelect={(opt) => setArea(opt.id)}
              onCreate={(label) => setArea(label)}
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
              Capítulo / Sección
            </label>
            <Combobox
              value={section}
              displayValue={section}
              options={sectionOptions}
              placeholder="1. Tabiquería..."
              creatable
              createPrefix="Usar sección"
              onSelect={(opt) => setSection(opt.id)}
              onCreate={(label) => setSection(label)}
            />
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className={showEpFields ? "sm:col-span-6" : "sm:col-span-5"}>
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            Servicio del catálogo
          </label>
          <Combobox
            value={catalogId ?? ""}
            displayValue={name}
            options={catalogOptions}
            placeholder="Buscar o crear servicio..."
            creatable
            createPrefix="Crear servicio"
            unitOptions={SERVICE_UNITS}
            defaultUnit="m²"
            onSelect={(opt) => handleSelectCatalog(opt.id)}
            onCreate={(n, u) => handleCreateCatalog(n, u)}
          />
        </div>

        <div className={showEpFields ? "sm:col-span-6" : "sm:col-span-4"}>
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            Descripción
          </label>
          <TextInput
            value={name}
            placeholder="Nombre o detalle de la partida"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit(false);
            }}
          />
        </div>

        {!showEpFields ? (
          <div className="sm:col-span-3">
            <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
              Sección
            </label>
            <Combobox
              value={section}
              displayValue={section}
              options={sectionOptions}
              placeholder="Pintura, Instalación..."
              creatable
              createPrefix="Usar sección"
              onSelect={(opt) => setSection(opt.id)}
              onCreate={(label) => setSection(label)}
            />
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end">
        <div className="sm:col-span-3">
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            Unidad
          </label>
          <Select
            compact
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
                {u === "global" ? "Global" : u}
              </option>
            ))}
          </Select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            Cantidad
          </label>
          {isGlobal ? (
            <div className="h-8 px-2.5 rounded-md border border-[var(--border)] bg-[var(--card)]/50 flex items-center text-xs text-[var(--muted-foreground)]">
              Global
            </div>
          ) : (
            <TextInput
              inputMode="decimal"
              value={qtyInput}
              onChange={(e) => {
                const raw = e.target.value;
                setQtyInput(raw);
                const parsed = parseFloat(
                  raw.replace(/\s/g, "").replace(",", ".")
                );
                setQty(Number.isFinite(parsed) ? parsed : 0);
              }}
              className="!h-8 tabular-nums text-xs"
            />
          )}
        </div>

        <div className="sm:col-span-3">
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            {isGlobal
              ? showEpFields
                ? "Precio fijo"
                : "Monto total"
              : showEpFields
                ? `PU / ${unit}`
                : `Cobro / ${unit}`}
          </label>
          <MoneyInput size="sm" value={unitPrice} onChange={setUnitPrice} />
        </div>

        <div className="sm:col-span-4">
          <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
            {isGlobal ? "Pago maestro (opc.)" : `Maestro / ${unit} (opc.)`}
          </label>
          <MoneyInput
            size="sm"
            value={workerUnitCost}
            onChange={setWorkerUnitCost}
          />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
        <TextInput
          value={note}
          placeholder="Indicaciones para el maestro (opcional)"
          onChange={(e) => setNote(e.target.value)}
          className="!h-8 text-xs sm:max-w-xs"
        />

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
          <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
            Subtotal:{" "}
            <strong className="text-[var(--foreground)]">
              {formatMoney(previewSubtotal)}
            </strong>
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={saving || !name.trim()}
              onClick={() => submit(true)}
            >
              <Plus size={13} />
              Agregar y seguir
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={saving || !name.trim()}
              onClick={() => submit(false)}
            >
              <Check size={13} />
              Agregar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
