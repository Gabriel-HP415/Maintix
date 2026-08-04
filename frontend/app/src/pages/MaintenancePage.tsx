import { useState } from "react";
import { Link } from "react-router-dom";
import type { WorkOrderDto, WorkOrderStatus, WorkOrderPriority } from "@/types";
import {
  ColumnDef, DataTable, FilterBar, StatusChip, PriorityChip, KpiCard,
} from "@/components";
import { useApiTable } from "@/hooks/useApiTable";
import { formatDate } from "@/lib/utils";

export default function MaintenancePage() {
  const [filters, setFilters] = useState({ priority: "" });
  // Use the unified API but pre-filter to "active" (anything except DONE / CANCELLED).
  const t = useApiTable<WorkOrderDto>({
    endpoint: "/work-orders",
    filters: {
      status: undefined,
      priority: filters.priority || undefined,
    },
  });
  // local "active-only" filter applied client-side because the active set spans multiple statuses
  const rows = t.rows.filter((w) => w.status !== "DONE" && w.status !== "CANCELLED");

  const totals = {
    all: rows.length,
    overdue: rows.filter((r) => r.dueDate && new Date(r.dueDate) < new Date()).length,
    inProgress: rows.filter((r) => r.status === "IN_PROGRESS").length,
    review: rows.filter((r) => r.status === "REVIEW").length,
  };

  const columns: ColumnDef<WorkOrderDto>[] = [
    { key: "woNumber", header: "WO #", sortable: true, render: (r) => <span className="font-label-md">{r.woNumber}</span> },
    { key: "title", header: "Title", sortable: true, render: (r) => r.title },
    { key: "equipmentAssetTag", header: "Equipment", render: (r) => r.equipmentAssetTag || "—", className: "text-text-secondary" },
    { key: "priority", header: "Priority", sortable: true, render: (r) => <PriorityChip priority={r.priority} /> },
    { key: "status", header: "Status", sortable: true, render: (r) => <StatusChip tone={(r.status === "IN_PROGRESS" ? "warning" : r.status === "REVIEW" ? "primary" : "info")}>{r.status.replace("_", " ")}</StatusChip> },
    { key: "assigneeName", header: "Assignee", render: (r) => r.assigneeName || "—" },
    { key: "dueDate", header: "Due", sortable: true, sortField: "dueDate", render: (r) => formatDate(r.dueDate), className: "text-text-secondary" },
    {
      key: "actions", header: "", className: "w-20 text-right",
      render: (r) => <Link to="/work-orders" className="text-primary hover:underline font-label-md text-label-md">Open →</Link>,
    },
  ];

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary">Maintenance</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">All active corrective and preventive work.</p>
        </div>
        <Link to="/work-orders" className="px-4 py-2 bg-primary-container text-white rounded-lg font-button text-button hover:bg-primary-hover">
          Open Kanban →
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-stack-md mb-stack-lg">
        <KpiCard label="Active" value={totals.all} icon="assignment_turned_in" tone="primary" />
        <KpiCard label="In progress" value={totals.inProgress} icon="build" tone="warning" />
        <KpiCard label="In review" value={totals.review} icon="rule" tone="info" />
        <KpiCard label="Overdue" value={totals.overdue} icon="warning" tone="error" />
      </div>

      <DataTable
        rows={rows} total={rows.length} page={t.page} size={t.size}
        onPageChange={t.setPage} sort={t.sort} onSortChange={t.setSort}
        isLoading={t.isLoading && t.rows.length === 0} error={t.error}
        columns={columns} rowKey={(r) => r.id}
        emptyTitle="No active maintenance work"
        toolbar={
          <FilterBar
            q={t.q} onQChange={t.setQ}
            fields={[{ key: "priority", type: "select", label: "All priorities", options: ["LOW","MEDIUM","HIGH","CRITICAL"].map((p) => ({ value: p, label: p })) }]}
            values={filters}
            onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
            onClear={() => { t.setQ(""); setFilters({ priority: "" }); }}
          />
        }
      />
    </div>
  );
}
