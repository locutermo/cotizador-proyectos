"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardText,
  House,
  List,
  MapPin,
  UserCircle,
  type PhosphorIcon,
} from "@/components/icons";
import { useApp } from "@/contexts/app-context";
import { calculateProjectFinancials } from "@/domain/finance";
import { cn } from "@/lib/utils";

interface BottomItem {
  href: string;
  label: string;
  icon: PhosphorIcon;
  showBadge?: boolean;
}

const ITEMS: BottomItem[] = [
  { href: "/", label: "Inicio", icon: House },
  { href: "/clientes", label: "Clientes", icon: UserCircle },
  { href: "/proyectos", label: "Proyectos", icon: ClipboardText },
  { href: "/visitas", label: "Órdenes", icon: MapPin, showBadge: true },
];

export function MobileBottomNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname();
  const { snapshot } = useApp();

  const unassignedCount = React.useMemo(
    () =>
      snapshot.projects
        .filter((p) => p.status === "en_curso" && p.projectType !== "subcontrato")
        .reduce(
          (acc, p) =>
            acc +
            calculateProjectFinancials(p, snapshot.expenses, snapshot.payments)
              .unassignedServicesCount,
          0
        ),
    [snapshot.projects, snapshot.expenses, snapshot.payments]
  );

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav
      aria-label="Navegación rápida móvil"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border)] bg-[var(--card)]/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-14">
        {ITEMS.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 text-xs transition-colors",
                active
                  ? "text-[var(--brand)] font-medium"
                  : "text-[var(--muted-foreground)]"
              )}
            >
              <span className="relative">
                <Icon size={20} weight={active ? "duotone" : "regular"} />
                {item.showBadge && unassignedCount > 0 && (
                  <span
                    className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full text-[11px] leading-4 font-semibold text-center tabular-nums"
                    style={{
                      backgroundColor: "var(--warning)",
                      color: "var(--warning-foreground)",
                    }}
                  >
                    {unassignedCount}
                  </span>
                )}
              </span>
              <span className="leading-none">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center gap-0.5 text-xs text-[var(--muted-foreground)] active:text-[var(--foreground)] cursor-pointer"
        >
          <List size={20} />
          <span className="leading-none">Más</span>
        </button>
      </div>
    </nav>
  );
}
