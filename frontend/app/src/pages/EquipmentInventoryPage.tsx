import { useMemo, useState } from "react";
import QRCode from "react-qr-code";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import type {
  EquipmentDto, EquipmentCategory, DepartmentDto, EquipmentSummary,
} from "@/types";
import {
  ColumnDef, DataTable, FilterBar, FilterField,
  FormModal, Field, ConfirmDialog, KpiCard, StatusChip,
} from "@/components";
import { useApiMutation } from "@/hooks/useApiMutation";
import { useApiTable } from "@/hooks/useApiTable";
import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { formatDate } from "@/lib/utils";

const STATUS_OPTS = [
  { value: "RUNNING", label: "Running" },
  { value: "MAINTENANCE", label: "Maintenance" },
  { value: "BROKEN", label: "Broken" },
  { value: "INACTIVE", label: "Inactive" },
];
const CATEGORY_OPTS: { value: EquipmentCategory; label: string }[] = [
  { value: "MECHANICAL", label: "Mechanical" },
  { value: "ELECTRICAL", label: "Electrical" },
  { value: "HYDRAULIC", label: "Hydraulic" },
  { value: "PNEUMATIC", label: "Pneumatic" },
  { value: "ELECTRONIC", label: "Electronic" },
  { value: "OTHER", label: "Other" },
];
const CRIT_OPTS = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];

const equipmentSchema = z.object({
  assetTag: z.string().min(1, "Asset tag is required").max(50),
  name: z.string().min(1, "Name is required").max(200),
  manufacturer: z.string().max(100).optional().or(z.literal("")),
  model: z.string().max(100).optional().or(z.literal("")),
  serialNumber: z.string().max(100).optional().or(z.literal("")),
  category: z.string(),
  status: z.string(),
  departmentId: z.string().optional(),
  location: z.string().max(150).optional().or(z.literal("")),
  criticality: z.string().optional().or(z.literal("")),
  healthScore: z.coerce.number().int().min(0).max(100),
  installedAt: z.string().optional().or(z.literal("")),
  warrantyExpiresAt: z.string().optional().or(z.literal("")),
  nextMaintenanceAt: z.string().optional().or(z.literal("")),
  purchaseCost: z.coerce.number().min(0).optional(),
  notes: z.string().max(2000).optional().or(z.literal("")),
});
type EquipmentForm = z.infer<typeof equipmentSchema>;

const defaults: EquipmentForm = {
  assetTag: "", name: "", manufacturer: "", model: "", serialNumber: "",
  category: "MECHANICAL", status: "RUNNING", departmentId: "", location: "",
  criticality: "MEDIUM", healthScore: 100, installedAt: "", warrantyExpiresAt: "",
  nextMaintenanceAt: "", purchaseCost: 0, notes: "",
};

