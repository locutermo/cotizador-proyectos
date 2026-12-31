"use client";

import * as React from "react";
import { Archive, ArrowCounterClockwise } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  Field,
  PageHeader,
  Panel,
  PanelHeader,
  SegmentedControl,
  TextInput,
} from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import { formatMoney, formatShortDate } from "@/domain/finance";
import type { ArchivedEntityKind } from "@/domain/types";

interface ArchivedRow {
  key: string;
  kind: ArchivedEntityKind;
  kindLabel: string;
  id: string;
  parentProjectId?: string;
  title: string;
  subtitle: string;
  deletedAt: string;
}

export default function ConfiguracionPage() {
  const {
    snapshot,
    rawSnapshot,
    dataSource,
    theme,
    setThemeMode,
    updateSettings,
    restoreEntity,
    resetDemoData,
    confirm,
    showToast,
  } = useApp();

  const archivedItems = React.useMemo<ArchivedRow[]>(() => {
    const projectMap = new Map(rawSnapshot.projects.map((p) => [p.id, p.title]));
    const workerMap = new Map(rawSnapshot.workers.map((w) => [w.id, w.fullName]));
    const list: ArchivedRow[] = [];

    for (const c of rawSnapshot.clients) {
      if (c.deletedAt) {
        list.push({
          key: `client-${c.id}`,
          kind: "client",
          kindLabel: "Cliente",
          id: c.id,
          title: c.fullName,
          subtitle: `${c.code} · ${c.commune}`,
          deletedAt: c.deletedAt,
        });
      }
    }

    for (const p of rawSnapshot.projects) {
      if (p.deletedAt) {
        list.push({
          key: `project-${p.id}`,
          kind: "project",
          kindLabel: "Proyecto",
          id: p.id,
          title: p.title,
          subtitle: `${p.code} · ${p.commune}`,
          deletedAt: p.deletedAt,
        });
      }
      for (const s of p.services) {
        if (s.deletedAt) {
          list.push({
            key: `service-${s.id}`,
            kind: "service",
            kindLabel: "Servicio",
            id: s.id,
            parentProjectId: p.id,
            title: s.name,
            subtitle: `${p.title} · ${s.unit === "global" ? "Global" : `${s.qty} ${s.unit}`}`,
            deletedAt: s.deletedAt,
          });
        }
      }
    }

    for (const e of rawSnapshot.expenses) {
      if (e.deletedAt) {
        list.push({
          key: `expense-${e.id}`,
          kind: "expense",
          kindLabel: "Gasto",
          id: e.id,
          title: e.detail,
          subtitle: `${projectMap.get(e.projectId) ?? "Proyecto"} · ${formatMoney(e.amount)}`,
          deletedAt: e.deletedAt,
        });
      }
    }

    for (const pay of rawSnapshot.payments) {
      if (pay.deletedAt) {
        list.push({
          key: `payment-${pay.id}`,
          kind: "payment",
          kindLabel: "Cobro",
          id: pay.id,
          title: formatMoney(pay.amount),
          subtitle: `${projectMap.get(pay.projectId) ?? "Proyecto"} · ${formatShortDate(pay.date)}`,
          deletedAt: pay.deletedAt,
        });
      }
    }

    for (const cat of rawSnapshot.catalog) {
      if (cat.deletedAt) {
        list.push({
          key: `catalog-${cat.id}`,
          kind: "catalog",
          kindLabel: "Catálogo",
          id: cat.id,
          title: cat.name,
          subtitle: `${formatMoney(cat.referencePrice)} / ${cat.unit}`,
          deletedAt: cat.deletedAt,
        });
      }
    }

    for (const w of rawSnapshot.workers) {
      if (w.deletedAt) {
        list.push({
          key: `worker-${w.id}`,
          kind: "worker",
          kindLabel: "Maestro",
          id: w.id,
          title: w.fullName,
          subtitle: `${w.specialty} · ${formatMoney(w.dailyRate)}/día`,
          deletedAt: w.deletedAt,
        });
      }
    }

    for (const wo of rawSnapshot.workOrders) {
      if (wo.deletedAt) {
        list.push({
          key: `workOrder-${wo.id}`,
          kind: "workOrder",
          kindLabel: "Visita",
          id: wo.id,
          title: workerMap.get(wo.workerId) ?? "Maestro",
          subtitle: `${projectMap.get(wo.projectId) ?? "Proyecto"} · ${formatShortDate(wo.scheduledDate)}`,
          deletedAt: wo.deletedAt,
        });
      }
    }

    return list.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
  }, [rawSnapshot]);

  const handleRestore = async (row: ArchivedRow) => {
    await restoreEntity(row.kind, row.id, row.parentProjectId);
    showToast(`${row.kindLabel} restaurado`);
  };

  const handleResetDemo = async () => {
    const ok = await confirm({
      title: "Restaurar datos de prueba",
      description:
        "Se reemplazarán los cambios actuales por los registros iniciales de demostración. ¿Deseas continuar?",
      confirmLabel: "Restaurar datos",
      variant: "danger",
    });
    if (!ok) return;
    await resetDemoData();
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Configuración" />

      {/* Preferencias generales */}
      <Panel className="divide-y divide-[var(--border)]">
        <div className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold">
              Reserva para arreglos por defecto
            </div>
            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
              Porcentaje que se aparta al crear cada proyecto nuevo. Siempre
              puedes ajustarlo de forma individual en cada obra.
            </div>
          </div>
          <div className="relative w-28 shrink-0">
            <TextInput
              type="number"
              min={0}
              max={50}
              aria-label="Porcentaje de reserva por defecto"
              value={snapshot.settings.defaultReservePct}
              onChange={(e) =>
                updateSettings({
                  defaultReservePct: Math.max(
                    0,
                    Math.min(50, Number(e.target.value) || 0)
                  ),
                })
              }
              className="tabular-nums pr-8 text-right"
            />
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)]">
              %
            </span>
          </div>
        </div>

        <div className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold">Apariencia</div>
            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
              Elige entre modo claro u oscuro según tu preferencia de lectura.
            </div>
          </div>
          <SegmentedControl
            value={theme}
            onChange={setThemeMode}
            options={[
              { value: "light", label: "Claro" },
              { value: "dark", label: "Oscuro" },
            ]}
          />
        </div>
      </Panel>

      {/* Datos por defecto del presupuesto */}
      <Panel className="overflow-hidden">
        <PanelHeader title="Datos del presupuesto" />
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field id="cfg-contractor" label="Nombre del contratista">
              <TextInput
                id="cfg-contractor"
                value={snapshot.settings.contractorName}
                onChange={(e) =>
                  updateSettings({ contractorName: e.target.value })
                }
              />
            </Field>
            <Field id="cfg-slogan" label="Mensaje al pie del presupuesto">
              <TextInput
                id="cfg-slogan"
                value={snapshot.settings.quoteFooterSlogan}
                onChange={(e) =>
                  updateSettings({ quoteFooterSlogan: e.target.value })
                }
              />
            </Field>
          </div>

          <Field id="cfg-qtitle" label="Encabezado por defecto">
            <TextInput
              id="cfg-qtitle"
              value={snapshot.settings.defaultQuoteTitle}
              onChange={(e) =>
                updateSettings({ defaultQuoteTitle: e.target.value })
              }
            />
          </Field>

          <Field
            id="cfg-conds"
            label="Condiciones por defecto"
            hint="Una condición por línea. Se precargan al crear presupuestos directos."
          >
            <textarea
              id="cfg-conds"
              rows={3}
              value={snapshot.settings.defaultQuoteConditions.join("\n")}
              onChange={(e) =>
                updateSettings({
                  defaultQuoteConditions: e.target.value.split("\n"),
                })
              }
              onBlur={(e) =>
                updateSettings({
                  defaultQuoteConditions: e.target.value
                    .split("\n")
                    .map((x) => x.trim())
                    .filter(Boolean),
                })
              }
              className="w-full p-2.5 rounded-md border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--foreground)] text-base sm:text-[13px] focus:outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-soft)]"
            />
          </Field>
        </div>
      </Panel>

      {/* Registros eliminados (Baja lógica) */}
      <Panel className="overflow-hidden">
        <PanelHeader
          title={
            <span className="inline-flex items-center gap-2">
              <Archive size={15} className="text-[var(--muted-foreground)]" />
              Registros eliminados
            </span>
          }
          right={
            <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
              {archivedItems.length}
            </span>
          }
        />

        {archivedItems.length > 0 ? (
          <ul className="divide-y divide-[var(--border)]">
            {archivedItems.map((row) => (
              <li
                key={row.key}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[var(--sidebar)] border border-[var(--border)] text-[var(--muted-foreground)] shrink-0">
                      {row.kindLabel}
                    </span>
                    <span className="text-[13px] font-medium truncate">
                      {row.title}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                    {row.subtitle} · Eliminado el{" "}
                    {formatShortDate(row.deletedAt.slice(0, 10))}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleRestore(row)}
                  className="self-end sm:self-center shrink-0"
                >
                  <ArrowCounterClockwise size={13} />
                  Restaurar
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState text="No hay registros eliminados. Todo lo que elimines se conserva aquí por si necesitas recuperarlo." />
        )}
      </Panel>

      {/* Restaurar datos de prueba */}
      {dataSource === "mock" ? (
        <Panel className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold">Datos de prueba</div>
            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
              Restablece los clientes, proyectos, gastos y cobros iniciales de
              demostración para comenzar desde cero.
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={handleResetDemo}>
            <ArrowCounterClockwise size={14} />
            Restaurar datos de prueba
          </Button>
        </Panel>
      ) : null}
    </div>
  );
}
