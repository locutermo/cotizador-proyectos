"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Buildings,
  CaretDown,
  CaretRight,
  ChartBar,
  ClipboardText,
  CreditCard,
  CurrencyCircleDollar,
  GearSix,
  Hammer,
  House,
  MagnifyingGlass,
  MapPin,
  Moon,
  Receipt,
  SidebarSimple,
  SlidersHorizontal,
  Stack,
  Sun,
  UserCircle,
  X,
  type PhosphorIcon,
} from "@/components/icons";
import { useApp, type DrawerType } from "@/contexts/app-context";
import { calculateProjectFinancials } from "@/domain/finance";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: PhosphorIcon;
  showPendingBadge?: boolean;
}

interface NavGroup {
  id: string;
  label: string;
  icon: PhosphorIcon;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "operacion",
    label: "Operación",
    icon: Buildings,
    items: [
      { href: "/clientes", label: "Clientes", icon: UserCircle },
      { href: "/proyectos", label: "Proyectos", icon: ClipboardText },
      {
        href: "/visitas",
        label: "Órdenes a maestros",
        icon: MapPin,
        showPendingBadge: true,
      },
    ],
  },
  {
    id: "finanzas",
    label: "Finanzas",
    icon: CurrencyCircleDollar,
    items: [
      { href: "/gastos", label: "Gastos", icon: Receipt },
      { href: "/cobros", label: "Cobros", icon: CreditCard },
      { href: "/reportes", label: "Reportes", icon: ChartBar },
    ],
  },
  {
    id: "ajustes",
    label: "Ajustes",
    icon: GearSix,
    items: [
      { href: "/ajustes", label: "Servicios y maestros", icon: Stack },
      { href: "/configuracion", label: "Configuración", icon: SlidersHorizontal },
    ],
  },
];

const QUICK_REGISTER: { type: DrawerType; label: string; icon: PhosphorIcon }[] = [
  { type: "project", label: "Proyecto", icon: Hammer },
  { type: "expense", label: "Gasto", icon: Receipt },
  { type: "payment", label: "Cobro", icon: CreditCard },
];

export interface AppSidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
  collapsed: boolean;
  onCollapseToggle: () => void;
}

