"use client";

import * as React from "react";
import { ArrowCounterClockwise, Database, Plus } from "@/components/icons";
import { SERVICE_UNITS } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import {
  PageHeader,
  Panel,
  PanelHeader,
  StatusDot,
  TextInput,
} from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";

export default function AjustesPage() {
  const {
    snapshot,
    dataSource,
    updateSettings,
    createCatalogItem,
    updateCatalogItem,
    createWorker,
    updateWorker,
    resetDemoData,
    showToast,
  } = useApp();

  const [newSvcName, setNewSvcName] = React.useState("");
  const [newSvcUnit, setNewSvcUnit] = React.useState<string>("m²");
  const [newSvcPrice, setNewSvcPrice] = React.useState(0);
  const [newSvcWorkerCost, setNewSvcWorkerCost] = React.useState(0);

  const [newWorkerName, setNewWorkerName] = React.useState("");
  const [newWorkerPhone, setNewWorkerPhone] = React.useState("");
  const [newWorkerSpec, setNewWorkerSpec] = React.useState("");
  const [newWorkerRate, setNewWorkerRate] = React.useState(100000);

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSvcName.trim()) return;
    await createCatalogItem({
      name: newSvcName,
      unit: newSvcUnit,
      referencePrice: newSvcPrice,
      referenceWorkerCost: newSvcWorkerCost,
    });
    setNewSvcName("");
    setNewSvcPrice(0);
    setNewSvcWorkerCost(0);
    showToast("Servicio agregado al catálogo");
  };

  const handleAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkerName.trim()) return;
    await createWorker({
      fullName: newWorkerName,
      phone: newWorkerPhone,
      specialty: newWorkerSpec || "Instalador",
      dailyRate: newWorkerRate,
    });
    setNewWorkerName("");
    setNewWorkerPhone("");
    setNewWorkerSpec("");
    setNewWorkerRate(100000);
    showToast("Maestro agregado");
  };

  return (
    <div>
      <PageHeader title="Servicios y maestros" />

      {/* Default Reserve Setting */}
      <Panel className="p-4 mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[13px] font-semibold">
            Reserva para arreglos por defecto
          </div>
          <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
            Se aplica a cada proyecto nuevo. Se puede cambiar en cada proyecto.
          </div>
        </div>
        <div className="relative w-28">
          <TextInput
            type="number"
            min={0}
            max={50}
            aria-label="Porcentaje de reserva por defecto"
            value={snapshot.settings.defaultReservePct}
            onChange={(e) =>
              updateSettings({
                defaultReservePct: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className="tabular-nums pr-8 text-right"
          />
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)]">
            %
          </span>
        </div>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Service Catalog */}
        <Panel className="overflow-hidden">
          <PanelHeader
            title="Servicios (precios referenciales)"
            right={
              <span className="text-xs text-[var(--muted-foreground)]">
                Editables en cada proyecto
              </span>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                  <th className="py-2.5 px-3.5 text-left">Servicio</th>
                  <th className="py-2.5 px-3.5 text-left">Unidad</th>
                  <th className="py-2.5 px-3.5 text-right">Cobro ref.</th>
                  <th className="py-2.5 px-3.5 text-right">Maestro ref.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {snapshot.catalog.map((item) => (
                  <tr key={item.id} className="text-[13px]">
                    <td className="py-2 px-3.5">{item.name}</td>
                    <td className="py-2 px-3.5 text-[var(--muted-foreground)]">
                      {item.unit}
                    </td>
                    <td className="py-2 px-3.5 text-right">
                      <MoneyInput
                        size="sm"
                        align="right"
                        value={item.referencePrice}
                        ariaLabel={`Cobro referencial ${item.name}`}
                        className="w-28 ml-auto"
                        onChange={(amt) =>
                          updateCatalogItem(item.id, { referencePrice: amt })
                        }
                      />
                    </td>
                    <td className="py-2 px-3.5 text-right">
                      <MoneyInput
                        size="sm"
                        align="right"
                        value={item.referenceWorkerCost}
                        ariaLabel={`Costo maestro referencial ${item.name}`}
                        className="w-28 ml-auto"
                        onChange={(amt) =>
                          updateCatalogItem(item.id, {
                            referenceWorkerCost: amt,
                          })
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form
            onSubmit={handleAddService}
            className="p-3 border-t border-[var(--border)] grid grid-cols-12 gap-2 items-center"
          >
            <div className="col-span-12 sm:col-span-4">
              <TextInput
                placeholder="Nuevo servicio"
                value={newSvcName}
                onChange={(e) => setNewSvcName(e.target.value)}
                className="h-8"
              />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <select
                aria-label="Unidad"
                value={newSvcUnit}
                onChange={(e) => setNewSvcUnit(e.target.value)}
                className="w-full h-8 px-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-xs"
              >
                {SERVICE_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-4 sm:col-span-2">
              <MoneyInput
                size="sm"
                placeholder="Cobro"
                value={newSvcPrice}
                onChange={setNewSvcPrice}
              />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <MoneyInput
                size="sm"
                placeholder="Maestro"
                value={newSvcWorkerCost}
                onChange={setNewSvcWorkerCost}
              />
            </div>
            <div className="col-span-12 sm:col-span-2 flex justify-end">
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
              >
                <Plus size={13} />
                Agregar
              </Button>
            </div>
          </form>
        </Panel>

        {/* Workers */}
        <Panel className="overflow-hidden">
          <PanelHeader title="Maestros" />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                  <th className="py-2.5 px-3.5 text-left">Nombre</th>
                  <th className="py-2.5 px-3.5 text-left">Teléfono</th>
                  <th className="py-2.5 px-3.5 text-right">Por día</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {snapshot.workers.map((w) => (
                  <tr key={w.id} className="text-[13px]">
                    <td className="py-2 px-3.5">
                      <div>{w.fullName}</div>
                      <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                        {w.specialty}
                      </div>
                    </td>
                    <td className="py-2 px-3.5 tabular-nums text-[var(--muted-foreground)]">
                      {w.phone || "—"}
                    </td>
                    <td className="py-2 px-3.5 text-right">
                      <MoneyInput
                        size="sm"
                        align="right"
                        value={w.dailyRate}
                        ariaLabel={`Tarifa diaria ${w.fullName}`}
                        className="w-28 ml-auto"
                        onChange={(amt) =>
                          updateWorker(w.id, { dailyRate: amt })
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form
            onSubmit={handleAddWorker}
            className="p-3 border-t border-[var(--border)] grid grid-cols-12 gap-2 items-center"
          >
            <div className="col-span-6 sm:col-span-4">
              <TextInput
                placeholder="Nombre"
                value={newWorkerName}
                onChange={(e) => setNewWorkerName(e.target.value)}
                className="h-8"
              />
            </div>
            <div className="col-span-6 sm:col-span-3">
              <TextInput
                placeholder="Teléfono"
                value={newWorkerPhone}
                onChange={(e) => setNewWorkerPhone(e.target.value)}
                className="h-8"
              />
            </div>
            <div className="col-span-6 sm:col-span-3">
              <MoneyInput
                size="sm"
                placeholder="Por día"
                value={newWorkerRate}
                onChange={setNewWorkerRate}
              />
            </div>
            <div className="col-span-6 sm:col-span-2 flex justify-end">
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
              >
                <Plus size={13} />
                Agregar
              </Button>
            </div>
          </form>
        </Panel>
      </div>

      {/* Data Source & Supabase Connection Status */}
      <Panel className="p-4 mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Database
            size={18}
            className="text-[var(--muted-foreground)] mt-0.5 shrink-0"
          />
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-[13px] font-semibold">Fuente de datos</span>
              <StatusDot
                label={
                  dataSource === "supabase"
                    ? "Supabase conectado"
                    : "Datos locales (prueba)"
                }
                color={
                  dataSource === "supabase" ? "var(--success)" : "var(--brand)"
                }
              />
            </div>
            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
              {dataSource === "supabase"
                ? "Los cambios se guardan directamente en tu base de datos PostgreSQL en Supabase."
                : "Los cambios se guardan en este navegador. Configura .env.local y ejecuta la migración SQL cuando conectes Supabase."}
            </div>
          </div>
        </div>

        {dataSource === "mock" && (
          <Button variant="outline" size="sm" onClick={resetDemoData}>
            <ArrowCounterClockwise size={14} />
            Restaurar datos de prueba
          </Button>
        )}
      </Panel>
    </div>
  );
}
