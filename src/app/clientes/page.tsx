"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MagnifyingGlass, PencilSimple, Plus, Trash } from "@/components/icons";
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
  const { snapshot, openDrawer, deleteClient, confirm, showToast } = useApp();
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

  const handleDeleteClient = async (client: Client, projectCount: number) => {
    const extra =
      projectCount > 0
        ? ` Tiene ${projectCount} ${
            projectCount === 1 ? "proyecto activo" : "proyectos activos"
          } que mantendrán su historial.`
        : "";
    const ok = await confirm({
      title: "Eliminar cliente",
      description: `Se archivará a "${client.fullName}".${extra} Podrás restaurarlo desde Configuración.`,
      confirmLabel: "Eliminar",
      variant: "danger",
    });
    if (!ok) return;
    await deleteClient(client.id);
    showToast("Cliente eliminado");
  };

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
      cell: ({ client }) =>
        client.phone || <span className="text-[var(--muted-foreground)]">—</span>,
    },
    {
      id: "commune",
      header: "Comuna",
      cell: ({ client }) =>
        client.commune || <span className="text-[var(--muted-foreground)]">—</span>,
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
      header: "Acordado",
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
    {
      id: "actions",
      header: "",
      align: "right",
      widthClass: "w-20",
      cell: ({ client, stats }) => (
        <div className="inline-flex items-center justify-end gap-0.5">
          <button
            type="button"
            aria-label={`Editar ${client.fullName}`}
            title="Editar cliente"
            onClick={(e) => {
              e.stopPropagation();
              openDrawer("client", { editId: client.id });
            }}
            className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <PencilSimple size={14} />
          </button>
          <button
            type="button"
            aria-label={`Eliminar ${client.fullName}`}
            title="Eliminar cliente"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteClient(client, stats.projectCount);
            }}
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
                    {CLIENT_TYPE_LABELS[client.kind]}
                    {client.commune ? ` · ${client.commune}` : ""}
                  </div>
                </div>
                <span className="text-xs text-[var(--muted-foreground)] shrink-0 tabular-nums">
                  {stats.projectCount}{" "}
                  {stats.projectCount === 1 ? "proyecto" : "proyectos"}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-0.5 gap-2">
                <span className="tabular-nums text-[var(--muted-foreground)] truncate">
                  {client.phone || "Sin teléfono"}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="tabular-nums flex items-center gap-2">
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
                  <div className="inline-flex items-center gap-0.5 -mr-1.5">
                    <button
                      type="button"
                      aria-label={`Editar ${client.fullName}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        openDrawer("client", { editId: client.id });
                      }}
                      className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <PencilSimple size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Eliminar ${client.fullName}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteClient(client, stats.projectCount);
                      }}
                      className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        />
      </Panel>
    </div>
  );
}
