"use client";

import * as React from "react";
import { Plus } from "@/components/icons";
import { ProjectsTable } from "@/components/shared/projects-table";
import { Button } from "@/components/ui/button";
import {
  PageHeader,
  Panel,
  SegmentedControl,
} from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import type { ProjectStatus } from "@/domain/types";

type StatusFilter = "todos" | ProjectStatus;

export default function ProyectosPage() {
  const { snapshot, openDrawer } = useApp();
  const [filter, setFilter] = React.useState<StatusFilter>("todos");

  const countBy = (status: StatusFilter) =>
    status === "todos"
      ? snapshot.projects.length
      : snapshot.projects.filter((p) => p.status === status).length;

  const filtered = React.useMemo(() => {
    const list =
      filter === "todos"
        ? snapshot.projects
        : snapshot.projects.filter((p) => p.status === filter);
    return [...list].sort((a, b) => b.startDate.localeCompare(a.startDate));
  }, [snapshot.projects, filter]);

  return (
    <div>
      <PageHeader
        title="Proyectos"
        actions={
          <Button variant="primary" onClick={() => openDrawer("project")}>
            <Plus size={15} />
            Nuevo proyecto
          </Button>
        }
      />

      <Panel className="overflow-hidden">
        <div className="p-3 border-b border-[var(--border)] overflow-x-auto">
          <SegmentedControl
            value={filter}
            onChange={setFilter}
            options={[
              { value: "todos", label: "Todos", count: countBy("todos") },
              { value: "cotizado", label: "Cotizados", count: countBy("cotizado") },
              { value: "en_curso", label: "En curso", count: countBy("en_curso") },
              {
                value: "terminado",
                label: "Terminados",
                count: countBy("terminado"),
              },
              {
                value: "garantia",
                label: "En garantía",
                count: countBy("garantia"),
              },
            ]}
          />
        </div>

        <ProjectsTable
          projects={filtered}
          clients={snapshot.clients}
          expenses={snapshot.expenses}
          payments={snapshot.payments}
        />
      </Panel>
    </div>
  );
}
