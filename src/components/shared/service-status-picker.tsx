"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { CaretDown, Check, Plus, UserCircle, X } from "@/components/icons";
import { SERVICE_STATUS_META } from "@/components/shared/domain-meta";
import type { ServiceStatus, Worker } from "@/domain/types";
import { cn, normalizeText } from "@/lib/utils";

const STATUS_OPTIONS: {
  value: ServiceStatus;
  label: string;
  hint: string;
  color: string;
}[] = [
  {
    value: "pendiente",
    label: SERVICE_STATUS_META.pendiente.label,
    hint: "Sin asignar aún",
    color: SERVICE_STATUS_META.pendiente.color,
  },
  {
    value: "asignado",
    label: SERVICE_STATUS_META.asignado.label,
    hint: "Asignar a un maestro",
    color: SERVICE_STATUS_META.asignado.color,
  },
  {
    value: "en_curso",
    label: SERVICE_STATUS_META.en_curso.label,
    hint: "Trabajando en obra",
    color: SERVICE_STATUS_META.en_curso.color,
  },
  {
    value: "completado",
    label: SERVICE_STATUS_META.completado.label,
    hint: "Trabajo terminado",
    color: SERVICE_STATUS_META.completado.color,
  },
];

export function ServiceStatusPicker({
  status,
  assignedWorkerId,
  workers,
  onChange,
  onCreateWorker,
}: {
  status: ServiceStatus;
  assignedWorkerId?: string | null;
  workers: Worker[];
  onChange: (
    nextStatus: ServiceStatus,
    nextWorkerId: string | null
  ) => Promise<void> | void;
  onCreateWorker?: (fullName: string) => Promise<Worker>;
}) {
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const popoverRef = React.useRef<HTMLDivElement>(null);
  const newWorkerInputRef = React.useRef<HTMLInputElement>(null);

  const [open, setOpen] = React.useState(false);
  const [activeStatus, setActiveStatus] = React.useState<ServiceStatus>(status);
  const [workerQuery, setWorkerQuery] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [pos, setPos] = React.useState<{
    top: number;
    left: number;
    openUp: boolean;
  } | null>(null);

  const meta = SERVICE_STATUS_META[status];
  const assignedWorker = assignedWorkerId
    ? workers.find((w) => w.id === assignedWorkerId)
    : undefined;

  const updatePosition = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popWidth = 264;
    const estHeight = 320;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estHeight && rect.top > estHeight;
    const rawLeft = rect.left;
    const left = Math.max(
      12,
      Math.min(rawLeft, window.innerWidth - popWidth - 12)
    );
    setPos({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      openUp,
    });
  }, []);

  React.useEffect(() => {
    if (!open) return;
    updatePosition();

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onScrollOrResize = () => updatePosition();

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open, updatePosition]);

  const handleToggleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open) {
      setActiveStatus(status);
      setWorkerQuery("");
    }
    setOpen((prev) => !prev);
  };

  const handleSelectStatus = async (next: ServiceStatus) => {
    setActiveStatus(next);

    if (next === "pendiente") {
      await onChange("pendiente", null);
      setOpen(false);
      return;
    }

    if (next === "completado") {
      await onChange("completado", assignedWorkerId ?? null);
      setOpen(false);
      return;
    }

    // Asignado or En curso -> persist status immediately and show worker picker right inside popover
    await onChange(next, assignedWorkerId ?? null);
    window.requestAnimationFrame(() => {
      updatePosition();
      if (workers.length === 0) {
        newWorkerInputRef.current?.focus();
      }
    });
  };

  const handleAssignWorker = async (workerId: string | null) => {
    const targetStatus: ServiceStatus =
      activeStatus === "en_curso" ? "en_curso" : "asignado";
    await onChange(targetStatus, workerId);
    setOpen(false);
  };

  const handleQuickCreateWorker = async () => {
    const clean = workerQuery.trim();
    if (!clean || !onCreateWorker || creating) return;
    setCreating(true);
    try {
      const created = await onCreateWorker(clean);
      const targetStatus: ServiceStatus =
        activeStatus === "en_curso" ? "en_curso" : "asignado";
      await onChange(targetStatus, created.id);
      setWorkerQuery("");
      setOpen(false);
    } finally {
      setCreating(false);
    }
  };

  const showWorkerSection =
    activeStatus === "asignado" || activeStatus === "en_curso";

  const qNorm = normalizeText(workerQuery);
  const filteredWorkers = workers.filter(
    (w) =>
      !qNorm ||
      normalizeText(`${w.fullName} ${w.specialty}`).includes(qNorm)
  );
  const hasExactMatch = workers.some(
    (w) => normalizeText(w.fullName) === qNorm
  );

  return (
    <div className="inline-flex flex-col items-start gap-0.5">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggleOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Cambiar estado o asignar maestro"
        className={cn(
          "inline-flex items-center gap-1.5 h-7 px-2 -ml-2 rounded-md border text-xs transition-colors cursor-pointer whitespace-nowrap",
          open
            ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--foreground)]"
            : "border-transparent hover:border-[var(--input-border)] hover:bg-[var(--surface-hover)] text-[var(--foreground)]"
        )}
      >
        <span
          className="w-[7px] h-[7px] rounded-full shrink-0"
          style={{ backgroundColor: meta.color }}
        />
        <span>{meta.label}</span>
        <CaretDown
          size={11}
          className="text-[var(--muted-foreground)] shrink-0"
        />
      </button>

      {assignedWorker ? (
        <button
          type="button"
          onClick={handleToggleOpen}
          className="inline-flex items-center gap-1 text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer transition-colors max-w-[140px]"
          title={`Maestro: ${assignedWorker.fullName}`}
        >
          <UserCircle size={12} className="shrink-0" />
          <span className="truncate">{assignedWorker.fullName}</span>
        </button>
      ) : status === "asignado" ? (
        <button
          type="button"
          onClick={handleToggleOpen}
          className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer hover:underline"
          style={{ color: "var(--warning)" }}
        >
          <UserCircle size={12} className="shrink-0" />
          <span>Elegir maestro</span>
        </button>
      ) : null}

      {open && pos && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={popoverRef}
              role="dialog"
              aria-label="Estado y maestro del servicio"
              style={{
                position: "fixed",
                top: pos.top,
                left: pos.left,
                transform: pos.openUp ? "translateY(-100%)" : undefined,
                width: 264,
              }}
              className="z-[85] rounded-lg border border-[var(--border)] bg-[var(--popover)] text-[var(--foreground)] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Status Options */}
              <div className="p-1.5">
                <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  Estado
                </div>
                {STATUS_OPTIONS.map((opt) => {
                  const selected = activeStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectStatus(opt.value)}
                      className={cn(
                        "w-full px-2 py-1.5 rounded-md flex items-center justify-between gap-2 text-left transition-colors cursor-pointer",
                        selected
                          ? "bg-[var(--brand-soft)] text-[var(--foreground)]"
                          : "hover:bg-[var(--surface-hover)]"
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: opt.color }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-medium leading-tight">
                            {opt.label}
                          </div>
                          <div className="text-[11px] text-[var(--muted-foreground)] leading-tight">
                            {opt.hint}
                          </div>
                        </div>
                      </div>
                      {selected ? (
                        <Check
                          size={13}
                          weight="bold"
                          className="text-[var(--brand)] shrink-0"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* Worker Assignment Section */}
              {showWorkerSection ? (
                <div className="border-t border-[var(--border)] bg-[var(--sidebar)]/40 p-2 space-y-2">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                      Maestro asignado
                    </span>
                    {assignedWorkerId ? (
                      <button
                        type="button"
                        onClick={() => handleAssignWorker(null)}
                        className="inline-flex items-center gap-0.5 text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                      >
                        <X size={10} />
                        Quitar
                      </button>
                    ) : null}
                  </div>

                  {/* Quick filter / add worker input */}
                  <div className="flex items-center gap-1">
                    <input
                      ref={newWorkerInputRef}
                      type="text"
                      value={workerQuery}
                      placeholder={
                        workers.length > 0
                          ? "Buscar o agregar maestro..."
                          : "Nombre del maestro..."
                      }
                      onChange={(e) => setWorkerQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (filteredWorkers.length === 1 && hasExactMatch) {
                            handleAssignWorker(filteredWorkers[0].id);
                          } else if (workerQuery.trim() && onCreateWorker) {
                            handleQuickCreateWorker();
                          }
                        }
                      }}
                      className="flex-1 min-w-0 h-8 px-2.5 rounded-md border border-[var(--input-border)] bg-[var(--input-bg)] text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/70 focus:outline-none focus:border-[var(--brand)]"
                    />
                    {workerQuery.trim() && !hasExactMatch && onCreateWorker ? (
                      <button
                        type="button"
                        disabled={creating}
                        onClick={handleQuickCreateWorker}
                        title="Agregar y asignar maestro"
                        className="h-8 px-2 rounded-md bg-[var(--brand-solid)] text-white hover:bg-[var(--brand-hover)] inline-flex items-center gap-1 text-xs font-medium cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        <Plus size={12} />
                        Crear
                      </button>
                    ) : null}
                  </div>

                  {/* Existing Workers List */}
                  {filteredWorkers.length > 0 ? (
                    <div className="max-h-36 overflow-y-auto space-y-0.5">
                      {filteredWorkers.map((w) => {
                        const isAssigned = assignedWorkerId === w.id;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => handleAssignWorker(w.id)}
                            className={cn(
                              "w-full px-2 py-1.5 rounded-md flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer",
                              isAssigned
                                ? "bg-[var(--brand-soft)] text-[var(--foreground)] font-medium"
                                : "hover:bg-[var(--surface-hover)] text-[var(--foreground)]"
                            )}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <UserCircle
                                size={15}
                                className="text-[var(--muted-foreground)] shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="truncate">{w.fullName}</div>
                                {w.specialty ? (
                                  <div className="text-[11px] text-[var(--muted-foreground)] truncate">
                                    {w.specialty}
                                  </div>
                                ) : null}
                              </div>
                            </div>
                            {isAssigned ? (
                              <Check
                                size={13}
                                weight="bold"
                                className="text-[var(--brand)] shrink-0"
                              />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : workers.length === 0 ? (
                    <div className="text-[11px] text-[var(--muted-foreground)] px-0.5">
                      Escribe el nombre de un maestro arriba y presiona{" "}
                      <strong className="text-[var(--foreground)]">Crear</strong>{" "}
                      para guardarlo y asignarlo.
                    </div>
                  ) : (
                    <div className="text-[11px] text-[var(--muted-foreground)] px-0.5">
                      No existe ese maestro. Presiona{" "}
                      <strong className="text-[var(--foreground)]">Crear</strong>{" "}
                      para agregarlo.
                    </div>
                  )}
                </div>
              ) : null}
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
