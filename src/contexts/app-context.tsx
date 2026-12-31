"use client";

import * as React from "react";
import type {
  AppSettings,
  AppSnapshot,
  Client,
  Expense,
  ExpenseCategory,
  Payment,
  Project,
  ProjectService,
  ProjectStatus,
  ServiceCatalogItem,
  ServiceStatus,
  Worker,
  WorkOrder,
} from "@/domain/types";
import type {
  ClientInput,
  ExpenseInput,
  PaymentInput,
  ProjectInput,
  ProjectServiceInput,
  WorkOrderInput,
} from "@/lib/validation";
import { getActiveDataSource, getRepository } from "@/repositories";
import type { DataSourceMode } from "@/repositories/interfaces";
import { createInitialSeed } from "@/repositories/mock-seed";

export type DrawerType = "client" | "project" | "expense" | "payment";

export interface DrawerState {
  type: DrawerType;
  openKey?: number;
  clientId?: string;
  projectId?: string;
  expenseCategory?: ExpenseCategory;
  prefillClientName?: string;
  returnToProject?: boolean;
}

export interface PendingProjectDraft {
  clientId: string;
  title: string;
  address: string;
  commune: string;
  startDate: string;
  estimatedEndDate: string;
  reservePct: number;
  advancePayment: number;
  services: {
    catalogId: string | null;
    name: string;
    qty: number;
    unit: string;
    unitPrice: number;
    workerUnitCost: number;
    note: string;
  }[];
}

interface AppContextValue {
  snapshot: AppSnapshot;
  hydrated: boolean;
  dataSource: DataSourceMode;
  error: string | null;

  // Theme & global chrome
  theme: "light" | "dark";
  toggleTheme: () => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  drawer: DrawerState | null;
  pendingProjectDraft: PendingProjectDraft | null;
  setPendingProjectDraft: (draft: PendingProjectDraft | null) => void;
  openDrawer: (type: DrawerType, opts?: Omit<DrawerState, "type">) => void;
  closeDrawer: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Repository-backed actions
  createClient: (input: ClientInput) => Promise<Client>;
  updateClient: (id: string, patch: Partial<ClientInput>) => Promise<Client>;
  createCatalogItem: (input: {
    name: string;
    unit: string;
    referencePrice?: number;
    referenceWorkerCost?: number;
  }) => Promise<ServiceCatalogItem>;
  updateCatalogItem: (
    id: string,
    patch: Partial<
      Pick<
        ServiceCatalogItem,
        "name" | "unit" | "referencePrice" | "referenceWorkerCost" | "active"
      >
    >
  ) => Promise<ServiceCatalogItem>;
  createWorker: (input: {
    fullName: string;
    phone?: string;
    specialty?: string;
    dailyRate?: number;
  }) => Promise<Worker>;
  updateWorker: (
    id: string,
    patch: Partial<Pick<Worker, "fullName" | "phone" | "specialty" | "dailyRate" | "active">>
  ) => Promise<Worker>;
  createProject: (
    input: ProjectInput
  ) => Promise<{ project: Project; initialPayment?: Payment }>;
  updateProject: (
    id: string,
    patch: Partial<
      Pick<
        Project,
        | "title"
        | "address"
        | "commune"
        | "status"
        | "startDate"
        | "estimatedEndDate"
        | "actualEndDate"
        | "workedDays"
        | "reservePct"
        | "defaultWorkerId"
        | "notes"
      >
    >
  ) => Promise<Project>;
  updateProjectStatus: (id: string, status: ProjectStatus) => Promise<Project>;
  addProjectService: (
    projectId: string,
    input: ProjectServiceInput
  ) => Promise<ProjectService>;
  updateProjectServiceStatus: (
    projectId: string,
    serviceId: string,
    status: ServiceStatus
  ) => Promise<ProjectService>;
  createExpense: (input: ExpenseInput) => Promise<Expense>;
  deleteExpense: (id: string) => Promise<void>;
  createPayment: (input: PaymentInput) => Promise<Payment>;
  deletePayment: (id: string) => Promise<void>;
  createWorkOrder: (input: WorkOrderInput) => Promise<{
    workOrder: WorkOrder;
    createdExpense?: Expense;
    updatedProject: Project;
  }>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>;
  resetDemoData: () => Promise<void>;
}

const AppContext = React.createContext<AppContextValue | null>(null);
const THEME_KEY = "luis_carrasco_theme";
const themeListeners = new Set<() => void>();

