"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  CaretRight,
  ChatCircle,
  EnvelopeSimple,
  MapPin,
  Phone,
  Plus,
} from "@/components/icons";
import {
  CLIENT_TYPE_LABELS,
  PROJECT_STATUS_META,
  SERVICE_STATUS_META,
} from "@/components/shared/domain-meta";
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
  formatQty,
  formatShortDateWithYear,
  serviceSubtotal,
} from "@/domain/finance";
import { buildWhatsAppUrl } from "@/domain/work-orders";

export default function ClienteDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { snapshot, openDrawer } = useApp();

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
            {client.phone && (
              <a
                href={buildWhatsAppUrl(client.phone)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md text-[13px] font-medium border border-[var(--border)] bg-[var(--card)] hover:border-[var(--muted-foreground)] transition-colors"
              >
                <ChatCircle size={15} />
                WhatsApp
              </a>
            )}
            <Button
              variant="primary"
              onClick={() => openDrawer("project", { clientId: client.id })}
            >
              <Plus size={15} />
              Nuevo proyecto
            </Button>
          </>
        }
        meta={
          <>
            <span className="inline-flex items-center gap-1.5">
              <Phone size={14} />
              {client.phone}
            </span>
            {client.email && (
              <span className="inline-flex items-center gap-1.5">
                <EnvelopeSimple size={14} />
                {client.email}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} />
              {client.address}, {client.commune}
            </span>
          </>
        }
      />

      {client.notes && (
        <div className="mb-4 px-4 py-3 rounded-md border border-[var(--border)] bg-[var(--card)] text-[13px] text-[var(--muted-foreground)]">
          {client.notes}
        </div>
      )}

      <StatGrid
        items={[
          {
            label: "Proyectos",
            value: String(stats.projectCount),
            sub: `${stats.totalServices} servicios`,
          },
          {
            label: "Cobrado",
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
                  className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-[var(--sidebar)] transition-colors cursor-pointer"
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
                    <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                      {formatShortDateWithYear(proj.startDate)} ·{" "}
                      {proj.workedDays} días · {proj.address}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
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

                <div className="border-t border-[var(--border)] overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                        <th className="py-2 px-3.5 text-left">Servicio</th>
                        <th className="py-2 px-3.5 text-right">Cantidad</th>
                        <th className="py-2 px-3.5 text-left">Estado</th>
                        <th className="py-2 px-3.5 text-right">Monto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {proj.services.map((srv) => {
                        const sst = SERVICE_STATUS_META[srv.status];
                        return (
                          <tr key={srv.id} className="text-[13px]">
                            <td className="py-2.5 px-3.5">{srv.name}</td>
                            <td className="py-2.5 px-3.5 text-right tabular-nums text-[var(--muted-foreground)]">
                              {formatQty(srv.qty)} {srv.unit}
                            </td>
                            <td className="py-2.5 px-3.5">
                              <StatusDot label={sst.label} color={sst.color} />
                            </td>
                            <td className="py-2.5 px-3.5 text-right tabular-nums">
                              {formatMoney(serviceSubtotal(srv))}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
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