export default function EquipmentInventoryPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    status: "", category: "", departmentId: "", criticality: "",
    healthMin: "", healthMax: "",
  });
  const t = useApiTable<EquipmentDto, Record<string, unknown>>({
    endpoint: "/equipment",
    filters: {
      status: filters.status || undefined,
      category: filters.category || undefined,
      departmentId: filters.departmentId || undefined,
      criticality: filters.criticality || undefined,
      healthMin: filters.healthMin || undefined,
      healthMax: filters.healthMax || undefined,
    },
    initialSize: 20,
  });

  const summary = (t.data?.summary ?? {}) as unknown as EquipmentSummary;
  const departments = useQuery({
    queryKey: ["departments", "all"],
    queryFn: async () => (await api.get<DepartmentDto[]>("/departments")).data
  });

  const [showForm, setShowForm] = useState<{ mode: "create" | "edit"; row?: EquipmentDto } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<EquipmentDto | null>(null);
  const [showQr, setShowQr] = useState<EquipmentDto | null>(null);

  const delMut = useApiMutation<unknown, string>(async (id) => (await api.delete(`/equipment/${id}`)).data, {
    invalidate: [["equipment"]],
    successTitle: "Equipment deleted",
    errorTitle: "Could not delete equipment",
  });

  const filterFields: FilterField[] = [
    { key: "status", type: "select", label: "All status", options: STATUS_OPTS },
    { key: "category", type: "select", label: "All categories", options: CATEGORY_OPTS as any },
    { key: "departmentId", type: "select", label: "All departments", options: (departments.data ?? []).map((d) => ({ value: d.id, label: d.name })) },
    { key: "criticality", type: "select", label: "All criticality", options: CRIT_OPTS },
    { key: "healthMin", type: "number", label: "Health ≥", width: "w-20" },
    { key: "healthMax", type: "number", label: "Health ≤", width: "w-20" },
  ];

  const columns: ColumnDef<EquipmentDto>[] = [
    {
      key: "assetTag", header: "Asset Tag", sortable: true, sortField: "assetTag",
      render: (r) => <Link to={`/equipment/${r.id}`} className="text-primary hover:underline font-label-md text-label-md">{r.assetTag}</Link>,
    },
    { key: "name", header: "Name", sortable: true, render: (r) => r.name },
    { key: "category", header: "Category", sortable: true, render: (r) => r.category ?? "—", className: "text-text-secondary" },
    { key: "status", header: "Status", sortable: true, render: (r) => <StatusChip tone={(r.status === "RUNNING" ? "success" : r.status === "MAINTENANCE" ? "warning" : r.status === "BROKEN" ? "error" : "neutral")}>{r.status}</StatusChip> },
    { key: "departmentId", header: "Department", sortable: true, sortField: "department.name", render: (r) => r.departmentName ?? "—", className: "text-text-secondary" },
    { key: "location", header: "Location", render: (r) => r.location ?? "—", className: "text-text-secondary" },
    { key: "healthScore", header: "Health", sortable: true, render: (r) => (r.healthScore != null ? `${r.healthScore}%` : "—"), className: "text-text-primary font-label-md" },
    { key: "nextMaintenanceAt", header: "Next Maint.", sortable: true, sortField: "nextMaintenanceAt", render: (r) => formatDate(r.nextMaintenanceAt), className: "text-text-secondary" },
    {
      key: "actions", header: "", className: "w-32 text-right",
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowQr(r);
            }}
            className="text-text-secondary hover:text-primary p-1 rounded"
            aria-label="QR Code"
          >
            <span className="material-symbols-outlined text-[18px]">
              qr_code_2
            </span>
          </button>
          <button onClick={(e) => { e.stopPropagation(); setShowForm({ mode: "edit", row: r }); }} className="text-text-secondary hover:text-primary p-1 rounded hover:bg-surface-container-low" aria-label="Edit">
            <span className="material-symbols-outlined text-[18px]">edit</span>
          </button>
          <button onClick={(e) => { e.stopPropagation(); setConfirmDelete(r); }} className="text-error hover:bg-error/10 p-1 rounded" aria-label="Delete">
            <span className="material-symbols-outlined text-[18px]">delete</span>
          </button>
          <Link to={`/equipment/${r.id}`} className="text-text-secondary hover:text-primary p-1 rounded" aria-label="Open">
            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
          </Link>
        </div>
      ),
    },
  ];

  const initialForm = useMemo<EquipmentForm>(() => {
    if (!showForm || showForm.mode === "create") return defaults;
    const r = showForm.row!;
    return {
      ...defaults,
      assetTag: r.assetTag, name: r.name, manufacturer: r.manufacturer ?? "", model: r.model ?? "",
      serialNumber: r.serialNumber ?? "", category: r.category ?? "MECHANICAL", status: r.status,
      departmentId: r.departmentId ?? "", location: r.location ?? "", criticality: r.criticality ?? "MEDIUM",
      healthScore: r.healthScore ?? 100,
      installedAt: r.installedAt ?? "", warrantyExpiresAt: r.warrantyExpiresAt ?? "",
      nextMaintenanceAt: r.nextMaintenanceAt ?? "", purchaseCost: r.purchaseCost ?? 0,
      notes: r.notes ?? "",
    };
  }, [showForm]);

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary tracking-tight">Equipment Inventory</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">Manage, track, and maintain all registered assets across facilities.</p>
        </div>
        <button
          onClick={() => setShowForm({ mode: "create" })}
          className="bg-primary-container text-on-primary font-button text-button py-2 px-4 rounded flex items-center gap-2 hover:bg-primary-hover transition-colors shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Add Equipment
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-stack-md mb-stack-lg">
        <KpiCard label="Total" value={summary.total ?? 0} icon="precision_manufacturing" tone="primary" />
        <KpiCard label="Running" value={summary.byStatus?.RUNNING ?? 0} icon="check_circle" tone="success" />
        <KpiCard label="In maintenance" value={summary.byStatus?.MAINTENANCE ?? 0} icon="build" tone="warning" />
        <KpiCard label="Broken" value={summary.byStatus?.BROKEN ?? 0} icon="warning" tone="error" />
      </div>

      <DataTable
        rows={t.rows} total={t.total} page={t.page} size={t.size}
        onPageChange={t.setPage} sort={t.sort} onSortChange={t.setSort}
        isLoading={t.isLoading && t.rows.length === 0} error={t.error}
        columns={columns} rowKey={(r) => r.id}
        emptyTitle="No equipment matches the filters"
        emptyDescription="Reset filters or clear the search box."
        toolbar={
          <FilterBar
            q={t.q} onQChange={t.setQ}
            fields={filterFields}
            values={filters} onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
            onClear={() => { t.setQ(""); setFilters({ status: "", category: "", departmentId: "", criticality: "", healthMin: "", healthMax: "" }); }}
          />
        }
        onRowClick={(r) => navigate(`/equipment/${r.id}`)}
      />

      {showForm && (
        <FormModal<EquipmentForm, EquipmentDto>
          open={showForm !== null}
          onClose={() => setShowForm(null)}
          mode={showForm.mode}
          title={showForm.mode === "edit" ? `Edit ${showForm.row?.name}` : "Add Equipment"}
          schema={equipmentSchema}
          defaultValues={initialForm}
          submit={async (values) => {
            const payload = {
              ...values,
              departmentId: values.departmentId || null,
              purchaseCost: values.purchaseCost || undefined,
            };
            if (showForm.mode === "edit" && showForm.row) {
              const r = await api.put<EquipmentDto>(`/equipment/${showForm.row.id}`, payload);
              return r.data;
            } else {
              const r = await api.post<EquipmentDto>("/equipment", payload);
              return r.data;
            }
          }}
          invalidate={[["equipment"], ["equipment", "tree"]]}
          size="lg"
        >
          {(form) => (
            <div className="grid grid-cols-2 gap-4">
              <Field form={form} name="assetTag" label="Asset tag" required>
                <input {...form.register("assetTag")} className="w-full px-3 py-2 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary-container outline-none" />
              </Field>
              <Field form={form} name="name" label="Name" required>
                <input {...form.register("name")} className="w-full px-3 py-2 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary-container outline-none" />
              </Field>
              <Field form={form} name="manufacturer" label="Manufacturer">
                <input {...form.register("manufacturer")} className="w-full px-3 py-2 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary-container outline-none" />
              </Field>
              <Field form={form} name="model" label="Model">
                <input {...form.register("model")} className="w-full px-3 py-2 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary-container outline-none" />
              </Field>
              <Field form={form} name="serialNumber" label="Serial number">
                <input {...form.register("serialNumber")} className="w-full px-3 py-2 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary-container outline-none" />
              </Field>
              <Field form={form} name="category" label="Category">
                <select {...form.register("category")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  {CATEGORY_OPTS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </Field>
              <Field form={form} name="status" label="Status">
                <select {...form.register("status")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  {STATUS_OPTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </Field>
              <Field form={form} name="departmentId" label="Department">
                <select {...form.register("departmentId")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  <option value="">— None —</option>
                  {(departments.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </Field>
              <Field form={form} name="location" label="Location">
                <input {...form.register("location")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="criticality" label="Criticality">
                <select {...form.register("criticality")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  {CRIT_OPTS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </Field>
              <Field form={form} name="healthScore" label="Health score (0-100)">
                <input type="number" min={0} max={100} {...form.register("healthScore", { valueAsNumber: true })} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="installedAt" label="Installed at">
                <input type="date" {...form.register("installedAt")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="warrantyExpiresAt" label="Warranty expires">
                <input type="date" {...form.register("warrantyExpiresAt")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="nextMaintenanceAt" label="Next maintenance">
                <input type="date" {...form.register("nextMaintenanceAt")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="purchaseCost" label="Purchase cost">
                <input type="number" min={0} step="0.01" {...form.register("purchaseCost", { valueAsNumber: true })} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="notes" label="Notes" className="col-span-2">
                <textarea {...form.register("notes")} rows={3} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
            </div>
          )}
        </FormModal>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete equipment?"
        description={confirmDelete ? `${confirmDelete.assetTag} — ${confirmDelete.name} will be permanently removed.` : undefined}
        confirmLabel="Delete"
        destructive
        isLoading={delMut.isPending}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          const id = confirmDelete.id;
          delMut.mutate(id, { onSuccess: () => setConfirmDelete(null) });
        }}
      />
      {showQr && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setShowQr(null)}
        >
          <div
            className="bg-white rounded-xl p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-semibold mb-4">
              QR Code
            </h2>

            <QRCode
              value={`${window.location.origin}/equipment/${showQr.id}`}
              size={220}
            />

            <p className="mt-4 text-center text-sm text-gray-600">
              {showQr.assetTag}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
