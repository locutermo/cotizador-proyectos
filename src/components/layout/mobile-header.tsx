"use client";

import { usePathname } from "next/navigation";
import { List, MagnifyingGlass, Plus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useApp } from "@/contexts/app-context";

function resolveTitle(pathname: string): string {
  if (pathname === "/") return "Inicio";
  if (pathname.startsWith("/clientes")) return "Clientes";
  if (pathname.startsWith("/proyectos")) return "Proyectos";
  if (pathname.startsWith("/visitas")) return "Visitas";
  if (pathname.startsWith("/gastos")) return "Gastos";
  if (pathname.startsWith("/cobros")) return "Cobros";
  if (pathname.startsWith("/reportes")) return "Reportes";
  if (pathname.startsWith("/ajustes")) return "Servicios y maestros";
  return "Luis Carrasco";
}

export function MobileHeader({ onMenuOpen }: { onMenuOpen: () => void }) {
  const pathname = usePathname();
  const { setCommandOpen, openDrawer } = useApp();

  return (
    <header className="md:hidden h-14 shrink-0 flex items-center justify-between px-3 border-b border-[var(--border)] bg-[var(--card)]">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Abrir menú"
          className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--sidebar)] hover:text-[var(--foreground)] cursor-pointer"
        >
          <List size={18} />
        </button>
        <span className="text-sm font-semibold truncate">
          {resolveTitle(pathname)}
        </span>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          aria-label="Buscar"
          className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--sidebar)] hover:text-[var(--foreground)] cursor-pointer"
        >
          <MagnifyingGlass size={17} />
        </button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => openDrawer("expense")}
        >
          <Plus size={14} />
          Gasto
        </Button>
      </div>
    </header>
  );
}
