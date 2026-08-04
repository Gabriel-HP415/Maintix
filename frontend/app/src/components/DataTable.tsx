import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Pagination } from "./Pagination";
import { EmptyState } from "./EmptyState";

export interface ColumnDef<T> {
  key: string;
  header: ReactNode;
  className?: string;
  render: (row: T) => ReactNode;
  sortable?: boolean;       // when true, header is clickable
  sortField?: string;       // override sort field name
}

export interface DataTableProps<T> {
  rows: T[];
  total: number;
  page: number;
  size: number;
  onPageChange: (n: number) => void;
  sort: string;
  onSortChange: (s: string) => void;
  isLoading: boolean;
  error?: unknown;
  columns: ColumnDef<T>[];
  rowKey: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  topRight?: ReactNode;
  toolbar?: ReactNode;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  rows, total, page, size, onPageChange,
  sort, onSortChange, isLoading, error,
  columns, rowKey,
  emptyTitle = "Nothing here yet",
  emptyDescription,
  topRight,
  toolbar,
  onRowClick,
}: DataTableProps<T>) {

  if (error) {
    return (
      <div className="bg-error/10 border border-error/30 rounded-xl p-6 text-error font-body-md">
        <strong>Couldn't load data.</strong> Please retry.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col">
      {(toolbar || topRight) && (
        <div className="p-4 border-b border-border-subtle bg-surface-container-lowest flex flex-col gap-3 md:flex-row md:justify-between md:items-center">
          <div className="flex-1">{toolbar}</div>
          {topRight && <div className="flex items-center gap-2">{topRight}</div>}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-body-md">
          <thead className="bg-surface-container-low border-b border-border-subtle">
            <tr className="text-left font-label-md text-label-md text-text-secondary">
              {columns.map((c) => {
                const active = sort.includes(`${c.sortField ?? c.key},`);
                return (
                  <th key={c.key} className={cn("p-3", c.className)}>
                    {c.sortable ? (
                      <button
                        onClick={() => onSortChange(toggle(sort, c.sortField ?? c.key))}
                        className={cn("inline-flex items-center gap-1 hover:text-text-primary", active && "text-primary")}
                      >
                        {c.header}
                        <span className="material-symbols-outlined text-[14px]">
                          {active ? (sort.includes("desc") ? "arrow_downward" : "arrow_upward") : "unfold_more"}
                        </span>
                      </button>
                    ) : c.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {isLoading && rows.length === 0 && (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`skel-${i}`} className="animate-pulse">
                  {columns.map((c, j) => (
                    <td key={c.key + "_" + j} className="p-3">
                      <div className="h-4 bg-surface-container-high rounded w-full max-w-[120px]" />
                    </td>
                  ))}
                </tr>
              ))
            )}
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "hover:bg-surface-container-low/60 transition-colors",
                  onRowClick && "cursor-pointer"
                )}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn("p-3 text-text-primary", c.className)}>
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))}
            {!isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} size={size} total={total} onPageChange={onPageChange} />
    </div>
  );
}

function toggle(current: string, field: string): string {
  const parts = current ? current.split(";") : [];
  const me = parts.find((p) => p.split(",")[0] === field);
  if (!me) return current ? `${current};${field},asc` : `${field},asc`;
  const dir = me.split(",")[1];
  const without = parts.filter((p) => p !== me);
  return (without.length ? without.join(";") + ";" : "") + `${field},${dir === "asc" ? "desc" : "asc"}`;
}
