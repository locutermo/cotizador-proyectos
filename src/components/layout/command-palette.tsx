"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CaretRight,
  ClipboardText,
  CreditCard,
  Hammer,
  MagnifyingGlass,
  Receipt,
  UserCircle,
  type PhosphorIcon,
} from "@/components/icons";
import { useApp } from "@/contexts/app-context";
import { normalizeText } from "@/lib/utils";

interface CommandItem {
  id: string;
  label: string;
  group: string;
  icon: PhosphorIcon;
  run: () => void;
}

const ROUTES: { href: string; label: string }[] = [
  { href: "/", label: "Inicio" },
  { href: "/clientes", label: "Clientes" },
  { href: "/proyectos", label: "Proyectos" },
  { href: "/visitas", label: "Órdenes a maestros" },
  { href: "/gastos", label: "Gastos" },
  { href: "/cobros", label: "Cobros" },
  { href: "/reportes", label: "Reportes" },
  { href: "/ajustes", label: "Servicios y maestros" },
  { href: "/configuracion", label: "Configuración" },
];

function CommandPaletteDialog() {
  const router = useRouter();
  const { setCommandOpen, snapshot, openDrawer } = useApp();
  const [query, setQuery] = React.useState("");
  const [highlighted, setHighlighted] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, []);

  const items = React.useMemo<CommandItem[]>(() => {
    const clientMap = new Map(snapshot.clients.map((c) => [c.id, c.fullName]));

    const all: CommandItem[] = [
      {
        id: "act-project",
        label: "Nuevo proyecto",
        group: "Acción",
        icon: Hammer,
        run: () => openDrawer("project"),
      },
      {
        id: "act-expense",
        label: "Registrar gasto",
        group: "Acción",
        icon: Receipt,
        run: () => openDrawer("expense"),
      },
      {
        id: "act-payment",
        label: "Registrar cobro",
        group: "Acción",
        icon: CreditCard,
        run: () => openDrawer("payment"),
      },
      {
        id: "act-client",
        label: "Nuevo cliente",
        group: "Acción",
        icon: UserCircle,
        run: () => openDrawer("client"),
      },
      ...snapshot.clients.map((c) => ({
        id: `cli-${c.id}`,
        label: c.commune ? `${c.fullName} · ${c.commune}` : c.fullName,
        group: "Cliente",
        icon: UserCircle,
        run: () => router.push(`/clientes/${c.id}`),
      })),
      ...snapshot.projects.map((p) => ({
        id: `prj-${p.id}`,
        label: `${p.title} · ${clientMap.get(p.clientId) ?? ""}`,
        group: p.code,
        icon: ClipboardText,
        run: () => router.push(`/proyectos/${p.id}`),
      })),
      ...ROUTES.map((r) => ({
        id: `nav-${r.href}`,
        label: r.label,
        group: "Ir a",
        icon: CaretRight,
        run: () => router.push(r.href),
      })),
    ];

    const q = normalizeText(query);
    if (!q) return all.slice(0, 12);
    return all
      .filter((x) => normalizeText(`${x.label} ${x.group}`).includes(q))
      .slice(0, 12);
  }, [snapshot.clients, snapshot.projects, query, openDrawer, router]);

  const activeIdx = Math.min(highlighted, Math.max(0, items.length - 1));

  const execute = (item: CommandItem | undefined) => {
    if (!item) return;
    setCommandOpen(false);
    item.run();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[6vh] sm:pt-[12vh] px-3.5 sm:px-4 bg-black/50 dark:bg-black/70 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) setCommandOpen(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Buscador rápido"
        className="w-full max-w-lg rounded-lg border border-[var(--border)] bg-[var(--popover)] shadow-2xl overflow-hidden"
      >
        <div className="h-12 px-3 flex items-center gap-2 border-b border-[var(--border)]">
          <MagnifyingGlass
            size={16}
            className="text-[var(--muted-foreground)] shrink-0"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlighted(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                setCommandOpen(false);
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                if (items.length)
                  setHighlighted((h) => (h + 1) % items.length);
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                if (items.length)
                  setHighlighted((h) => (h - 1 + items.length) % items.length);
              } else if (e.key === "Enter") {
                e.preventDefault();
                execute(items[activeIdx]);
              }
            }}
            placeholder="Buscar cliente, proyecto o acción"
            className="flex-1 bg-transparent text-base sm:text-sm focus:outline-none text-[var(--foreground)]"
          />
          <span className="text-xs text-[var(--muted-foreground)] border border-[var(--border)] rounded px-1.5 py-0.5">
            Esc
          </span>
        </div>

        <div className="max-h-80 overflow-y-auto p-1.5">
          {items.length > 0 ? (
            items.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setHighlighted(idx)}
                  onClick={() => execute(item)}
                  className={`w-full h-10 sm:h-9 px-2.5 rounded-md flex items-center gap-2.5 text-[13px] text-left cursor-pointer transition-colors ${
                    idx === activeIdx ? "bg-[var(--surface-hover)]" : ""
                  }`}
                >
                  <Icon
                    size={15}
                    className="text-[var(--muted-foreground)] shrink-0"
                  />
                  <span className="flex-1 truncate">{item.label}</span>
                  <span className="text-xs text-[var(--muted-foreground)] shrink-0">
                    {item.group}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="py-8 text-center text-[13px] text-[var(--muted-foreground)]">
              Sin resultados
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CommandPalette() {
  const { commandOpen } = useApp();
  if (!commandOpen) return null;
  return <CommandPaletteDialog />;
}
