"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MagnifyingGlass, Plus } from "@/components/icons";
import { CLIENT_TYPE_LABELS } from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  PageHeader,
  Panel,
  TextInput,
} from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import { calculateClientStats, formatMoney } from "@/domain/finance";
import { normalizeText } from "@/lib/utils";

export default function ClientesPage() {
  const router = useRouter();
  const { snapshot, openDrawer } = useApp();
  const [query, setQuery] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = normalizeText(query);
    if (!q) return snapshot.clients;
    return snapshot.clients.filter((c) =>
      normalizeText(`${c.fullName} ${c.commune} ${c.phone} ${c.address} ${c.code}`).includes(q)
    );
  }, [snapshot.clients, query]);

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
          <div className="relative max-w-sm">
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

        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                  <th className="py-2.5 px-3.5 text-left whitespace-nowrap">
                    Cliente
                  </th>
                  <th className="py-2.5 px-3.5 text-left whitespace-nowrap">
                    Teléfono
                  </th>
                  <th className="py-2.5 px-3.5 text-left whitespace-nowrap">
                    Comuna
                  </th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">
                    Proyectos
                  </th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">
                    Cobrado
                  </th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">
                    Saldo
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((c) => {
                  const stats = calculateClientStats(
                    c.id,
                    snapshot.projects,
                    snapshot.expenses,
                    snapshot.payments
                  );
                  return (
                    <tr
                      key={c.id}
                      onClick={() => router.push(`/clientes/${c.id}`)}
                      className="text-[13px] cursor-pointer hover:bg-[var(--sidebar)] transition-colors"
                    >
                      <td className="py-2.5 px-3.5">
                        <div className="font-medium">{c.fullName}</div>
                        <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                          {c.code} · {CLIENT_TYPE_LABELS[c.kind]}
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 tabular-nums">{c.phone}</td>
                      <td className="py-2.5 px-3.5">{c.commune}</td>
                      <td className="py-2.5 px-3.5 text-right tabular-nums">
                        {stats.projectCount}
                      </td>
                      <td className="py-2.5 px-3.5 text-right tabular-nums">
                        {formatMoney(stats.totalCharged)}
                      </td>
                      <td
                        className="py-2.5 px-3.5 text-right tabular-nums"
                        style={
                          stats.pendingToCollect > 0
                            ? { color: "var(--warning)" }
                            : undefined
                        }
                      >
                        {stats.pendingToCollect > 0 ? (
                          formatMoney(stats.pendingToCollect)
                        ) : (
                          <span className="text-[var(--muted-foreground)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState text="Sin resultados" />
        )}
      </Panel>
    </div>
  );
}
