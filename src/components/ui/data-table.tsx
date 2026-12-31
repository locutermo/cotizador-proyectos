"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { EmptyState } from "./primitives";

export interface DataTableColumn<T> {
  id: string;
  header: React.ReactNode;
  align?: "left" | "right";
  widthClass?: string;
  /** Hides this column below the given breakpoint on the table view to prevent tablet overflow */
  hideBelow?: "sm" | "md" | "lg" | "xl";
  headerClassName?: string;
  cellClassName?: string;
  cell: (row: T) => React.ReactNode;
  footer?: React.ReactNode;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  keyExtractor: (row: T) => string;
  onRowClick?: (row: T) => void;
  /** Card layout rendered below `tableBreakpoint` so phones never need horizontal scrolling */
  renderMobileCard: (row: T) => React.ReactNode;
  /** Breakpoint where the tabular layout replaces mobile cards (defaults to `md`) */
  tableBreakpoint?: "sm" | "md" | "lg";
  /** Optional inline row editor rendered in place of the row on both mobile and desktop */
  isRowEditing?: (row: T) => boolean;
  renderEditingRow?: (row: T) => React.ReactNode;
  mobileFooter?: React.ReactNode;
  emptyText?: string;
  emptyAction?: React.ReactNode;
  compact?: boolean;
}

function hideBelowClass(bp?: "sm" | "md" | "lg" | "xl"): string {
  if (bp === "sm") return "hidden sm:table-cell";
  if (bp === "md") return "hidden md:table-cell";
  if (bp === "lg") return "hidden lg:table-cell";
  if (bp === "xl") return "hidden xl:table-cell";
  return "";
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  onRowClick,
  renderMobileCard,
  tableBreakpoint = "md",
  isRowEditing,
  renderEditingRow,
  mobileFooter,
  emptyText = "Sin registros",
  emptyAction,
  compact = false,
}: DataTableProps<T>) {
  if (data.length === 0) {
    return <EmptyState text={emptyText} action={emptyAction} />;
  }

  const hasFooter = columns.some((c) => c.footer !== undefined);
  const mobileWrapClass =
    tableBreakpoint === "sm"
      ? "sm:hidden"
      : tableBreakpoint === "lg"
        ? "lg:hidden"
        : "md:hidden";
  const desktopWrapClass =
    tableBreakpoint === "sm"
      ? "hidden sm:block"
      : tableBreakpoint === "lg"
        ? "hidden lg:block"
        : "hidden md:block";

  return (
    <>
      {/* Mobile Card List (touch-friendly, zero horizontal scroll) */}
      <div className={cn(mobileWrapClass, "divide-y divide-[var(--border)]")}>
        {data.map((row) => {
          const key = keyExtractor(row);
          if (isRowEditing?.(row) && renderEditingRow) {
            return <div key={key}>{renderEditingRow(row)}</div>;
          }
          if (onRowClick) {
            return (
              <div
                key={key}
                role="button"
                tabIndex={0}
                onClick={() => onRowClick(row)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onRowClick(row);
                  }
                }}
                className="p-3.5 active:bg-[var(--surface-hover)] hover:bg-[var(--surface-hover)]/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand)]"
              >
                {renderMobileCard(row)}
              </div>
            );
          }
          return (
            <div key={key} className="p-3.5">
              {renderMobileCard(row)}
            </div>
          );
        })}
        {mobileFooter ? (
          <div className="px-3.5 py-3 bg-[var(--sidebar)]/50 border-t border-[var(--border)]">
            {mobileFooter}
          </div>
        ) : null}
      </div>

      {/* Tablet & Desktop Table */}
      <div className={cn(desktopWrapClass, "overflow-x-auto")}>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
              {columns.map((col) => (
                <th
                  key={col.id}
                  className={cn(
                    compact ? "py-2 px-3" : "py-2.5 px-3",
                    col.align === "right" ? "text-right" : "text-left",
                    "whitespace-nowrap",
                    col.widthClass,
                    hideBelowClass(col.hideBelow),
                    col.headerClassName
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {data.map((row) => {
              const key = keyExtractor(row);
              if (isRowEditing?.(row) && renderEditingRow) {
                return (
                  <tr key={key}>
                    <td colSpan={columns.length} className="p-0">
                      {renderEditingRow(row)}
                    </td>
                  </tr>
                );
              }
              return (
                <tr
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "group text-[13px]",
                    onRowClick &&
                      "cursor-pointer hover:bg-[var(--surface-hover)] transition-colors"
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.id}
                      className={cn(
                        compact ? "py-2 px-3" : "py-2.5 px-3",
                        col.align === "right" ? "text-right" : "text-left",
                        hideBelowClass(col.hideBelow),
                        col.cellClassName
                      )}
                    >
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
          {hasFooter && (
            <tfoot>
              <tr className="border-t border-[var(--border)] text-[13px]">
                {columns.map((col) => (
                  <td
                    key={col.id}
                    className={cn(
                      "py-2.5 px-3",
                      col.align === "right" ? "text-right" : "text-left",
                      hideBelowClass(col.hideBelow)
                    )}
                  >
                    {col.footer ?? null}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </>
  );
}
