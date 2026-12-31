"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "@/components/icons";
import {
  COMMUNE_COMBOBOX_OPTIONS,
  DEFAULT_QUOTE_SECTIONS,
  PROJECT_TYPE_LABELS,
  SERVICE_UNITS,
} from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Drawer } from "@/components/ui/drawer";
import { MoneyInput } from "@/components/ui/money-input";
import { Field, SegmentedControl, TextInput } from "@/components/ui/primitives";
import { Select } from "@/components/ui/select";
import { useApp, type PendingProjectDraft } from "@/contexts/app-context";
import {
  daysBetween,
  formatMoney,
  serviceEstimatedLabor,
  serviceSubtotal,
} from "@/domain/finance";
import type { ProjectType } from "@/domain/types";
import { addDaysIsoDate, createClientId, todayIsoDate } from "@/lib/utils";
import { extractFieldErrors, projectInputSchema } from "@/lib/validation";

interface DraftServiceRow {
  rowKey: string;
  catalogId: string | null;
  itemCode: string;
  area: string;
  section: string;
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
    updateProject,
    createCatalogItem,
    showToast,
  } = useApp();

  const isOpen = drawer?.type === "project";
  const editingProject = drawer?.editId
    ? snapshot.projects.find((p) => p.id === drawer.editId)
    : undefined;
  const isEditing = Boolean(editingProject);

  const initialState = React.useMemo(() => {
    if (editingProject) {
      return {
        clientId: editingProject.clientId,
        projectType: editingProject.projectType,
        title: editingProject.title,
        quoteTitle:
          editingProject.quoteTitle || snapshot.settings.defaultQuoteTitle,
        address: editingProject.address,
        commune: editingProject.commune,
        startDate: editingProject.startDate,
        estimatedEndDate: editingProject.estimatedEndDate,
        reservePct: editingProject.reservePct,
        includeIva: editingProject.includeIva,
        ivaPct: editingProject.ivaPct || snapshot.settings.defaultIvaPct,
        conditionsText: (
          editingProject.quoteConditions.length > 0
            ? editingProject.quoteConditions
            : snapshot.settings.defaultQuoteConditions
        ).join("\n"),
        advancePayment: 0,
        notes: editingProject.notes,
        services: [] as DraftServiceRow[],
      };
    }

    if (pendingProjectDraft) {
      const sc = snapshot.clients.find(
        (c) => c.id === pendingProjectDraft.clientId
      );
      return {
        clientId: pendingProjectDraft.clientId,
        projectType: (sc?.kind === "contratista"
          ? "subcontrato"
          : "directo") as ProjectType,
        title: pendingProjectDraft.title,
        quoteTitle: snapshot.settings.defaultQuoteTitle,
        address: pendingProjectDraft.address,
        commune: pendingProjectDraft.commune,
        startDate: pendingProjectDraft.startDate,
        estimatedEndDate: pendingProjectDraft.estimatedEndDate,
        reservePct: pendingProjectDraft.reservePct,
        includeIva: false,
        ivaPct: snapshot.settings.defaultIvaPct,
        conditionsText: snapshot.settings.defaultQuoteConditions.join("\n"),
        advancePayment: pendingProjectDraft.advancePayment,
        notes: "",
        services: pendingProjectDraft.services.map((s, idx) => ({
          rowKey: `restored-${idx}`,
          catalogId: s.catalogId,
          itemCode: "",
          area: "Primer Piso",
          section: s.section || "Instalación",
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
      projectType: (isContractor ? "subcontrato" : "directo") as ProjectType,
      title: "",
      quoteTitle: snapshot.settings.defaultQuoteTitle,
      address: isContractor ? "" : sc?.address ?? "",
      commune: isContractor ? "" : sc?.commune ?? "",
      startDate: start,
      estimatedEndDate: addDaysIsoDate(start, 4),
      reservePct: snapshot.settings.defaultReservePct,
      includeIva: false,
      ivaPct: snapshot.settings.defaultIvaPct,
      conditionsText: snapshot.settings.defaultQuoteConditions.join("\n"),
      advancePayment: 0,
      notes: "",
      services: [
        {
          rowKey: "row-0",
          catalogId: firstCat?.id ?? null,
          itemCode: "1.1",
          area: "Primer Piso",
          section: firstCat?.defaultSection ?? "Instalación",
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
    editingProject,
    pendingProjectDraft,
    drawer?.clientId,
    snapshot.clients,
    snapshot.catalog,
    snapshot.settings,
  ]);

  const [clientId, setClientId] = React.useState(() => initialState.clientId);
  const [projectType, setProjectType] = React.useState<ProjectType>(
    () => initialState.projectType
  );
  const [title, setTitle] = React.useState(() => initialState.title);
  const [quoteTitle, setQuoteTitle] = React.useState(
    () => initialState.quoteTitle
  );
  const [address, setAddress] = React.useState(() => initialState.address);
  const [commune, setCommune] = React.useState(() => initialState.commune);
  const [startDate, setStartDate] = React.useState(() => initialState.startDate);
  const [estimatedEndDate, setEstimatedEndDate] = React.useState(
    () => initialState.estimatedEndDate
  );
  const [reservePct, setReservePct] = React.useState(
    () => initialState.reservePct
  );
  const [includeIva, setIncludeIva] = React.useState(
    () => initialState.includeIva
  );
  const [ivaPct] = React.useState(() => initialState.ivaPct);
  const [conditionsText, setConditionsText] = React.useState(
    () => initialState.conditionsText
  );
  const [advancePayment, setAdvancePayment] = React.useState(
    () => initialState.advancePayment
  );
  const [notes, setNotes] = React.useState(() => initialState.notes);
  const [services, setServices] = React.useState<DraftServiceRow[]>(
    () => initialState.services
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  const priceInputRefs = React.useRef<Record<string, HTMLInputElement | null>>({});

  React.useEffect(() => {
    if (!isEditing && pendingProjectDraft) {
      setPendingProjectDraft(null);
    }
  }, [isEditing, pendingProjectDraft, setPendingProjectDraft]);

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

  const subtotalNet = services.reduce((acc, s) => acc + serviceSubtotal(s), 0);
  const ivaAmount = includeIva ? Math.round(subtotalNet * (ivaPct / 100)) : 0;
  const total = subtotalNet + ivaAmount;
  const laborEst = services.reduce((acc, s) => acc + serviceEstimatedLabor(s), 0);
  const reserve = Math.round(subtotalNet * ((reservePct || 0) / 100));
  const estNet = subtotalNet - laborEst - reserve;
  const days = daysBetween(startDate, estimatedEndDate);

  const stashDraftForClientCreation = (prefillName: string) => {
    if (isEditing) return;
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
        section: s.section,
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
    if (nextClient && !isEditing) {
      const isContractor = nextClient.kind === "contratista";
      setProjectType(isContractor ? "subcontrato" : "directo");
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
              section: cat.defaultSection ?? row.section,
              name: cat.name,
              unit: cat.unit,
              qty: cat.unit === "global" ? 1 : row.qty,
              qtyInput: cat.unit === "global" ? "1" : row.qtyInput,
              unitPrice: cat.referencePrice,
              workerUnitCost:
                row.workerUnitCost > 0 ? cat.referenceWorkerCost : 0,
            }
          : row
      )
    );
  };

  const handleCreateService = async (
    index: number,
    name: string,
    unit: string
  ) => {
    const currentSection = services[index]?.section || "Instalación";
    const created = await createCatalogItem({
      name,
      defaultSection: currentSection,
      unit,
      referencePrice: 0,
      referenceWorkerCost: 0,
    });
    const rowKey = services[index]?.rowKey;
    updateRow(index, {
      catalogId: created.id,
      section: created.defaultSection ?? currentSection,
      name: created.name,
      unit: created.unit,
      qty: created.unit === "global" ? 1 : 1,
      qtyInput: "1",
      unitPrice: 0,
      workerUnitCost: 0,
    });
    showToast(`Servicio "${created.name}" agregado al catálogo`);
    if (rowKey) {
      window.setTimeout(() => priceInputRefs.current[rowKey]?.focus(), 30);
    }
  };

  const handleAddRow = () => {
    const lastRow = services[services.length - 1];
    const lastSection = lastRow?.section || "Instalación";
    const lastArea = lastRow?.area || "Primer Piso";
    const usedIds = new Set(services.map((s) => s.catalogId));
    const nextCat =
      snapshot.catalog.find((c) => !usedIds.has(c.id)) ?? snapshot.catalog[0];
    setServices((prev) => [
      ...prev,
      {
        rowKey: `row-${prev.length}-${Date.now()}`,
        catalogId: nextCat?.id ?? null,
        itemCode: `1.${prev.length + 1}`,
        area: lastArea,
        section: nextCat?.defaultSection ?? lastSection,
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

  const parseConditions = () =>
    conditionsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

  const handleSave = async () => {
    const parsedConditions = projectType === "directo" ? parseConditions() : [];

    if (editingProject) {
      const nextErrors: Record<string, string> = {};
      if (!clientId) nextErrors.clientId = "Selecciona un cliente";
      if (title.trim().length < 2)
        nextErrors.title = "Ingresa el nombre de la obra";
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        return;
      }

      setSaving(true);
      try {
        const nextEps =
          projectType === "subcontrato" && (editingProject.eps?.length ?? 0) === 0
            ? [
                {
                  id: createClientId("ep"),
                  number: 1,
                  label: "EP 1",
                  date: startDate,
                },
              ]
            : undefined;
        await updateProject(editingProject.id, {
          clientId,
          projectType,
          title,
          quoteTitle,
          address,
          commune,
          startDate,
          estimatedEndDate,
          reservePct: Math.max(0, Math.min(50, reservePct || 0)),
          includeIva,
          ivaPct,
          quoteConditions: parsedConditions,
          ...(nextEps ? { eps: nextEps } : {}),
          notes,
        });
        closeDrawer();
        showToast("Proyecto actualizado");
      } finally {
        setSaving(false);
      }
      return;
    }

    const parsed = projectInputSchema.safeParse({
      clientId,
      projectType,
      title,
      quoteTitle,
      address,
      commune,
      startDate,
      estimatedEndDate,
      reservePct,
      includeIva,
      ivaPct,
      quoteConditions: parsedConditions,
      measurements: [],
      eps:
        projectType === "subcontrato"
          ? [
              {
                id: createClientId("ep"),
                number: 1,
                label: "EP 1",
                date: startDate,
              },
            ]
          : [],
      advancePayment,
      notes,
      services: services.map((s) => ({
        catalogId: s.catalogId,
        itemCode: projectType === "subcontrato" ? s.itemCode : undefined,
        area: projectType === "subcontrato" ? s.area || "Primer Piso" : undefined,
        section: s.section,
        name: s.name,
        qty: s.unit === "global" ? 1 : s.qty,
        unit: s.unit,
        unitPrice: s.unitPrice,
        workerUnitCost: s.workerUnitCost,
        note: s.note,
      })),
    });

    if (!parsed.success || total <= 0) {
      const nextErrors = parsed.success ? {} : extractFieldErrors(parsed.error);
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
      title={isEditing ? "Editar proyecto" : "Nuevo proyecto"}
      onClose={closeDrawer}
      widthClass={isEditing ? "max-w-[560px]" : "max-w-[740px]"}
      summary={
        isEditing ? undefined : (
          <div className="flex items-baseline gap-4 flex-wrap">
            <div>
              <div className="text-xs text-[var(--muted-foreground)]">
                {includeIva ? `Total (+ IVA ${ivaPct}%)` : `Total (sin IVA)`}
              </div>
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
              <div className="text-xs text-[var(--muted-foreground)]">
                Reserva
              </div>
              <div className="text-[13px] tabular-nums">
                {formatMoney(reserve)}
              </div>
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
                  laborEst > 0
                    ? estNet
                    : Math.max(0, total - (advancePayment || 0))
                )}
              </div>
            </div>
          </div>
        )
      }
      actions={
        <>
          <Button variant="ghost" onClick={closeDrawer}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={saving} onClick={handleSave}>
            {isEditing ? "Guardar cambios" : "Crear proyecto"}
          </Button>
        </>
      }
    >
      {/* Cliente y Modalidad */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[var(--muted-foreground)]">
            Cliente y modalidad
          </div>
          <SegmentedControl
            value={projectType}
            onChange={setProjectType}
            options={[
              { value: "directo", label: PROJECT_TYPE_LABELS.directo },
              { value: "subcontrato", label: PROJECT_TYPE_LABELS.subcontrato },
            ]}
          />
        </div>
        <Combobox
          id="pj-client"
          value={clientId}
          displayValue={selectedClient?.fullName ?? ""}
          options={clientOptions}
          placeholder="Buscar o registrar cliente..."
          creatable={!isEditing}
          createPrefix="Nuevo cliente"
          invalid={Boolean(errors.clientId)}
          onSelect={(opt) => handleSelectClient(opt.id)}
          onCreate={(name) => stashDraftForClientCreation(name)}
        />
        {errors.clientId ? (
          <div className="text-xs text-[var(--error)]">{errors.clientId}</div>
        ) : null}
        {selectedClient && (
          <div className="text-xs text-[var(--muted-foreground)]">
            {selectedClient.rut ? `RUT ${selectedClient.rut} · ` : ""}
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
            placeholder="Instalación pisos primer y segundo piso"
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
              options={COMMUNE_COMBOBOX_OPTIONS}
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
            hint={
              days > 0
                ? `${days} ${days === 1 ? "día" : "días"}`
                : "Revisa las fechas"
            }
          >
            <TextInput
              id="pj-end"
              type="date"
              value={estimatedEndDate}
              onChange={(e) => setEstimatedEndDate(e.target.value)}
            />
          </Field>
        </div>

        {isEditing ? (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field id="pj-reserve-edit" label="Reserva para arreglos">
                <div className="relative">
                  <TextInput
                    id="pj-reserve-edit"
                    type="number"
                    min={0}
                    max={50}
                    value={reservePct}
                    onChange={(e) =>
                      setReservePct(Number(e.target.value) || 0)
                    }
                    className="tabular-nums pr-8"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)]">
                    %
                  </span>
                </div>
              </Field>
              <Field id="pj-notes-edit" label="Notas internas" optional>
                <TextInput
                  id="pj-notes-edit"
                  value={notes}
                  placeholder="Horario de acceso, observaciones..."
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
            </div>

            {projectType === "directo" ? (
              <>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                  <span className="text-xs font-medium">Impuesto en presupuesto</span>
                  <SegmentedControl
                    value={includeIva ? "con_iva" : "sin_iva"}
                    onChange={(v) => setIncludeIva(v === "con_iva")}
                    options={[
                      { value: "sin_iva", label: `Sin IVA (${ivaPct}%)` },
                      { value: "con_iva", label: `+ IVA (${ivaPct}%)` },
                    ]}
                  />
                </div>
                <Field id="pj-qtitle-edit" label="Encabezado del presupuesto">
                  <TextInput
                    id="pj-qtitle-edit"
                    value={quoteTitle}
                    onChange={(e) => setQuoteTitle(e.target.value)}
                  />
                </Field>
                <Field
                  id="pj-conds-edit"
                  label="Condiciones del presupuesto"
                  hint="Una condición por línea"
                >
                  <textarea
                    id="pj-conds-edit"
                    rows={3}
                    value={conditionsText}
                    onChange={(e) => setConditionsText(e.target.value)}
                    className="w-full p-2.5 rounded-md border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--foreground)] text-base sm:text-[13px] focus:outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-soft)]"
                  />
                </Field>
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Servicios & Cobro (solo al crear) */}
      {!isEditing ? (
        <>
          <div className="space-y-3 pt-5 border-t border-[var(--border)]">
            <div className="flex items-baseline justify-between gap-2 flex-wrap">
              <span className="text-xs font-semibold text-[var(--muted-foreground)]">
                {projectType === "subcontrato"
                  ? "Partidas a precio fijo"
                  : "Servicios y partidas"}
              </span>
              <span className="text-xs text-[var(--muted-foreground)]">
                {projectType === "subcontrato"
                  ? "Precios definidos por el contratista · avanzarás por EP"
                  : "Agrupa por sección y edita precios unitarios o globales"}
              </span>
            </div>

            {services.map((row, idx) => {
              const isGlobal = row.unit === "global";
              const cat = row.catalogId
                ? snapshot.catalog.find((c) => c.id === row.catalogId)
                : undefined;
              const diffRef = Boolean(
                cat &&
                  cat.referencePrice > 0 &&
                  row.unitPrice !== cat.referencePrice
              );

              return (
                <div
                  key={row.rowKey}
                  className="rounded-md border border-[var(--border)] p-3 space-y-2.5"
                >
                  {/* Section (& Area/Code for subcontract) & Delete row */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      {projectType === "subcontrato" ? (
                        <>
                          <TextInput
                            aria-label="Código de partida"
                            value={row.itemCode}
                            placeholder="Cód."
                            onChange={(e) =>
                              updateRow(idx, { itemCode: e.target.value })
                            }
                            className="!w-16 !h-8 font-mono text-xs"
                          />
                          <TextInput
                            aria-label="Bloque o área"
                            value={row.area}
                            placeholder="Bloque (ej: Primer Piso)"
                            onChange={(e) =>
                              updateRow(idx, { area: e.target.value })
                            }
                            className="!w-36 !h-8 text-xs"
                          />
                        </>
                      ) : null}
                      <div className="w-44">
                        <Select
                          compact
                          aria-label="Sección"
                          value={row.section}
                          onChange={(e) =>
                            updateRow(idx, { section: e.target.value })
                          }
                        >
                          {DEFAULT_QUOTE_SECTIONS.map((sec) => (
                            <option key={sec} value={sec}>
                              {sec}
                            </option>
                          ))}
                          {!DEFAULT_QUOTE_SECTIONS.includes(row.section) &&
                          row.section ? (
                            <option value={row.section}>{row.section}</option>
                          ) : null}
                        </Select>
                      </div>
                    </div>
                    {services.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        aria-label="Quitar servicio"
                        className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>

                  {/* Service, Qty, Unit Price, Subtotal */}
                  <div className="grid grid-cols-12 gap-2 items-start">
                    <div className="col-span-12 sm:col-span-5">
                      <label className="block text-xs text-[var(--muted-foreground)] mb-1">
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
                        onCreate={(name, unit) =>
                          handleCreateService(idx, name, unit)
                        }
                      />
                    </div>

                    <div className="col-span-5 sm:col-span-2">
                      <label className="block text-xs text-[var(--muted-foreground)] mb-1">
                        {isGlobal ? "Modalidad" : "Cantidad"}
                      </label>
                      {isGlobal ? (
                        <div className="h-10 sm:h-9 px-2.5 rounded-md border border-[var(--border)] bg-[var(--sidebar)]/60 flex items-center text-xs text-[var(--muted-foreground)]">
                          Global
                        </div>
                      ) : (
                        <div className="relative">
                          <TextInput
                            inputMode="decimal"
                            aria-label="Cantidad"
                            value={row.qtyInput}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const numVal =
                                parseFloat(
                                  raw.replace(/\s/g, "").replace(",", ".")
                                ) || 0;
                              updateRow(idx, { qtyInput: raw, qty: numVal });
                            }}
                            className="tabular-nums pr-11"
                          />
                          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)]">
                            {row.unit}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="col-span-7 sm:col-span-3">
                      <label className="block text-xs text-[var(--muted-foreground)] mb-1">
                        {isGlobal ? "Monto global" : "Cobro unit."}
                      </label>
                      <MoneyInput
                        ref={(el) => {
                          priceInputRefs.current[row.rowKey] = el;
                        }}
                        value={row.unitPrice}
                        ariaLabel={isGlobal ? "Monto global" : "Cobro unitario"}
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

                    <div className="col-span-12 sm:col-span-2 flex items-center justify-between sm:flex-col sm:items-end sm:justify-start pt-1 sm:pt-0 border-t border-[var(--border)] sm:border-0">
                      <span className="text-xs text-[var(--muted-foreground)] sm:mb-1">
                        Subtotal
                      </span>
                      <div className="tabular-nums text-[13px] font-medium sm:h-9 sm:flex sm:items-center">
                        {formatMoney(serviceSubtotal(row))}
                      </div>
                    </div>
                  </div>

                  {/* Optional Worker Cost + Note */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-5">
                      <MoneyInput
                        value={row.workerUnitCost}
                        ariaLabel="Pago maestro"
                        placeholder={
                          isGlobal
                            ? "Pago maestro total (opcional)"
                            : `Pago maestro / ${row.unit} (opcional)`
                        }
                        onChange={(amt) =>
                          updateRow(idx, { workerUnitCost: amt })
                        }
                      />
                      {cat &&
                      cat.referenceWorkerCost > 0 &&
                      row.workerUnitCost === 0 ? (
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
                            usar ref. {formatMoney(cat.referenceWorkerCost)}
                            {isGlobal ? "" : `/${row.unit}`}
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
                        onChange={(e) =>
                          updateRow(idx, { note: e.target.value })
                        }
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

          <div className="space-y-3 pt-5 border-t border-[var(--border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--muted-foreground)]">
                Cobro y condiciones
              </span>
              {projectType === "directo" ? (
                <SegmentedControl
                  value={includeIva ? "con_iva" : "sin_iva"}
                  onChange={(v) => setIncludeIva(v === "con_iva")}
                  options={[
                    { value: "sin_iva", label: `Sin IVA (${ivaPct}%)` },
                    { value: "con_iva", label: `+ IVA (${ivaPct}%)` },
                  ]}
                />
              ) : null}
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
                    onChange={(e) =>
                      setReservePct(Number(e.target.value) || 0)
                    }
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

            {projectType === "directo" ? (
              <Field
                id="pj-conditions"
                label="Condiciones del presupuesto"
                hint="Una condición por línea"
              >
                <textarea
                  id="pj-conditions"
                  rows={2}
                  value={conditionsText}
                  onChange={(e) => setConditionsText(e.target.value)}
                  className="w-full p-2.5 rounded-md border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--foreground)] text-base sm:text-[13px] focus:outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-soft)]"
                />
              </Field>
            ) : null}
          </div>
        </>
      ) : null}
    </Drawer>
  );
}
