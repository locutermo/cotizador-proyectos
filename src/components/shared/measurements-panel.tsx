"use client";

import * as React from "react";
import { ArrowRight, Check, Plus, Ruler, Trash } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { InlineNumberCell } from "@/components/ui/inline-edit";
import {
  EmptyState,
  Panel,
  PanelHeader,
  TextInput,
} from "@/components/ui/primitives";
import { Select } from "@/components/ui/select";
import { calculateMeasurementGroup, formatQty } from "@/domain/finance";
import type { MeasurementGroup, ProjectService } from "@/domain/types";
import { createClientId } from "@/lib/utils";

function parseDecimal(raw: string): number {
  const cleaned = raw.replace(/\s/g, "").replace(",", ".");
  const val = parseFloat(cleaned);
  return Number.isFinite(val) && val >= 0 ? val : 0;
}

export function MeasurementsPanel({
  groups,
  services,
  onChangeGroups,
  onApplyToService,
  onRequestDeleteGroup,
}: {
  groups: MeasurementGroup[];
  services: ProjectService[];
  onChangeGroups: (next: MeasurementGroup[]) => Promise<void> | void;
  onApplyToService: (serviceId: string, qty: number) => Promise<void> | void;
  onRequestDeleteGroup: (group: MeasurementGroup) => Promise<boolean>;
}) {
  const [newGroupTitle, setNewGroupTitle] = React.useState("");
  const [newItemDrafts, setNewItemDrafts] = React.useState<
    Record<string, { label: string; qty: string }>
  >({});

  const measurableServices = React.useMemo(
    () => services.filter((s) => s.unit !== "global"),
    [services]
  );

  const handleAddGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newGroupTitle.trim();
    if (!title) return;
    const next: MeasurementGroup = {
      id: createClientId("mg"),
      title,
      unit: "m²",
      wastePct: 10,
      linkedServiceId: null,
      items: [],
    };
    await onChangeGroups([...groups, next]);
    setNewGroupTitle("");
  };

  const updateGroup = async (
    groupId: string,
    patch: Partial<MeasurementGroup>
  ) => {
    await onChangeGroups(
      groups.map((g) => (g.id === groupId ? { ...g, ...patch } : g))
    );
  };

  const handleAddItem = async (groupId: string, e: React.FormEvent) => {
    e.preventDefault();
    const draft = newItemDrafts[groupId];
    if (!draft || !draft.label.trim()) return;
    const qty = parseDecimal(draft.qty);
    const group = groups.find((g) => g.id === groupId);
    if (!group) return;
    await updateGroup(groupId, {
      items: [
        ...group.items,
        { id: createClientId("mi"), label: draft.label.trim(), quantity: qty },
      ],
    });
    setNewItemDrafts((prev) => ({ ...prev, [groupId]: { label: "", qty: "" } }));
  };

  const handleRemoveItem = async (groupId: string, itemId: string) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) return;
    await updateGroup(groupId, {
      items: group.items.filter((i) => i.id !== itemId),
    });
  };

  const handleUpdateItemQty = async (
    groupId: string,
    itemId: string,
    qty: number
  ) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) return;
    await updateGroup(groupId, {
      items: group.items.map((i) =>
        i.id === itemId ? { ...i, quantity: qty } : i
      ),
    });
  };

  const handleDeleteGroup = async (group: MeasurementGroup) => {
    const ok = await onRequestDeleteGroup(group);
    if (!ok) return;
    await onChangeGroups(groups.filter((g) => g.id !== group.id));
  };

  return (
    <Panel className="overflow-hidden">
      <PanelHeader
        title={
          <span className="inline-flex items-center gap-2">
            <Ruler size={15} className="text-[var(--muted-foreground)]" />
            Detalles y mediciones (cubicación)
          </span>
        }
        right={
          <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
            {groups.length} {groups.length === 1 ? "sector" : "sectores"}
          </span>
        }
      />

      {groups.length > 0 ? (
        <div className="divide-y divide-[var(--border)]">
          {groups.map((group) => {
            const calc = calculateMeasurementGroup(group);
            const draft = newItemDrafts[group.id] ?? { label: "", qty: "" };
            const linkedService = group.linkedServiceId
              ? measurableServices.find((s) => s.id === group.linkedServiceId)
              : undefined;
            const isOutOfSync = Boolean(
              linkedService && Math.abs(linkedService.qty - calc.total) > 0.005
            );

            return (
              <div key={group.id} className="p-4 space-y-3">
                {/* Group Header */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[13px] font-semibold uppercase tracking-wide">
                      {group.title}
                    </span>
                    <span className="text-xs text-[var(--muted-foreground)] px-1.5 py-0.5 rounded bg-[var(--sidebar)] border border-[var(--border)]">
                      {group.unit}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                      <span>Pérdida</span>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        aria-label={`Porcentaje de pérdida ${group.title}`}
                        value={group.wastePct}
                        onChange={(e) =>
                          updateGroup(group.id, {
                            wastePct: Math.max(
                              0,
                              Math.min(50, Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="w-14 h-7 px-1.5 text-right rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--foreground)] tabular-nums text-xs"
                      />
                      <span>%</span>
                    </label>

                    <button
                      type="button"
                      aria-label={`Eliminar sector ${group.title}`}
                      title="Eliminar sector"
                      onClick={() => handleDeleteGroup(group)}
                      className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </div>

                {/* Rooms / Items list */}
                {group.items.length > 0 ? (
                  <div className="rounded-md border border-[var(--border)] overflow-hidden divide-y divide-[var(--border)]">
                    {group.items.map((item) => (
                      <div
                        key={item.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-[13px]"
                      >
                        <span className="truncate flex-1">{item.label}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <InlineNumberCell
                            value={item.quantity}
                            unit={group.unit}
                            allowZero
                            ariaLabel={`Medida ${item.label}`}
                            onCommit={(nextQty) =>
                              handleUpdateItemQty(group.id, item.id, nextQty)
                            }
                          />
                          <button
                            type="button"
                            aria-label={`Quitar ${item.label}`}
                            onClick={() => handleRemoveItem(group.id, item.id)}
                            className="w-7 h-7 rounded inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                          >
                            <Trash size={13} />
                          </button>
                        </div>
                      </div>
                    ))}

                    {group.wastePct > 0 ? (
                      <div className="px-3 py-1.5 flex items-center justify-between text-xs text-[var(--muted-foreground)] bg-[var(--sidebar)]/40">
                        <span>{group.wastePct}% de pérdida</span>
                        <span className="tabular-nums pr-8">
                          {formatQty(calc.wasteAmount)} {group.unit}
                        </span>
                      </div>
                    ) : null}

                    <div className="px-3 py-2 flex items-center justify-between text-[13px] font-semibold bg-[var(--sidebar)]/70">
                      <span>Total {group.title}</span>
                      <span className="tabular-nums pr-8">
                        {formatQty(calc.total)} {group.unit}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-[var(--muted-foreground)]">
                    Agrega ambientes o tramos para calcular el total con pérdida.
                  </div>
                )}

                {/* Add room row */}
                <form
                  onSubmit={(e) => handleAddItem(group.id, e)}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <div className="col-span-6 sm:col-span-7">
                    <TextInput
                      placeholder="Ambiente (ej: Cocina, Dormitorio)"
                      value={draft.label}
                      onChange={(e) =>
                        setNewItemDrafts((prev) => ({
                          ...prev,
                          [group.id]: { ...draft, label: e.target.value },
                        }))
                      }
                      className="h-9 sm:h-8 text-sm sm:text-xs"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-3">
                    <TextInput
                      inputMode="decimal"
                      placeholder={`Cant. (${group.unit})`}
                      value={draft.qty}
                      onChange={(e) =>
                        setNewItemDrafts((prev) => ({
                          ...prev,
                          [group.id]: { ...draft, qty: e.target.value },
                        }))
                      }
                      className="h-9 sm:h-8 text-sm sm:text-xs tabular-nums"
                    />
                  </div>
                  <div className="col-span-2 flex justify-end">
                    <Button
                      type="submit"
                      variant="outline"
                      size="sm"
                      className="w-full"
                    >
                      <Plus size={13} />
                    </Button>
                  </div>
                </form>

                {/* Link / Apply total to a quote service */}
                {measurableServices.length > 0 && calc.total > 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-[var(--muted-foreground)] shrink-0">
                        Partida asociada:
                      </span>
                      <Select
                        compact
                        aria-label={`Servicio asociado a ${group.title}`}
                        value={group.linkedServiceId ?? ""}
                        onChange={(e) =>
                          updateGroup(group.id, {
                            linkedServiceId: e.target.value || null,
                          })
                        }
                        className="max-w-[220px]"
                      >
                        <option value="">Sin vincular</option>
                        {measurableServices.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({formatQty(s.qty)} {s.unit})
                          </option>
                        ))}
                      </Select>
                    </div>

                    {linkedService ? (
                      isOutOfSync ? (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            onApplyToService(linkedService.id, calc.total)
                          }
                        >
                          Actualizar a {formatQty(calc.total)} {group.unit}
                          <ArrowRight size={13} />
                        </Button>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 text-xs font-medium"
                          style={{ color: "var(--success)" }}
                        >
                          <Check size={13} weight="bold" />
                          Sincronizado ({formatQty(calc.total)} {group.unit})
                        </span>
                      )
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState text="Sin cubicaciones por ambiente. Agrega un sector (ej: Primer piso) si necesitas detallar m² y porcentaje de pérdida." />
      )}

      {/* Add new sector */}
      <form
        onSubmit={handleAddGroup}
        className="p-3 border-t border-[var(--border)] flex gap-2"
      >
        <TextInput
          placeholder="Nuevo sector (ej: Primer piso, Segundo piso, Fachada)"
          value={newGroupTitle}
          onChange={(e) => setNewGroupTitle(e.target.value)}
          className="h-9 sm:h-8 text-sm sm:text-xs flex-1"
        />
        <Button type="submit" variant="outline" size="sm">
          <Plus size={13} />
          Agregar sector
        </Button>
      </form>
    </Panel>
  );
}
