"use client";

import * as React from "react";
import { Check, X } from "@/components/icons";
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
import type { ProjectService } from "@/domain/types";
import type { ProjectServiceInput } from "@/lib/validation";

export function InlineServiceEditor({
  service,
  existingSections = [],
  existingAreas = [],
  showEpFields = false,
  onSave,
  onCancel,
}: {
  service: ProjectService;
  existingSections?: string[];
  existingAreas?: string[];
  showEpFields?: boolean;
  onSave: (patch: Partial<ProjectServiceInput>) => Promise<void> | void;
  onCancel: () => void;
}) {
  const [itemCode, setItemCode] = React.useState(service.itemCode ?? "");
  const [area, setArea] = React.useState(service.area ?? "Primer Piso");
  const [section, setSection] = React.useState(service.section ?? "Instalación");
  const [name, setName] = React.useState(service.name);
  const [unit, setUnit] = React.useState(service.unit);
  const [qty, setQty] = React.useState(service.qty);
  const [qtyInput, setQtyInput] = React.useState(String(service.qty));
  const [unitPrice, setUnitPrice] = React.useState(service.unitPrice);
  const [workerUnitCost, setWorkerUnitCost] = React.useState(
    service.workerUnitCost
  );
  const [note, setNote] = React.useState(service.note ?? "");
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

  const previewSubtotal = serviceSubtotal({
    qty: isGlobal ? 1 : qty,
    unitPrice,
    unit,
  });

  const handleSave = async () => {
    const cleanName = name.trim();
    if (!cleanName) return;
    setSaving(true);
    try {
      await onSave({
        ...(showEpFields ? { itemCode: itemCode.trim(), area: area.trim() } : {}),
        section: section.trim() || "Instalación",
        name: cleanName,
        unit,
        qty: isGlobal ? 1 : Math.max(0, qty),
        unitPrice: Math.max(0, Math.round(unitPrice || 0)),
        workerUnitCost: Math.max(0, Math.round(workerUnitCost || 0)),
        note: note.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="p-3 bg-[var(--sidebar)]/65 border-y border-[var(--brand)]/35 space-y-2.5"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onCancel();
        }
      }}
    >
      {/* Row 1: Description (+ Code/Area for EP) & Section */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        {showEpFields ? (
          <>
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
                Código
              </label>
              <TextInput
                value={itemCode}
                placeholder="1.5"
                onChange={(e) => setItemCode(e.target.value)}
                className="font-mono !h-8 text-xs"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
                Bloque / Área
              </label>
              <Combobox
                value={area}
                displayValue={area}
                options={areaOptions}
                placeholder="Primer Piso..."
                creatable
                createPrefix="Usar bloque"
                onSelect={(opt) => setArea(opt.id)}
                onCreate={(label) => setArea(label)}
              />
            </div>
            <div className="sm:col-span-6">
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
            <div className="sm:col-span-12">
              <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
                Descripción
              </label>
              <TextInput
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSave();
                }}
              />
            </div>
          </>
        ) : (
          <>
            <div className="sm:col-span-8">
              <label className="block text-[11px] text-[var(--muted-foreground)] mb-1">
                Descripción
              </label>
              <TextInput
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSave();
                }}
              />
            </div>
            <div className="sm:col-span-4">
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
          </>
        )}
      </div>

      {/* Row 2: Unit, Qty, Unit Price, Worker Cost */}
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
            {!SERVICE_UNITS.includes(unit as (typeof SERVICE_UNITS)[number]) &&
            unit ? (
              <option value={unit}>{unit}</option>
            ) : null}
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
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSave();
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
          <MoneyInput
            size="sm"
            value={unitPrice}
            onChange={setUnitPrice}
          />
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

      {/* Row 3: Note + Preview Subtotal + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
        <TextInput
          value={note}
          placeholder="Indicaciones para el maestro (opcional)"
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSave();
          }}
          className="!h-8 text-xs sm:max-w-sm"
        />

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
            Subtotal:{" "}
            <strong className="text-[var(--foreground)]">
              {formatMoney(previewSubtotal)}
            </strong>
          </span>
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" onClick={onCancel}>
              <X size={13} />
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={saving || !name.trim()}
              onClick={handleSave}
            >
              <Check size={13} />
              Guardar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
