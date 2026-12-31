"use client";

import * as React from "react";
import { Check, PencilSimple, Plus, Trash, X } from "@/components/icons";
import {
  DEFAULT_QUOTE_SECTIONS,
  SERVICE_UNITS,
} from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { MoneyInput } from "@/components/ui/money-input";
import {
  PageHeader,
  Panel,
  PanelHeader,
  TextInput,
} from "@/components/ui/primitives";
import { Select } from "@/components/ui/select";
import { useApp } from "@/contexts/app-context";
import type { ServiceCatalogItem, Worker } from "@/domain/types";

export default function AjustesPage() {
  const {
    snapshot,
    createCatalogItem,
    updateCatalogItem,
    deleteCatalogItem,
    createWorker,
    updateWorker,
    deleteWorker,
    confirm,
    showToast,
  } = useApp();

  const [newSvcName, setNewSvcName] = React.useState("");
  const [newSvcSection, setNewSvcSection] = React.useState<string>("Instalación");
  const [newSvcUnit, setNewSvcUnit] = React.useState<string>("m²");
  const [newSvcPrice, setNewSvcPrice] = React.useState(0);
  const [newSvcWorkerCost, setNewSvcWorkerCost] = React.useState(0);

  const [editingSvcId, setEditingSvcId] = React.useState<string | null>(null);
  const [editSvcName, setEditSvcName] = React.useState("");
  const [editSvcSection, setEditSvcSection] = React.useState("Instalación");
  const [editSvcUnit, setEditSvcUnit] = React.useState<string>("m²");

  const [newWorkerName, setNewWorkerName] = React.useState("");
  const [newWorkerPhone, setNewWorkerPhone] = React.useState("");
  const [newWorkerSpec, setNewWorkerSpec] = React.useState("");
  const [newWorkerRate, setNewWorkerRate] = React.useState(100000);

  const [editingWorkerId, setEditingWorkerId] = React.useState<string | null>(
    null
  );
  const [editWorkerName, setEditWorkerName] = React.useState("");
  const [editWorkerPhone, setEditWorkerPhone] = React.useState("");
  const [editWorkerSpec, setEditWorkerSpec] = React.useState("");

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSvcName.trim()) return;
    await createCatalogItem({
      name: newSvcName,
      defaultSection: newSvcSection,
      unit: newSvcUnit,
      referencePrice: newSvcPrice,
      referenceWorkerCost: newSvcWorkerCost,
    });
    setNewSvcName("");
    setNewSvcPrice(0);
    setNewSvcWorkerCost(0);
    showToast("Servicio agregado al catálogo");
  };

  const startEditService = (item: ServiceCatalogItem) => {
    setEditingSvcId(item.id);
    setEditSvcName(item.name);
    setEditSvcSection(item.defaultSection ?? "Instalación");
    setEditSvcUnit(item.unit);
  };

  const saveEditService = async (id: string) => {
    if (!editSvcName.trim()) return;
    await updateCatalogItem(id, {
      name: editSvcName,
      defaultSection: editSvcSection,
      unit: editSvcUnit,
    });
    setEditingSvcId(null);
    showToast("Servicio actualizado");
  };

  const handleDeleteService = async (item: ServiceCatalogItem) => {
    const ok = await confirm({
      title: "Eliminar servicio del catálogo",
      description: `Se archivará "${item.name}". Los proyectos existentes no se verán afectados y podrás restaurarlo desde Configuración.`,
      confirmLabel: "Eliminar",
      variant: "danger",
    });
    if (!ok) return;
    await deleteCatalogItem(item.id);
    if (editingSvcId === item.id) setEditingSvcId(null);
    showToast("Servicio eliminado del catálogo");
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

  const startEditWorker = (w: Worker) => {
    setEditingWorkerId(w.id);
    setEditWorkerName(w.fullName);
    setEditWorkerPhone(w.phone);
    setEditWorkerSpec(w.specialty);
  };

  const saveEditWorker = async (id: string) => {
    if (!editWorkerName.trim()) return;
    await updateWorker(id, {
      fullName: editWorkerName,
      phone: editWorkerPhone,
      specialty: editWorkerSpec || "Instalador",
    });
    setEditingWorkerId(null);
    showToast("Maestro actualizado");
  };

  const handleDeleteWorker = async (w: Worker) => {
    const ok = await confirm({
      title: "Eliminar maestro",
      description: `Se archivará a "${w.fullName}". Su historial en visitas y gastos se conserva y podrás restaurarlo desde Configuración.`,
      confirmLabel: "Eliminar",
      variant: "danger",
    });
    if (!ok) return;
    await deleteWorker(w.id);
    if (editingWorkerId === w.id) setEditingWorkerId(null);
    showToast("Maestro eliminado");
  };

  const catalogColumns: DataTableColumn<ServiceCatalogItem>[] = [
    {
      id: "name",
      header: "Servicio",
      cell: (item) =>
        editingSvcId === item.id ? (
          <div className="space-y-1.5">
            <TextInput
              value={editSvcName}
              aria-label="Nombre del servicio"
              onChange={(e) => setEditSvcName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveEditService(item.id);
                if (e.key === "Escape") setEditingSvcId(null);
              }}
              className="h-8 text-[13px]"
            />
            <Select
              compact
              aria-label="Sección"
              value={editSvcSection}
              onChange={(e) => setEditSvcSection(e.target.value)}
            >
              {DEFAULT_QUOTE_SECTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </Select>
          </div>
        ) : (
          <>
            <div>{item.name}</div>
            {item.defaultSection ? (
              <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                {item.defaultSection}
              </div>
            ) : null}
          </>
        ),
    },
    {
      id: "unit",
      header: "Unidad",
      cellClassName: "text-[var(--muted-foreground)]",
      cell: (item) =>
        editingSvcId === item.id ? (
          <Select
            compact
            aria-label="Unidad"
            value={editSvcUnit}
            onChange={(e) => setEditSvcUnit(e.target.value)}
            className="w-24"
          >
            {SERVICE_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </Select>
        ) : (
          item.unit
        ),
    },
    {
      id: "refPrice",
      header: "Cobro ref.",
      align: "right",
      cell: (item) => (
        <MoneyInput
          size="sm"
          align="right"
          value={item.referencePrice}
          ariaLabel={`Cobro referencial ${item.name}`}
          className="w-24 ml-auto"
          onChange={(amt) => updateCatalogItem(item.id, { referencePrice: amt })}
        />
      ),
    },
    {
      id: "refWorker",
      header: "Maestro ref.",
      align: "right",
      hideBelow: "xl",
      cell: (item) => (
        <MoneyInput
          size="sm"
          align="right"
          value={item.referenceWorkerCost}
          ariaLabel={`Costo maestro referencial ${item.name}`}
          className="w-24 ml-auto"
          onChange={(amt) =>
            updateCatalogItem(item.id, { referenceWorkerCost: amt })
          }
        />
      ),
    },
    {
      id: "actions",
      header: "",
      align: "right",
      widthClass: "w-20",
      cell: (item) =>
        editingSvcId === item.id ? (
          <div className="inline-flex items-center justify-end gap-0.5">
            <button
              type="button"
              aria-label="Guardar servicio"
              onClick={() => saveEditService(item.id)}
              className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--success)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <Check size={15} weight="bold" />
            </button>
            <button
              type="button"
              aria-label="Cancelar edición"
              onClick={() => setEditingSvcId(null)}
              className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <div className="inline-flex items-center justify-end gap-0.5">
            <button
              type="button"
              aria-label={`Editar ${item.name}`}
              title="Editar servicio"
              onClick={() => startEditService(item)}
              className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <PencilSimple size={14} />
            </button>
            <button
              type="button"
              aria-label={`Eliminar ${item.name}`}
              title="Eliminar servicio"
              onClick={() => handleDeleteService(item)}
              className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <Trash size={14} />
            </button>
          </div>
        ),
    },
  ];

  const workerColumns: DataTableColumn<Worker>[] = [
    {
      id: "name",
      header: "Nombre",
      cell: (w) =>
        editingWorkerId === w.id ? (
          <div className="space-y-1.5">
            <TextInput
              value={editWorkerName}
              aria-label="Nombre del maestro"
              onChange={(e) => setEditWorkerName(e.target.value)}
              className="h-8 text-[13px]"
            />
            <TextInput
              value={editWorkerSpec}
              placeholder="Especialidad"
              aria-label="Especialidad"
              onChange={(e) => setEditWorkerSpec(e.target.value)}
              className="h-8 text-xs"
            />
          </div>
        ) : (
          <>
            <div>{w.fullName}</div>
            <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
              {w.specialty}
            </div>
          </>
        ),
    },
    {
      id: "phone",
      header: "Teléfono",
      cellClassName: "tabular-nums text-[var(--muted-foreground)]",
      cell: (w) =>
        editingWorkerId === w.id ? (
          <TextInput
            value={editWorkerPhone}
            placeholder="Teléfono"
            aria-label="Teléfono del maestro"
            onChange={(e) => setEditWorkerPhone(e.target.value)}
            className="h-8 text-xs w-32"
          />
        ) : (
          w.phone || "—"
        ),
    },
    {
      id: "rate",
      header: "Por día",
      align: "right",
      cell: (w) => (
        <MoneyInput
          size="sm"
          align="right"
          value={w.dailyRate}
          ariaLabel={`Tarifa diaria ${w.fullName}`}
          className="w-24 ml-auto"
          onChange={(amt) => updateWorker(w.id, { dailyRate: amt })}
        />
      ),
    },
    {
      id: "actions",
      header: "",
      align: "right",
      widthClass: "w-20",
      cell: (w) =>
        editingWorkerId === w.id ? (
          <div className="inline-flex items-center justify-end gap-0.5">
            <button
              type="button"
              aria-label="Guardar maestro"
              onClick={() => saveEditWorker(w.id)}
              className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--success)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <Check size={15} weight="bold" />
            </button>
            <button
              type="button"
              aria-label="Cancelar edición"
              onClick={() => setEditingWorkerId(null)}
              className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <div className="inline-flex items-center justify-end gap-0.5">
            <button
              type="button"
              aria-label={`Editar ${w.fullName}`}
              title="Editar maestro"
              onClick={() => startEditWorker(w)}
              className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <PencilSimple size={14} />
            </button>
            <button
              type="button"
              aria-label={`Eliminar ${w.fullName}`}
              title="Eliminar maestro"
              onClick={() => handleDeleteWorker(w)}
              className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <Trash size={14} />
            </button>
          </div>
        ),
    },
  ];

  return (
    <div>
      <PageHeader title="Servicios y maestros" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Service Catalog */}
        <Panel className="overflow-hidden">
          <PanelHeader
            title="Servicios (precios referenciales)"
            right={
              <span className="hidden sm:inline text-xs text-[var(--muted-foreground)]">
                Editables en cada proyecto
              </span>
            }
          />

          <DataTable
            data={snapshot.catalog}
            columns={catalogColumns}
            keyExtractor={(item) => item.id}
            compact
            emptyText="Sin servicios en el catálogo"
            renderMobileCard={(item) => {
              const isEd = editingSvcId === item.id;
              return (
                <div className="space-y-2.5">
                  {isEd ? (
                    <div className="space-y-2">
                      <TextInput
                        value={editSvcName}
                        aria-label="Nombre del servicio"
                        onChange={(e) => setEditSvcName(e.target.value)}
                        className="h-9 text-sm"
                      />
                      <div className="grid grid-cols-12 gap-2">
                        <div className="col-span-8">
                          <Select
                            compact
                            aria-label="Sección"
                            value={editSvcSection}
                            onChange={(e) => setEditSvcSection(e.target.value)}
                          >
                            {DEFAULT_QUOTE_SECTIONS.map((sec) => (
                              <option key={sec} value={sec}>
                                {sec}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div className="col-span-4">
                          <Select
                            compact
                            aria-label="Unidad"
                            value={editSvcUnit}
                            onChange={(e) => setEditSvcUnit(e.target.value)}
                          >
                            {SERVICE_UNITS.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingSvcId(null)}
                        >
                          Cancelar
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => saveEditService(item.id)}
                        >
                          Guardar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-medium truncate">
                            {item.name}
                          </span>
                          <span className="text-xs text-[var(--muted-foreground)] px-1.5 py-0.5 rounded bg-[var(--background)] border border-[var(--border)] shrink-0">
                            {item.unit}
                          </span>
                        </div>
                        {item.defaultSection ? (
                          <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                            {item.defaultSection}
                          </div>
                        ) : null}
                      </div>
                      <div className="inline-flex items-center gap-0.5 -mr-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`Editar ${item.name}`}
                          onClick={() => startEditService(item)}
                          className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                        >
                          <PencilSimple size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Eliminar ${item.name}`}
                          onClick={() => handleDeleteService(item)}
                          className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="text-[11px] text-[var(--muted-foreground)] mb-1">
                        Cobro ref.
                      </div>
                      <MoneyInput
                        size="sm"
                        align="right"
                        value={item.referencePrice}
                        ariaLabel={`Cobro referencial ${item.name}`}
                        onChange={(amt) =>
                          updateCatalogItem(item.id, { referencePrice: amt })
                        }
                      />
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--muted-foreground)] mb-1">
                        Maestro ref.
                      </div>
                      <MoneyInput
                        size="sm"
                        align="right"
                        value={item.referenceWorkerCost}
                        ariaLabel={`Costo maestro referencial ${item.name}`}
                        onChange={(amt) =>
                          updateCatalogItem(item.id, {
                            referenceWorkerCost: amt,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              );
            }}
          />

          <form
            onSubmit={handleAddService}
            className="p-3 border-t border-[var(--border)] grid grid-cols-12 gap-2 items-center"
          >
            <div className="col-span-12 sm:col-span-6">
              <TextInput
                placeholder="Nuevo servicio"
                value={newSvcName}
                onChange={(e) => setNewSvcName(e.target.value)}
                className="h-9 sm:h-8 text-sm sm:text-xs"
              />
            </div>
            <div className="col-span-7 sm:col-span-4">
              <Select
                compact
                aria-label="Sección"
                value={newSvcSection}
                onChange={(e) => setNewSvcSection(e.target.value)}
              >
                {DEFAULT_QUOTE_SECTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </Select>
            </div>
            <div className="col-span-5 sm:col-span-2">
              <Select
                compact
                aria-label="Unidad"
                value={newSvcUnit}
                onChange={(e) => setNewSvcUnit(e.target.value)}
              >
                {SERVICE_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </Select>
            </div>
            <div className="col-span-6 sm:col-span-4">
              <MoneyInput
                size="sm"
                placeholder="Cobro ref."
                ariaLabel="Cobro referencial"
                value={newSvcPrice}
                onChange={setNewSvcPrice}
              />
            </div>
            <div className="col-span-6 sm:col-span-4">
              <MoneyInput
                size="sm"
                placeholder="Maestro ref."
                ariaLabel="Costo maestro referencial"
                value={newSvcWorkerCost}
                onChange={setNewSvcWorkerCost}
              />
            </div>
            <div className="col-span-12 sm:col-span-4 flex justify-end">
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="w-full"
              >
                <Plus size={13} />
                Agregar servicio
              </Button>
            </div>
          </form>
        </Panel>

        {/* Workers */}
        <Panel className="overflow-hidden">
          <PanelHeader title="Maestros" />

          <DataTable
            data={snapshot.workers}
            columns={workerColumns}
            keyExtractor={(w) => w.id}
            compact
            emptyText="Sin maestros registrados"
            renderMobileCard={(w) => {
              const isEd = editingWorkerId === w.id;
              return (
                <div className="space-y-2.5">
                  {isEd ? (
                    <div className="space-y-2">
                      <TextInput
                        value={editWorkerName}
                        placeholder="Nombre"
                        aria-label="Nombre del maestro"
                        onChange={(e) => setEditWorkerName(e.target.value)}
                        className="h-9 text-sm"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <TextInput
                          value={editWorkerSpec}
                          placeholder="Especialidad"
                          aria-label="Especialidad"
                          onChange={(e) => setEditWorkerSpec(e.target.value)}
                          className="h-9 text-sm"
                        />
                        <TextInput
                          value={editWorkerPhone}
                          placeholder="Teléfono"
                          aria-label="Teléfono"
                          onChange={(e) => setEditWorkerPhone(e.target.value)}
                          className="h-9 text-sm"
                        />
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingWorkerId(null)}
                        >
                          Cancelar
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => saveEditWorker(w.id)}
                        >
                          Guardar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium truncate">
                          {w.fullName}
                        </div>
                        <div className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                          {w.specialty}
                          {w.phone ? ` · ${w.phone}` : ""}
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-0.5 -mr-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`Editar ${w.fullName}`}
                          onClick={() => startEditWorker(w)}
                          className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                        >
                          <PencilSimple size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Eliminar ${w.fullName}`}
                          onClick={() => handleDeleteWorker(w)}
                          className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-[var(--muted-foreground)]">
                      Tarifa por día
                    </span>
                    <MoneyInput
                      size="sm"
                      align="right"
                      value={w.dailyRate}
                      ariaLabel={`Tarifa diaria ${w.fullName}`}
                      className="w-32"
                      onChange={(amt) => updateWorker(w.id, { dailyRate: amt })}
                    />
                  </div>
                </div>
              );
            }}
          />

          <form
            onSubmit={handleAddWorker}
            className="p-3 border-t border-[var(--border)] grid grid-cols-12 gap-2 items-center"
          >
            <div className="col-span-12 sm:col-span-4">
              <TextInput
                placeholder="Nombre"
                value={newWorkerName}
                onChange={(e) => setNewWorkerName(e.target.value)}
                className="h-9 sm:h-8 text-sm sm:text-xs"
              />
            </div>
            <div className="col-span-6 sm:col-span-3">
              <TextInput
                placeholder="Teléfono"
                value={newWorkerPhone}
                onChange={(e) => setNewWorkerPhone(e.target.value)}
                className="h-9 sm:h-8 text-sm sm:text-xs"
              />
            </div>
            <div className="col-span-6 sm:col-span-3">
              <MoneyInput
                size="sm"
                placeholder="Por día"
                ariaLabel="Tarifa diaria"
                value={newWorkerRate}
                onChange={setNewWorkerRate}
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
      </div>
    </div>
  );
}
