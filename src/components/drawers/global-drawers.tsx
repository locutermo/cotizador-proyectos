"use client";

import { useApp } from "@/contexts/app-context";
import { ClientDrawer } from "./client-drawer";
import { ExpenseDrawer } from "./expense-drawer";
import { PaymentDrawer } from "./payment-drawer";
import { ProjectDrawer } from "./project-drawer";

export function GlobalDrawers() {
  const { drawer } = useApp();
  if (!drawer) return null;

  const key = `${drawer.type}-${drawer.openKey ?? 0}`;
  if (drawer.type === "client") return <ClientDrawer key={key} />;
  if (drawer.type === "project") return <ProjectDrawer key={key} />;
  if (drawer.type === "expense") return <ExpenseDrawer key={key} />;
  if (drawer.type === "payment") return <PaymentDrawer key={key} />;
  return null;
}
