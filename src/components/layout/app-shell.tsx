"use client";

import * as React from "react";
import { GlobalDrawers } from "@/components/drawers/global-drawers";
import { CheckCircle } from "@/components/icons";
import { useApp } from "@/contexts/app-context";
import { AppSidebar } from "./app-sidebar";
import { CommandPalette } from "./command-palette";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { MobileHeader } from "./mobile-header";

function useTabletAutoCollapse(): [boolean, () => void] {
  // User override takes precedence; otherwise auto-collapse on tablet (768px-1023px)
  const [override, setOverride] = React.useState<boolean | null>(null);
  const isTablet = React.useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia("(min-width: 768px) and (max-width: 1023px)");
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 768px) and (max-width: 1023px)").matches,
    () => false
  );

  const collapsed = override ?? isTablet;
  const toggle = React.useCallback(() => {
    setOverride((prev) => !(prev ?? isTablet));
  }, [isTablet]);

  return [collapsed, toggle];
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, toggleCollapse] = useTabletAutoCollapse();
  const { toastMessage, error } = useApp();

  return (
    <div className="flex h-dvh overflow-hidden bg-[var(--background)] text-[var(--foreground)]">
      <React.Suspense
        fallback={
          <aside className="hidden md:flex shrink-0 h-dvh w-[64px] lg:w-[248px] bg-[var(--sidebar)] border-r border-[var(--border)]" />
        }
      >
        <AppSidebar
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
          collapsed={collapsed}
          onCollapseToggle={toggleCollapse}
        />
      </React.Suspense>

      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        <React.Suspense
          fallback={
            <header className="md:hidden h-14 shrink-0 border-b border-[var(--border)] bg-[var(--card)]" />
          }
        >
          <MobileHeader onMenuOpen={() => setMobileOpen(true)} />
        </React.Suspense>

        <main className="flex-1 min-h-0 overflow-y-auto">
          <div className="max-w-[1200px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-8">
            {error ? (
              <div className="mb-4 rounded-lg border border-[var(--error)]/40 bg-[var(--error)]/10 px-4 py-3 text-[13px] text-[var(--error)]">
                {error}
              </div>
            ) : null}
            <React.Suspense
              fallback={
                <div className="text-[13px] text-[var(--muted-foreground)]">
                  Cargando...
                </div>
              }
            >
              {children}
            </React.Suspense>
          </div>
        </main>
      </div>

      <React.Suspense fallback={null}>
        <MobileBottomNav onOpenMenu={() => setMobileOpen(true)} />
      </React.Suspense>

      <GlobalDrawers />
      <CommandPalette />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-4 left-3.5 right-3.5 sm:left-auto sm:right-4 z-[60] rounded-lg border border-[var(--border)] bg-[var(--popover)] shadow-xl px-4 h-11 flex items-center gap-2 text-[13px]"
        >
          <CheckCircle
            size={16}
            weight="duotone"
            style={{ color: "var(--success)" }}
            className="shrink-0"
          />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