export function AppSidebar({
  mobileOpen,
  onMobileClose,
  collapsed,
  onCollapseToggle,
}: AppSidebarProps) {
  const pathname = usePathname();
  const { snapshot, theme, toggleTheme, setCommandOpen, openDrawer } = useApp();
  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>({
    operacion: true,
    finanzas: true,
    ajustes: true,
  });

  // Count only active direct-quote projects that have services without an assigned worker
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

  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onMobileClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onMobileClose]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const toggleGroup = (id: string) =>
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));

  const renderContent = (isMobile: boolean) => {
    const isCol = !isMobile && collapsed;
    const homeActive = isActive("/");

    return (
      <>
        {/* Brand Header (h-14) */}
        <div
          className={cn(
            "h-14 px-3 flex items-center border-b border-[var(--border)] shrink-0",
            isCol ? "justify-center" : "justify-between"
          )}
        >
          {isCol ? (
            <button
              type="button"
              onClick={onCollapseToggle}
              title="Expandir menú"
              aria-label="Expandir menú"
              className="w-8 h-8 rounded-md bg-[var(--brand-solid)] text-white flex items-center justify-center text-xs font-bold cursor-pointer"
            >
              LC
            </button>
          ) : (
            <>
              <Link
                href="/"
                onClick={isMobile ? onMobileClose : undefined}
                className="flex items-center gap-2.5 min-w-0"
              >
                <span className="w-8 h-8 rounded-md bg-[var(--brand-solid)] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  LC
                </span>
                <span className="text-sm font-semibold truncate">
                  Luis Carrasco
                </span>
              </Link>
              {isMobile ? (
                <button
                  type="button"
                  onClick={onMobileClose}
                  aria-label="Cerrar menú"
                  className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--card)] hover:text-[var(--foreground)] cursor-pointer"
                >
                  <X size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCollapseToggle}
                  title="Colapsar menú"
                  aria-label="Colapsar menú"
                  className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--card)] hover:text-[var(--foreground)] cursor-pointer"
                >
                  <SidebarSimple size={16} />
                </button>
              )}
            </>
          )}
        </div>

        {/* Quick Search Trigger (⌘K) */}
        <div className={cn("px-2.5 pt-2.5 shrink-0", isCol && "flex justify-center")}>
          {isCol ? (
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              title="Buscar (⌘K)"
              aria-label="Buscar (⌘K)"
              className="w-8 h-8 rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] flex items-center justify-center cursor-pointer"
            >
              <MagnifyingGlass size={15} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (isMobile) onMobileClose();
                setCommandOpen(true);
              }}
              className="w-full h-8 px-2.5 flex items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--card)] text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <MagnifyingGlass size={14} />
                <span>Buscar</span>
              </span>
              <kbd className="font-mono text-xs border border-[var(--border)] rounded px-1.5 leading-5">
                ⌘K
              </kbd>
            </button>
          )}
        </div>

        {/* Navigation Body */}
        <nav
          aria-label={isMobile ? "Navegación móvil" : "Navegación principal"}
          className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1"
        >
          {/* Top-level Inicio */}
          <Link
            href="/"
            onClick={isMobile ? onMobileClose : undefined}
            aria-current={homeActive ? "page" : undefined}
            title={isCol ? "Inicio" : undefined}
            className={cn(
              "relative flex items-center gap-2.5 px-2.5 rounded-md text-[13px] transition-colors",
              isMobile ? "h-10" : "h-8",
              isCol && "justify-center px-0",
              homeActive
                ? "bg-[var(--brand-soft)] text-[var(--foreground)] font-medium"
                : "text-[var(--muted-foreground)] hover:bg-[var(--card)] hover:text-[var(--foreground)]"
            )}
          >
            {homeActive && (
              <span
                aria-hidden="true"
                className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r bg-[var(--brand)]"
              />
            )}
            <House
              size={16}
              weight={homeActive ? "duotone" : "regular"}
              className={cn("shrink-0", homeActive && "text-[var(--brand)]")}
            />
            {!isCol && <span className="truncate">Inicio</span>}
          </Link>

          {/* Quick Register 3-Card Block */}
          {isCol ? (
            <div className="pt-2 mt-2 border-t border-[var(--border)] space-y-1">
              {QUICK_REGISTER.map((q) => {
                const Icon = q.icon;
                return (
                  <button
                    key={q.type}
                    type="button"
                    title={`Nuevo ${q.label.toLowerCase()}`}
                    onClick={() => openDrawer(q.type)}
                    className="w-full h-8 flex items-center justify-center rounded-md text-[var(--muted-foreground)] hover:bg-[var(--card)] hover:text-[var(--foreground)] cursor-pointer"
                  >
                    <Icon size={16} />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="pt-3 pb-3 border-b border-[var(--border)]">
              <div className="text-xs font-semibold text-[var(--muted-foreground)] px-1 mb-2">
                Registrar
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {QUICK_REGISTER.map((q) => {
                  const Icon = q.icon;
                  return (
                    <button
                      key={q.type}
                      type="button"
                      onClick={() => {
                        if (isMobile) onMobileClose();
                        openDrawer(q.type);
                      }}
                      className="group h-14 flex flex-col items-center justify-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] hover:border-[var(--brand)] transition-colors cursor-pointer"
                    >
                      <Icon
                        size={16}
                        className="text-[var(--muted-foreground)] group-hover:text-[var(--brand)] transition-colors"
                      />
                      <span className="text-xs font-medium">{q.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Collapsible Groups */}
          {NAV_GROUPS.map((group) => {
            const GroupIcon = group.icon;
            const isOpen = !!openGroups[group.id];
            const hasActive = group.items.some((item) => isActive(item.href));

            if (isCol) {
              return (
                <div
                  key={group.id}
                  className="pt-2 mt-2 border-t border-[var(--border)] space-y-1"
                >
                  {group.items.map((item) => {
                    const active = isActive(item.href);
                    const ItemIcon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={item.label}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative flex items-center justify-center h-8 rounded-md transition-colors",
                          active
                            ? "bg-[var(--brand-soft)] text-[var(--foreground)]"
                            : "text-[var(--muted-foreground)] hover:bg-[var(--card)] hover:text-[var(--foreground)]"
                        )}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r bg-[var(--brand)]"
                          />
                        )}
                        <ItemIcon
                          size={16}
                          weight={active ? "duotone" : "regular"}
                          className={cn(active && "text-[var(--brand)]")}
                        />
                        {item.showPendingBadge && unassignedCount > 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1 right-1.5 w-2 h-2 rounded-full"
                            style={{ backgroundColor: "var(--warning)" }}
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>
              );
            }

            return (
              <div key={group.id} className="pt-2">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isOpen}
                  className={cn(
                    "w-full h-7 px-2 flex items-center gap-2 rounded-md text-xs font-medium hover:bg-[var(--card)] cursor-pointer transition-colors",
                    hasActive
                      ? "text-[var(--foreground)]"
                      : "text-[var(--muted-foreground)]"
                  )}
                >
                  <GroupIcon size={14} className="shrink-0" />
                  <span className="flex-1 text-left truncate">{group.label}</span>
                  {hasActive && !isOpen && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand)] shrink-0" />
                  )}
                  <span className="text-[var(--muted-foreground)]">
                    {isOpen ? <CaretDown size={13} /> : <CaretRight size={13} />}
                  </span>
                </button>

                {isOpen && (
                  <div className="pl-2 mt-0.5 space-y-0.5">
                    {group.items.map((item) => {
                      const active = isActive(item.href);
                      const ItemIcon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={isMobile ? onMobileClose : undefined}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "relative flex items-center gap-2.5 px-2.5 rounded-md text-[13px] transition-colors",
                            isMobile ? "h-10" : "h-8",
                            active
                              ? "bg-[var(--brand-soft)] text-[var(--foreground)] font-medium"
                              : "text-[var(--muted-foreground)] hover:bg-[var(--card)] hover:text-[var(--foreground)]"
                          )}
                        >
                          {active && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r bg-[var(--brand)]"
                            />
                          )}
                          <ItemIcon
                            size={16}
                            weight={active ? "duotone" : "regular"}
                            className={cn(
                              "shrink-0",
                              active && "text-[var(--brand)]"
                            )}
                          />
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.showPendingBadge && unassignedCount > 0 && (
                            <span
                              className="tabular-nums text-xs px-1.5 rounded"
                              style={{
                                background: "var(--warning-soft)",
                                color: "var(--warning)",
                              }}
                            >
                              {unassignedCount}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer: User Profile + Theme Toggle */}
        <div
          className={cn(
            "p-2.5 border-t border-[var(--border)] shrink-0",
            isMobile && "pb-[calc(0.625rem+env(safe-area-inset-bottom))]"
          )}
        >
          <div
            className={cn(
              "flex items-center gap-2",
              isCol ? "flex-col" : "justify-between px-1"
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-[var(--brand-solid)] text-white flex items-center justify-center text-xs font-semibold shrink-0">
                LC
              </span>
              {!isCol && (
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">
                    Luis Carrasco
                  </div>
                  <div className="text-xs text-[var(--muted-foreground)] truncate">
                    Administrador
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              aria-label="Cambiar tema"
              className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--muted-foreground)] hover:bg-[var(--card)] hover:text-[var(--foreground)] cursor-pointer shrink-0"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </>
    );
  };

  return (
    <>
      <aside
        className={cn(
          "hidden md:flex flex-col shrink-0 h-dvh bg-[var(--sidebar)] border-r border-[var(--border)] transition-[width] duration-200 overflow-hidden",
          collapsed ? "w-[64px]" : "w-[248px]"
        )}
      >
        {renderContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/50 dark:bg-black/70 backdrop-blur-[1px]"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
            className="absolute left-0 top-0 h-full w-[280px] flex flex-col bg-[var(--sidebar)] border-r border-[var(--border)] shadow-xl overflow-hidden"
          >
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
