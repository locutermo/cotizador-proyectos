"use client";

import * as React from "react";
import {
  ConfirmDialog,
  type ConfirmOptions,
} from "@/components/ui/confirm-dialog";
import type {
  AppSettings,
  AppSnapshot,
  ArchivedEntityKind,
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

export type DrawerType = "client" | "project" | "expense" | "payment" | "service";

export interface DrawerState {
  type: DrawerType;
  openKey?: number;
  editId?: string;
  clientId?: string;
  projectId?: string;
  expenseCategory?: ExpenseCategory;
  prefillClientName?: string;
  prefillAmount?: number;
  prefillNote?: string;
  prefillDetail?: string;
  prefillWorkerId?: string | null;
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
    section: string;
    name: string;
    qty: number;
    unit: string;
    unitPrice: number;
    workerUnitCost: number;
    note: string;
  }[];
}

interface AppContextValue {
  /** Active (non-deleted) records used across all views and financial calculations */
  snapshot: AppSnapshot;
  /** Full snapshot including logically deleted (archived) records for restoration */
  rawSnapshot: AppSnapshot;
  hydrated: boolean;
  dataSource: DataSourceMode;
  error: string | null;

  // Theme & global chrome
  theme: "light" | "dark";
  toggleTheme: () => void;
  setThemeMode: (mode: "light" | "dark") => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  drawer: DrawerState | null;
  pendingProjectDraft: PendingProjectDraft | null;
  setPendingProjectDraft: (draft: PendingProjectDraft | null) => void;
  openDrawer: (type: DrawerType, opts?: Omit<DrawerState, "type">) => void;
  closeDrawer: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;

  // Repository-backed actions
  createClient: (input: ClientInput) => Promise<Client>;
  updateClient: (id: string, patch: Partial<ClientInput>) => Promise<Client>;
  deleteClient: (id: string) => Promise<void>;

  createCatalogItem: (input: {
    name: string;
    defaultSection?: string;
    unit: string;
    referencePrice?: number;
    referenceWorkerCost?: number;
  }) => Promise<ServiceCatalogItem>;
  updateCatalogItem: (
    id: string,
    patch: Partial<
      Pick<
        ServiceCatalogItem,
        | "name"
        | "defaultSection"
        | "unit"
        | "referencePrice"
        | "referenceWorkerCost"
        | "active"
      >
    >
  ) => Promise<ServiceCatalogItem>;
  deleteCatalogItem: (id: string) => Promise<void>;

  createWorker: (input: {
    fullName: string;
    phone?: string;
    specialty?: string;
    dailyRate?: number;
  }) => Promise<Worker>;
  updateWorker: (
    id: string,
    patch: Partial<
      Pick<Worker, "fullName" | "phone" | "specialty" | "dailyRate" | "active">
    >
  ) => Promise<Worker>;
  deleteWorker: (id: string) => Promise<void>;

  createProject: (
    input: ProjectInput
  ) => Promise<{ project: Project; initialPayment?: Payment }>;
  updateProject: (
    id: string,
    patch: Partial<
      Pick<
        Project,
        | "clientId"
        | "projectType"
        | "title"
        | "quoteTitle"
        | "address"
        | "commune"
        | "status"
        | "startDate"
        | "estimatedEndDate"
        | "actualEndDate"
        | "workedDays"
        | "reservePct"
        | "includeIva"
        | "ivaPct"
        | "quoteConditions"
        | "measurements"
        | "eps"
        | "defaultWorkerId"
        | "notes"
      >
    >
  ) => Promise<Project>;
  updateProjectStatus: (id: string, status: ProjectStatus) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;

  addProjectService: (
    projectId: string,
    input: ProjectServiceInput
  ) => Promise<ProjectService>;
  updateProjectService: (
    projectId: string,
    serviceId: string,
    patch: Partial<ProjectServiceInput>
  ) => Promise<ProjectService>;
  updateProjectServiceStatus: (
    projectId: string,
    serviceId: string,
    status: ServiceStatus,
    assignedWorkerId?: string | null
  ) => Promise<ProjectService>;
  deleteProjectService: (projectId: string, serviceId: string) => Promise<void>;

