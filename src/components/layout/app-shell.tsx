"use client";

import * as React from "react";
import { GlobalDrawers } from "@/components/drawers/global-drawers";
import { CheckCircle } from "@/components/icons";
import { useApp } from "@/contexts/app-context";
import { AppSidebar } from "./app-sidebar";
import { CommandPalette } from "./command-palette";
import { MobileHeader } from "./mobile-header";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  const { toastMessage, error } = useApp();

  return (
    <div className="flex h-dvh overflow-hidden bg-[var(--background)] text-[var(--foreground)]">
      <React.Suspense
        fallback={
          <aside className="hidden md:flex shrink-0 h-screen w-[248px] bg-[var(--sidebar)] border-r border-[var(--border)]" />
        }
      >
        <AppSidebar
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
          collapsed={collapsed}
          onCollapseToggle={() => setCollapsed((prev) => !prev)}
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
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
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

      <GlobalDrawers />
      <CommandPalette />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-[60] rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-lg px-4 h-11 flex items-center gap-2 text-[13px]"
        >
          <CheckCircle
            size={16}
            weight="duotone"
            style={{ color: "var(--success)" }}
            className="shrink-0"
          />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
