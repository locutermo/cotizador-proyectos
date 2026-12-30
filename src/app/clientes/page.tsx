"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MagnifyingGlass, Plus } from "@/components/icons";
import { CLIENT_TYPE_LABELS } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { PageHeader, Panel, TextInput } from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import { calculateClientStats, formatMoney } from "@/domain/finance";
import type { Client, ClientStats } from "@/domain/types";
import { normalizeText } from "@/lib/utils";

interface ClientRow {
  client: Client;
  stats: ClientStats;
}

export default function ClientesPage() {
  const router = useRouter();
  const { snapshot, openDrawer } = useApp();
  const [query, setQuery] = React.useState("");

  const rows = React.useMemo<ClientRow[]>(() => {
    const q = normalizeText(query);
    return snapshot.clients
      .filter(
        (c) =>
          !q ||
          normalizeText(
            `${c.fullName} ${c.commune} ${c.phone} ${c.address} ${c.code}`
          ).includes(q)
      )
      .map((client) => ({
        client,
        stats: calculateClientStats(
          client.id,
          snapshot.projects,
          snapshot.expenses,
          snapshot.payments
        ),
      }));
  }, [snapshot.clients, snapshot.projects, snapshot.expenses, snapshot.payments, query]);

  const columns: DataTableColumn<ClientRow>[] = [
    {
      id: "client",
      header: "Cliente",
      cell: ({ client }) => (
        <>
          <div className="font-medium">{client.fullName}</div>
          <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
            {client.code} · {CLIENT_TYPE_LABELS[client.kind]}
          </div>
        </>
      ),
    },
    {
      id: "phone",
      header: "Teléfono",
      hideBelow: "lg",
      cellClassName: "tabular-nums",
      cell: ({ client }) => client.phone,
    },
    {
      id: "commune",
      header: "Comuna",
      cell: ({ client }) => client.commune,
    },
    {
      id: "projects",
      header: "Proyectos",
      align: "right",
      cellClassName: "tabular-nums",
      cell: ({ stats }) => stats.projectCount,
    },
    {
      id: "charged",
      header: "Cobrado",
      align: "right",
      cellClassName: "tabular-nums",
      cell: ({ stats }) => formatMoney(stats.totalCharged),
    },
    {
      id: "pending",
      header: "Saldo",
      align: "right",
      cellClassName: "tabular-nums",
      cell: ({ stats }) =>
        stats.pendingToCollect > 0 ? (
          <span style={{ color: "var(--warning)" }}>
            {formatMoney(stats.pendingToCollect)}
          </span>
        ) : (
          <span className="text-[var(--muted-foreground)]">—</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Clientes"
        actions={
          <Button variant="primary" onClick={() => openDrawer("client")}>
            <Plus size={15} />
            Nuevo cliente
          </Button>
        }
      />

      <Panel className="overflow-hidden">
        <div className="p-3 border-b border-[var(--border)]">
          <div className="relative sm:max-w-sm">
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]">
              <MagnifyingGlass size={15} />
            </span>
            <TextInput
              placeholder="Nombre, comuna o teléfono"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        <DataTable
          data={rows}
          columns={columns}
          keyExtractor={(r) => r.client.id}
          onRowClick={(r) => router.push(`/clientes/${r.client.id}`)}
          emptyText="Sin resultados"
          renderMobileCard={({ client, stats }) => (
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">
                    {client.fullName}
                  </div>
                  <div className="text-xs text-[var(--muted-foreground)] truncate mt-0.5">
                    {CLIENT_TYPE_LABELS[client.kind]} · {client.commune}
                  </div>
                </div>
                <span className="text-xs text-[var(--muted-foreground)] shrink-0 tabular-nums">
                  {stats.projectCount}{" "}
                  {stats.projectCount === 1 ? "proyecto" : "proyectos"}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-0.5">
                <span className="tabular-nums text-[var(--muted-foreground)]">
                  {client.phone}
                </span>
                <div className="tabular-nums flex items-center gap-2.5">
                  <span>{formatMoney(stats.totalCharged)}</span>
                  {stats.pendingToCollect > 0 ? (
                    <span
                      className="font-medium"
                      style={{ color: "var(--warning)" }}
                    >
                      Saldo {formatMoney(stats.pendingToCollect)}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        />
      </Panel>
    </div>
  );
}