function subscribeTheme(cb: () => void): () => void {
  themeListeners.add(cb);
  if (typeof window === "undefined") {
    return () => {
      themeListeners.delete(cb);
    };
  }
  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystemChange = () => {
    const stored = window.localStorage.getItem(THEME_KEY);
    if (!stored) cb();
  };
  mql.addEventListener("change", onSystemChange);
  return () => {
    themeListeners.delete(cb);
    mql.removeEventListener("change", onSystemChange);
  };
}

function readThemeSnapshot(): "light" | "dark" {
  if (typeof window === "undefined") return "dark";
  const stored = window.localStorage.getItem(THEME_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getServerThemeSnapshot(): "light" | "dark" {
  return "dark";
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = React.useState<AppSnapshot>(() =>
    createInitialSeed()
  );
  const [hydrated, setHydrated] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const theme = React.useSyncExternalStore(
    subscribeTheme,
    readThemeSnapshot,
    getServerThemeSnapshot
  );
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [drawer, setDrawer] = React.useState<DrawerState | null>(null);
  const drawerSeqRef = React.useRef(0);
  const [pendingProjectDraft, setPendingProjectDraft] =
    React.useState<PendingProjectDraft | null>(null);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);

  const dataSource = getActiveDataSource();

  // Sync external DOM class and color-scheme with active theme
  React.useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const toggleTheme = React.useCallback(() => {
    const next = readThemeSnapshot() === "dark" ? "light" : "dark";
    window.localStorage.setItem(THEME_KEY, next);
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.style.colorScheme = next;
    themeListeners.forEach((fn) => fn());
  }, []);

  // Load initial snapshot from active repository
  React.useEffect(() => {
    let mounted = true;
    const repo = getRepository();
    repo
      .loadSnapshot()
      .then((data) => {
        if (!mounted) return;
        setSnapshot(data);
        setHydrated(true);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : "Error al cargar datos");
        setHydrated(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Global ⌘K shortcut
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const showToast = React.useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const openDrawer = React.useCallback(
    (type: DrawerType, opts?: Omit<DrawerState, "type">) => {
      drawerSeqRef.current += 1;
      setDrawer({ type, openKey: drawerSeqRef.current, ...opts });
    },
    []
  );

  const closeDrawer = React.useCallback(() => {
    setDrawer(null);
    setPendingProjectDraft(null);
  }, []);

  const createClient = React.useCallback(async (input: ClientInput) => {
    const created = await getRepository().createClient(input);
    setSnapshot((prev) => ({ ...prev, clients: [created, ...prev.clients] }));
    return created;
  }, []);

  const updateClient = React.useCallback(
    async (id: string, patch: Partial<ClientInput>) => {
      const updated = await getRepository().updateClient(id, patch);
      setSnapshot((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === id ? updated : c)),
      }));
      return updated;
    },
    []
  );

  const createCatalogItem = React.useCallback(
    async (input: {
      name: string;
      unit: string;
      referencePrice?: number;
      referenceWorkerCost?: number;
    }) => {
      const created = await getRepository().createCatalogItem(input);
      setSnapshot((prev) => ({ ...prev, catalog: [...prev.catalog, created] }));
      return created;
    },
    []
  );

  const updateCatalogItem = React.useCallback(
    async (
      id: string,
      patch: Partial<
        Pick<
          ServiceCatalogItem,
          "name" | "unit" | "referencePrice" | "referenceWorkerCost" | "active"
        >
      >
    ) => {
      const updated = await getRepository().updateCatalogItem(id, patch);
      setSnapshot((prev) => ({
        ...prev,
        catalog: prev.catalog.map((c) => (c.id === id ? updated : c)),
      }));
      return updated;
    },
    []
  );

  const createWorker = React.useCallback(
    async (input: {
      fullName: string;
      phone?: string;
      specialty?: string;
      dailyRate?: number;
    }) => {
      const created = await getRepository().createWorker(input);
      setSnapshot((prev) => ({ ...prev, workers: [...prev.workers, created] }));
      return created;
    },
    []
  );

  const updateWorker = React.useCallback(
    async (
      id: string,
      patch: Partial<Pick<Worker, "fullName" | "phone" | "specialty" | "dailyRate" | "active">>
    ) => {
      const updated = await getRepository().updateWorker(id, patch);
      setSnapshot((prev) => ({
        ...prev,
        workers: prev.workers.map((w) => (w.id === id ? updated : w)),
      }));
      return updated;
    },
    []
  );

  const createProject = React.useCallback(async (input: ProjectInput) => {
    const result = await getRepository().createProject(input);
    setSnapshot((prev) => ({
      ...prev,
      projects: [result.project, ...prev.projects],
      payments: result.initialPayment
        ? [result.initialPayment, ...prev.payments]
        : prev.payments,
    }));
    return result;
  }, []);

  const updateProject = React.useCallback(
    async (
      id: string,
      patch: Partial<
        Pick<
          Project,
          | "title"
          | "address"
          | "commune"
          | "status"
          | "startDate"
          | "estimatedEndDate"
          | "actualEndDate"
          | "workedDays"
          | "reservePct"
          | "defaultWorkerId"
          | "notes"
        >
      >
    ) => {
      const updated = await getRepository().updateProject(id, patch);
      setSnapshot((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? updated : p)),
      }));
      return updated;
    },
    []
  );

  const updateProjectStatus = React.useCallback(
    async (id: string, status: ProjectStatus) => {
      return updateProject(id, { status });
    },
    [updateProject]
  );

  const addProjectService = React.useCallback(
    async (projectId: string, input: ProjectServiceInput) => {
      const created = await getRepository().addProjectService(projectId, input);
      setSnapshot((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, services: [...p.services, created] } : p
        ),
      }));
      return created;
    },
    []
  );

  const updateProjectServiceStatus = React.useCallback(
    async (projectId: string, serviceId: string, status: ServiceStatus) => {
      const updated = await getRepository().updateProjectServiceStatus(
        projectId,
        serviceId,
        status
      );
      setSnapshot((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                services: p.services.map((s) =>
                  s.id === serviceId ? updated : s
                ),
              }
            : p
        ),
      }));
      return updated;
    },
    []
  );

  const createExpense = React.useCallback(async (input: ExpenseInput) => {
    const created = await getRepository().createExpense(input);
    setSnapshot((prev) => ({ ...prev, expenses: [created, ...prev.expenses] }));
    return created;
  }, []);

  const deleteExpense = React.useCallback(async (id: string) => {
    await getRepository().deleteExpense(id);
    setSnapshot((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  }, []);

  const createPayment = React.useCallback(async (input: PaymentInput) => {
    const created = await getRepository().createPayment(input);
    setSnapshot((prev) => ({ ...prev, payments: [created, ...prev.payments] }));
    return created;
  }, []);

  const deletePayment = React.useCallback(async (id: string) => {
    await getRepository().deletePayment(id);
    setSnapshot((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== id),
    }));
  }, []);

  const createWorkOrder = React.useCallback(async (input: WorkOrderInput) => {
    const result = await getRepository().createWorkOrder(input);
    setSnapshot((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === input.projectId ? result.updatedProject : p
      ),
      workOrders: [result.workOrder, ...prev.workOrders],
      expenses: result.createdExpense
        ? [result.createdExpense, ...prev.expenses]
        : prev.expenses,
    }));
    return result;
  }, []);

  const updateSettings = React.useCallback(async (patch: Partial<AppSettings>) => {
    const updated = await getRepository().updateSettings(patch);
    setSnapshot((prev) => ({ ...prev, settings: updated }));
    return updated;
  }, []);

  const resetDemoData = React.useCallback(async () => {
    const repo = getRepository();
    if (!repo.resetDemoData) return;
    const fresh = await repo.resetDemoData();
    setSnapshot(fresh);
    showToast("Datos de prueba restaurados");
  }, [showToast]);

  const value = React.useMemo<AppContextValue>(
    () => ({
      snapshot,
      hydrated,
      dataSource,
      error,
      theme,
      toggleTheme,
      commandOpen,
      setCommandOpen,
      drawer,
      pendingProjectDraft,
      setPendingProjectDraft,
      openDrawer,
      closeDrawer,
      toastMessage,
      showToast,
      createClient,
      updateClient,
      createCatalogItem,
      updateCatalogItem,
      createWorker,
      updateWorker,
      createProject,
      updateProject,
      updateProjectStatus,
      addProjectService,
      updateProjectServiceStatus,
      createExpense,
      deleteExpense,
      createPayment,
      deletePayment,
      createWorkOrder,
      updateSettings,
      resetDemoData,
    }),
    [
      snapshot,
      hydrated,
      dataSource,
      error,
      theme,
      toggleTheme,
      commandOpen,
      drawer,
      pendingProjectDraft,
      openDrawer,
      closeDrawer,
      toastMessage,
      showToast,
      createClient,
      updateClient,
      createCatalogItem,
      updateCatalogItem,
      createWorker,
      updateWorker,
      createProject,
      updateProject,
      updateProjectStatus,
      addProjectService,
      updateProjectServiceStatus,
      createExpense,
      deleteExpense,
      createPayment,
      deletePayment,
      createWorkOrder,
      updateSettings,
      resetDemoData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = React.useContext(AppContext);
  if (!ctx) throw new Error("useApp debe usarse dentro de AppProvider");
  return ctx;
}
