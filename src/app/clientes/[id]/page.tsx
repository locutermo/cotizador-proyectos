"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  CaretRight,
  EnvelopeSimple,
  MapPin,
  PencilSimple,
  Phone,
  Plus,
  Trash,
} from "@/components/icons";
import {
  CLIENT_TYPE_LABELS,
  PROJECT_STATUS_META,
} from "@/components/shared/domain-meta";
import { ProjectServicesList } from "@/components/shared/project-services-list";
import { WhatsAppButton } from "@/components/shared/whatsapp-button";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  PageHeader,
  Panel,
  StatGrid,
  StatusDot,
} from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import {
  calculateClientStats,
  calculateProjectFinancials,
  formatMoney,
  formatShortDateWithYear,
} from "@/domain/finance";

export default function ClienteDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { snapshot, openDrawer, deleteClient, confirm, showToast } = useApp();

  const client = snapshot.clients.find((c) => c.id === params.id);

  if (!client) {
    return (
      <Panel>
        <EmptyState
          text="Cliente no encontrado"
          action={
            <Button variant="outline" onClick={() => router.push("/clientes")}>
              Volver a clientes
            </Button>
          }
        />
      </Panel>
    );
  }

  const stats = calculateClientStats(
    client.id,
    snapshot.projects,
    snapshot.expenses,
    snapshot.payments
  );

  const sortedProjects = [...stats.projects].sort((a, b) =>
    b.startDate.localeCompare(a.startDate)
  );

  const handleDelete = async () => {
    const extra =
      stats.projectCount > 0
        ? ` Tiene ${stats.projectCount} ${
            stats.projectCount === 1 ? "proyecto activo" : "proyectos activos"
          } que mantendrán su historial.`
        : "";
    const ok = await confirm({
      title: "Eliminar cliente",
      description: `Se archivará a "${client.fullName}".${extra} Podrás restaurarlo desde Configuración.`,
      confirmLabel: "Eliminar cliente",
      variant: "danger",
    });
    if (!ok) return;
    await deleteClient(client.id);
    showToast("Cliente eliminado");
    router.push("/clientes");
  };

  return (
    <div>
      <PageHeader
        title={client.fullName}
        breadcrumb={
          <>
            <Link href="/clientes" className="hover:underline">
              Clientes
            </Link>
            <CaretRight size={12} />
            <span>
              {client.code} · {CLIENT_TYPE_LABELS[client.kind]}
            </span>
          </>
        }
        actions={
          <>
            {client.phone ? <WhatsAppButton phone={client.phone} /> : null}
            <Button
              variant="primary"
              onClick={() => openDrawer("project", { clientId: client.id })}
            >
              <Plus size={15} />
              Nuevo proyecto
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Editar cliente"
              title="Editar cliente"
              onClick={() => openDrawer("client", { editId: client.id })}
            >
              <PencilSimple size={15} />
            </Button>
            <Button
              variant="danger"
              size="icon"
              aria-label="Eliminar cliente"
              title="Eliminar cliente"
              onClick={handleDelete}
            >
              <Trash size={15} />
            </Button>
          </>
        }
        meta={
          <>
            {client.rut ? (
              <span className="tabular-nums">RUT {client.rut}</span>
            ) : null}
            {client.phone ? (
              <span className="inline-flex items-center gap-1.5">
                <Phone size={14} />
                {client.phone}
              </span>
            ) : null}
            {client.email ? (
              <span className="inline-flex items-center gap-1.5">
                <EnvelopeSimple size={14} />
                {client.email}
              </span>
            ) : null}
            {client.address || client.commune ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} />
                {[client.address, client.commune].filter(Boolean).join(", ")}
              </span>
            ) : null}
          </>
        }
      />

      {client.notes ? (
        <div className="mb-4 px-4 py-3 rounded-md border border-[var(--border)] bg-[var(--card)] text-[13px] text-[var(--muted-foreground)]">
          {client.notes}
        </div>
      ) : null}

      <StatGrid
        items={[
          {
            label: "Proyectos",
            value: String(stats.projectCount),
            sub: `${stats.totalServices} servicios`,
          },
          {
            label: "Acordado",
            value: formatMoney(stats.totalCharged),
          },
          {
            label: "Te quedó",
            value: formatMoney(stats.totalNetProfit),
            accentColor: "var(--success)",
          },
          {
            label: "Saldo por cobrar",
            value:
              stats.pendingToCollect > 0
                ? formatMoney(stats.pendingToCollect)
                : "—",
            accentColor:
              stats.pendingToCollect > 0 ? "var(--warning)" : undefined,
          },
        ]}
      />

      <h2 className="text-[13px] font-semibold mt-6 mb-3">
        Proyectos y servicios
      </h2>

      {sortedProjects.length > 0 ? (
        <div className="space-y-3">
          {sortedProjects.map((proj) => {
            const fin = calculateProjectFinancials(
              proj,
              snapshot.expenses,
              snapshot.payments
            );
            const st = PROJECT_STATUS_META[proj.status];

            return (
              <Panel key={proj.id} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => router.push(`/proyectos/${proj.id}`)}
                  className="w-full px-3.5 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-left hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
                        {proj.code}
                      </span>
                      <span className="text-[13px] font-medium truncate">
                        {proj.title}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                      {formatShortDateWithYear(proj.startDate)} ·{" "}
                      {proj.workedDays} días · {proj.address}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 sm:gap-4">
                    <StatusDot label={st.label} color={st.color} />
                    <span className="tabular-nums text-[13px] font-medium">
                      {formatMoney(fin.totalCharged)}
                    </span>
                    <CaretRight
                      size={14}
                      className="text-[var(--muted-foreground)]"
                    />
                  </div>
                </button>

                <div className="border-t border-[var(--border)]">
                  <ProjectServicesList
                    services={proj.services}
                    mode="compact"
                  />
                </div>
              </Panel>
            );
          })}
        </div>
      ) : (
        <Panel>
          <EmptyState
            text="Sin proyectos todavía"
            action={
              <Button
                variant="primary"
                onClick={() => openDrawer("project", { clientId: client.id })}
              >
                <Plus size={15} />
                Nuevo proyecto
              </Button>
            }
          />
        </Panel>
      )}
    </div>
  );
}