  createExpense: (input: ExpenseInput) => Promise<Expense>;
  updateExpense: (id: string, input: ExpenseInput) => Promise<Expense>;
  deleteExpense: (id: string) => Promise<void>;

  createPayment: (input: PaymentInput) => Promise<Payment>;
  updatePayment: (id: string, input: PaymentInput) => Promise<Payment>;
  deletePayment: (id: string) => Promise<void>;

  createWorkOrder: (input: WorkOrderInput) => Promise<{
    workOrder: WorkOrder;
    createdExpense?: Expense;
    updatedProject: Project;
  }>;
  updateWorkOrder: (
    id: string,
    patch: Partial<
      Pick<
        WorkOrder,
        "workerId" | "scheduledDate" | "agreedLaborCost" | "status" | "instructions"
      >
    >
  ) => Promise<WorkOrder>;
  deleteWorkOrder: (id: string) => Promise<void>;

  restoreEntity: (
    kind: ArchivedEntityKind,
    id: string,
    parentProjectId?: string
  ) => Promise<void>;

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

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (result: boolean) => void;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [rawSnapshot, setRawSnapshot] = React.useState<AppSnapshot>(() =>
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
  const [pendingConfirm, setPendingConfirm] =
    React.useState<PendingConfirm | null>(null);

  const dataSource = getActiveDataSource();

  // Derive active-only snapshot so soft-deleted records never leak into KPIs or lists
  const snapshot = React.useMemo<AppSnapshot>(() => {
    const activeProjects = rawSnapshot.projects
      .filter((p) => !p.deletedAt)
      .map((p) => ({
        ...p,
        services: p.services.filter((s) => !s.deletedAt),
      }));
    const activeProjectIds = new Set(activeProjects.map((p) => p.id));

    return {
      settings: rawSnapshot.settings,
      clients: rawSnapshot.clients.filter((c) => !c.deletedAt),
      catalog: rawSnapshot.catalog.filter((c) => !c.deletedAt && c.active),
      workers: rawSnapshot.workers.filter((w) => !w.deletedAt && w.active),
      projects: activeProjects,
      expenses: rawSnapshot.expenses.filter(
        (e) => !e.deletedAt && activeProjectIds.has(e.projectId)
      ),
      payments: rawSnapshot.payments.filter(
        (p) => !p.deletedAt && activeProjectIds.has(p.projectId)
      ),
      workOrders: rawSnapshot.workOrders.filter(
        (wo) => !wo.deletedAt && activeProjectIds.has(wo.projectId)
      ),
    };
  }, [rawSnapshot]);

  // Sync external DOM class and color-scheme with active theme
  React.useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const setThemeMode = React.useCallback((next: "light" | "dark") => {
    window.localStorage.setItem(THEME_KEY, next);
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.style.colorScheme = next;
    themeListeners.forEach((fn) => fn());
  }, []);

  const toggleTheme = React.useCallback(() => {
    const next = readThemeSnapshot() === "dark" ? "light" : "dark";
    setThemeMode(next);
  }, [setThemeMode]);

  const confirm = React.useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPendingConfirm({ options, resolve });
    });
  }, []);

  const handleConfirmChoice = React.useCallback((accepted: boolean) => {
    setPendingConfirm((current) => {
      current?.resolve(accepted);
      return null;
    });
  }, []);

  // Load initial snapshot from active repository
  React.useEffect(() => {
    let mounted = true;
    const repo = getRepository();
    repo
      .loadSnapshot()
      .then((data) => {
        if (!mounted) return;
        setRawSnapshot(data);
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
    setRawSnapshot((prev) => ({ ...prev, clients: [created, ...prev.clients] }));
    return created;
  }, []);

  const updateClient = React.useCallback(
    async (id: string, patch: Partial<ClientInput>) => {
      const updated = await getRepository().updateClient(id, patch);
      setRawSnapshot((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === id ? updated : c)),
      }));
      return updated;
    },
    []
  );

  const deleteClient = React.useCallback(async (id: string) => {
    const deletedAt = await getRepository().deleteClient(id);
    setRawSnapshot((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === id ? { ...c, deletedAt } : c)),
    }));
  }, []);

  const createCatalogItem = React.useCallback(
    async (input: {
      name: string;
      defaultSection?: string;
      unit: string;
      referencePrice?: number;
      referenceWorkerCost?: number;
    }) => {
      const created = await getRepository().createCatalogItem(input);
      setRawSnapshot((prev) => ({
        ...prev,
        catalog: [...prev.catalog, created],
      }));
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
          | "name"
          | "defaultSection"
          | "unit"
          | "referencePrice"
          | "referenceWorkerCost"
          | "active"
        >
      >
    ) => {
      const updated = await getRepository().updateCatalogItem(id, patch);
      setRawSnapshot((prev) => ({
        ...prev,
        catalog: prev.catalog.map((c) => (c.id === id ? updated : c)),
      }));
      return updated;
    },
    []
  );

  const deleteCatalogItem = React.useCallback(async (id: string) => {
    const deletedAt = await getRepository().deleteCatalogItem(id);
    setRawSnapshot((prev) => ({
      ...prev,
      catalog: prev.catalog.map((c) =>
        c.id === id ? { ...c, active: false, deletedAt } : c
      ),
    }));
  }, []);

  const createWorker = React.useCallback(
    async (input: {
      fullName: string;
      phone?: string;
      specialty?: string;
      dailyRate?: number;
    }) => {
      const created = await getRepository().createWorker(input);
      setRawSnapshot((prev) => ({
        ...prev,
        workers: [...prev.workers, created],
      }));
      return created;
    },
    []
  );

  const updateWorker = React.useCallback(
    async (
      id: string,
      patch: Partial<
        Pick<Worker, "fullName" | "phone" | "specialty" | "dailyRate" | "active">
      >
    ) => {
      const updated = await getRepository().updateWorker(id, patch);
      setRawSnapshot((prev) => ({
        ...prev,
        workers: prev.workers.map((w) => (w.id === id ? updated : w)),
      }));
      return updated;
    },
    []
  );

  const deleteWorker = React.useCallback(async (id: string) => {
    const deletedAt = await getRepository().deleteWorker(id);
    setRawSnapshot((prev) => ({
      ...prev,
      workers: prev.workers.map((w) =>
        w.id === id ? { ...w, active: false, deletedAt } : w
      ),
    }));
  }, []);

  const createProject = React.useCallback(async (input: ProjectInput) => {
    const result = await getRepository().createProject(input);
    setRawSnapshot((prev) => ({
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
          | "clientId"
          | "projectType"
          | "title"
          | "quoteTitle"
          | "address"
          | "commune"
          | "status"
          | "startDate"
          | "estimatedEndDate"
          | "actualEndDate"
          | "workedDays"
          | "reservePct"
          | "includeIva"
          | "ivaPct"
          | "quoteConditions"
          | "measurements"
          | "eps"
          | "defaultWorkerId"
          | "notes"
        >
      >
    ) => {
      const updated = await getRepository().updateProject(id, patch);
      setRawSnapshot((prev) => ({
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

  const deleteProject = React.useCallback(async (id: string) => {
    const deletedAt = await getRepository().deleteProject(id);
    setRawSnapshot((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === id ? { ...p, deletedAt } : p
      ),
    }));
  }, []);

  const addProjectService = React.useCallback(
    async (projectId: string, input: ProjectServiceInput) => {
      const created = await getRepository().addProjectService(projectId, input);
      setRawSnapshot((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, services: [...p.services, created] } : p
        ),
      }));
      return created;
    },
    []
  );

  const updateProjectService = React.useCallback(
    async (
      projectId: string,
      serviceId: string,
      patch: Partial<ProjectServiceInput>
    ) => {
      const updated = await getRepository().updateProjectService(
        projectId,
        serviceId,
        patch
      );
      setRawSnapshot((prev) => ({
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

  const updateProjectServiceStatus = React.useCallback(
    async (
      projectId: string,
      serviceId: string,
      status: ServiceStatus,
      assignedWorkerId?: string | null
    ) => {
      const updated = await getRepository().updateProjectServiceStatus(
        projectId,
        serviceId,
        status,
        assignedWorkerId
      );
      setRawSnapshot((prev) => ({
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

  const deleteProjectService = React.useCallback(
    async (projectId: string, serviceId: string) => {
      const deletedAt = await getRepository().deleteProjectService(
        projectId,
        serviceId
      );
      setRawSnapshot((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                services: p.services.map((s) =>
                  s.id === serviceId ? { ...s, deletedAt } : s
                ),
              }
            : p
        ),
      }));
    },
    []
  );

  const createExpense = React.useCallback(async (input: ExpenseInput) => {
    const created = await getRepository().createExpense(input);
    setRawSnapshot((prev) => ({
      ...prev,
      expenses: [created, ...prev.expenses],
    }));
    return created;
  }, []);

  const updateExpense = React.useCallback(
    async (id: string, input: ExpenseInput) => {
      const updated = await getRepository().updateExpense(id, input);
      setRawSnapshot((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => (e.id === id ? updated : e)),
      }));
      return updated;
    },
    []
  );

  const deleteExpense = React.useCallback(async (id: string) => {
    const deletedAt = await getRepository().deleteExpense(id);
    setRawSnapshot((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) =>
        e.id === id ? { ...e, deletedAt } : e
      ),
    }));
  }, []);

  const createPayment = React.useCallback(async (input: PaymentInput) => {
    const created = await getRepository().createPayment(input);
    setRawSnapshot((prev) => ({
      ...prev,
      payments: [created, ...prev.payments],
    }));
    return created;
  }, []);

  const updatePayment = React.useCallback(
    async (id: string, input: PaymentInput) => {
      const updated = await getRepository().updatePayment(id, input);
      setRawSnapshot((prev) => ({
        ...prev,
        payments: prev.payments.map((p) => (p.id === id ? updated : p)),
      }));
      return updated;
    },
    []
  );

  const deletePayment = React.useCallback(async (id: string) => {
    const deletedAt = await getRepository().deletePayment(id);
    setRawSnapshot((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === id ? { ...p, deletedAt } : p
      ),
    }));
  }, []);

  const createWorkOrder = React.useCallback(async (input: WorkOrderInput) => {
    const result = await getRepository().createWorkOrder(input);
    setRawSnapshot((prev) => ({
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

  const updateWorkOrder = React.useCallback(
    async (
      id: string,
      patch: Partial<
        Pick<
          WorkOrder,
          "workerId" | "scheduledDate" | "agreedLaborCost" | "status" | "instructions"
        >
      >
    ) => {
      const updated = await getRepository().updateWorkOrder(id, patch);
      setRawSnapshot((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((wo) => (wo.id === id ? updated : wo)),
      }));
      return updated;
    },
    []
  );

  const deleteWorkOrder = React.useCallback(async (id: string) => {
    const deletedAt = await getRepository().deleteWorkOrder(id);
    setRawSnapshot((prev) => ({
      ...prev,
      workOrders: prev.workOrders.map((wo) =>
        wo.id === id ? { ...wo, deletedAt } : wo
      ),
    }));
  }, []);

  const restoreEntity = React.useCallback(
    async (
      kind: ArchivedEntityKind,
      id: string,
      parentProjectId?: string
    ) => {
      await getRepository().restoreEntity(kind, id, parentProjectId);
      setRawSnapshot((prev) => {
        if (kind === "client") {
          return {
            ...prev,
            clients: prev.clients.map((c) =>
              c.id === id ? { ...c, deletedAt: null } : c
            ),
          };
        }
        if (kind === "project") {
          return {
            ...prev,
            projects: prev.projects.map((p) =>
              p.id === id ? { ...p, deletedAt: null } : p
            ),
          };
        }
        if (kind === "service") {
          return {
            ...prev,
            projects: prev.projects.map((p) => {
              if (parentProjectId && p.id !== parentProjectId) return p;
              return {
                ...p,
                services: p.services.map((s) =>
                  s.id === id ? { ...s, deletedAt: null } : s
                ),
              };
            }),
          };
        }
        if (kind === "expense") {
          return {
            ...prev,
            expenses: prev.expenses.map((e) =>
              e.id === id ? { ...e, deletedAt: null } : e
            ),
          };
        }
        if (kind === "payment") {
          return {
            ...prev,
            payments: prev.payments.map((p) =>
              p.id === id ? { ...p, deletedAt: null } : p
            ),
          };
        }
        if (kind === "catalog") {
          return {
            ...prev,
            catalog: prev.catalog.map((c) =>
              c.id === id ? { ...c, active: true, deletedAt: null } : c
            ),
          };
        }
        if (kind === "worker") {
          return {
            ...prev,
            workers: prev.workers.map((w) =>
              w.id === id ? { ...w, active: true, deletedAt: null } : w
            ),
          };
        }
        return {
          ...prev,
          workOrders: prev.workOrders.map((wo) =>
            wo.id === id ? { ...wo, deletedAt: null } : wo
          ),
        };
      });
    },
    []
  );

  const updateSettings = React.useCallback(async (patch: Partial<AppSettings>) => {
    const updated = await getRepository().updateSettings(patch);
    setRawSnapshot((prev) => ({ ...prev, settings: updated }));
    return updated;
  }, []);

  const resetDemoData = React.useCallback(async () => {
    const repo = getRepository();
    if (!repo.resetDemoData) return;
    const fresh = await repo.resetDemoData();
    setRawSnapshot(fresh);
    showToast("Datos de prueba restaurados");
  }, [showToast]);

  const value = React.useMemo<AppContextValue>(
    () => ({
      snapshot,
      rawSnapshot,
      hydrated,
      dataSource,
      error,
      theme,
      toggleTheme,
      setThemeMode,
      commandOpen,
      setCommandOpen,
      drawer,
      pendingProjectDraft,
      setPendingProjectDraft,
      openDrawer,
      closeDrawer,
      toastMessage,
      showToast,
      confirm,
      createClient,
      updateClient,
      deleteClient,
      createCatalogItem,
      updateCatalogItem,
      deleteCatalogItem,
      createWorker,
      updateWorker,
      deleteWorker,
      createProject,
      updateProject,
      updateProjectStatus,
      deleteProject,
      addProjectService,
      updateProjectService,
      updateProjectServiceStatus,
      deleteProjectService,
      createExpense,
      updateExpense,
      deleteExpense,
      createPayment,
      updatePayment,
      deletePayment,
      createWorkOrder,
      updateWorkOrder,
      deleteWorkOrder,
      restoreEntity,
      updateSettings,
      resetDemoData,
    }),
    [
      snapshot,
      rawSnapshot,
      hydrated,
      dataSource,
      error,
      theme,
      toggleTheme,
      setThemeMode,
      commandOpen,
      drawer,
      pendingProjectDraft,
      openDrawer,
      closeDrawer,
      toastMessage,
      showToast,
      confirm,
      createClient,
      updateClient,
      deleteClient,
      createCatalogItem,
      updateCatalogItem,
      deleteCatalogItem,
      createWorker,
      updateWorker,
      deleteWorker,
      createProject,
      updateProject,
      updateProjectStatus,
      deleteProject,
      addProjectService,
      updateProjectService,
      updateProjectServiceStatus,
      deleteProjectService,
      createExpense,
      updateExpense,
      deleteExpense,
      createPayment,
      updatePayment,
      deletePayment,
      createWorkOrder,
      updateWorkOrder,
      deleteWorkOrder,
      restoreEntity,
      updateSettings,
      resetDemoData,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <ConfirmDialog
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.options.title ?? ""}
        description={pendingConfirm?.options.description}
        confirmLabel={pendingConfirm?.options.confirmLabel}
        cancelLabel={pendingConfirm?.options.cancelLabel}
        variant={pendingConfirm?.options.variant}
        onConfirm={() => handleConfirmChoice(true)}
        onCancel={() => handleConfirmChoice(false)}
      />
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = React.useContext(AppContext);
  if (!ctx) throw new Error("useApp debe usarse dentro de AppProvider");
  return ctx;
}
