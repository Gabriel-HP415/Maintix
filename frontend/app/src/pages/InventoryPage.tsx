import { useMemo, useState } from "react";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import type { InventoryPartDto, InventoryMovementDto, InventoryStats } from "@/types";
import {
  ColumnDef, DataTable, FilterBar, FormModal, Field, ConfirmDialog, KpiCard,
} from "@/components";
import { useApiMutation } from "@/hooks/useApiMutation";
import { useApiTable } from "@/hooks/useApiTable";
import { api } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/utils";

const CAT_OPTS = [
  { value: "Mechanical", label: "Mechanical" },
  { value: "Electrical", label: "Electrical" },
  { value: "Hydraulic", label: "Hydraulic" },
  { value: "Lubricant", label: "Lubricant" },
  { value: "Consumable", label: "Consumable" },
];

const partSchema = z.object({
  sku: z.string().min(1, "SKU is required").max(50),
  name: z.string().min(1, "Name is required").max(200),
  category: z.string().optional().or(z.literal("")),
  unit: z.string().optional().or(z.literal("")),
  quantityOnHand: z.coerce.number().int().min(0, "Cannot be negative"),
  reorderPoint: z.coerce.number().int().min(0),
  reorderQuantity: z.coerce.number().int().min(1).optional(),
  unitCost: z.coerce.number().min(0).optional(),
  location: z.string().max(150).optional().or(z.literal("")),
  supplier: z.string().max(80).optional().or(z.literal("")),
});
type PartForm = z.infer<typeof partSchema>;

const defaults: PartForm = {
  sku: "", name: "", category: "", unit: "pcs",
  quantityOnHand: 0, reorderPoint: 5, reorderQuantity: 10, unitCost: 0,
  location: "", supplier: "",
};

export default function InventoryPage() {
  const [filters, setFilters] = useState({ category: "", lowStockOnly: false });
  const t = useApiTable<InventoryPartDto>({
    endpoint: "/inventory",
    filters: {
      category: filters.category || undefined,
      lowStockOnly: filters.lowStockOnly,
    },
  });
  const stats = useQuery({
    queryKey: ["inventory", "stats"],
    queryFn: async () => (await api.get<InventoryStats>("/inventory/stats")).data
  });

  const [showForm, setShowForm] = useState<{ mode: "create" | "edit"; row?: InventoryPartDto } | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<{ part: InventoryPartDto; delta: number } | null>(null);
  const [history, setHistory] = useState<{ part: InventoryPartDto; open: boolean } | null>(null);

  const adjustMut = useApiMutation<InventoryPartDto, { id: string; delta: number }>(
    async ({ id, delta }) => (await api.post<InventoryPartDto>(`/inventory/${id}/adjust`, { delta })).data,
    { successTitle: "Stock adjusted", errorTitle: "Could not adjust stock", invalidate: [["inventory"], ["inventory", "stats"]] }
  );

  const delMut = useApiMutation<unknown, string>(async (id) => (await api.delete(`/inventory/${id}`)).data, {
    successTitle: "Part deleted", errorTitle: "Could not delete part",
    invalidate: [["inventory"], ["inventory", "stats"]],
  });
  const [confirmDelete, setConfirmDelete] = useState<InventoryPartDto | null>(null);

  const columns: ColumnDef<InventoryPartDto>[] = [
    { key: "sku", header: "SKU", sortable: true, sortField: "sku",
      render: (r) => <span className="font-label-md text-label-md">{r.sku}</span> },
    { key: "name", header: "Name", sortable: true, sortField: "name", render: (r) => r.name },
    { key: "category", header: "Category", render: (r) => r.category || "—", className: "text-text-secondary" },
    { key: "location", header: "Location", render: (r) => r.location || "—", className: "text-text-secondary" },
    { key: "quantityOnHand", header: "Qty", sortable: true, className: "text-right",
      render: (r) => <span className={`font-label-md ${r.lowStock ? "text-error" : "text-text-primary"}`}>{r.quantityOnHand}</span> },
    { key: "reorderPoint", header: "Reorder At", sortable: true, className: "text-right text-text-secondary", render: (r) => r.reorderPoint },
    { key: "unitCost", header: "Unit Cost", sortable: true, className: "text-right",
      render: (r) => r.unitCost != null ? `$${r.unitCost.toFixed(2)}` : "—" },
    {
      key: "actions", header: "Adjust", render: (r) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setAdjustTarget({ part: r, delta: -1 })} className="p-1 rounded hover:bg-surface-container-low border border-border-subtle" aria-label="Decrement">
            <span className="material-symbols-outlined text-[16px]">remove</span>
          </button>
          <button onClick={() => setAdjustTarget({ part: r, delta: 1 })} className="p-1 rounded hover:bg-surface-container-low border border-border-subtle" aria-label="Increment">
            <span className="material-symbols-outlined text-[16px]">add</span>
          </button>
          <button onClick={() => setHistory({ part: r, open: true })} className="p-1 rounded hover:bg-surface-container-low border border-border-subtle" aria-label="History" title="Stock movements">
            <span className="material-symbols-outlined text-[16px]">history</span>
          </button>
          <button onClick={() => setShowForm({ mode: "edit", row: r })} className="p-1 rounded hover:bg-surface-container-low border border-border-subtle" aria-label="Edit">
            <span className="material-symbols-outlined text-[16px]">edit</span>
          </button>
          <button onClick={() => setConfirmDelete(r)} className="p-1 rounded hover:bg-error/10 border border-border-subtle text-error" aria-label="Delete">
            <span className="material-symbols-outlined text-[16px]">delete</span>
          </button>
        </div>
      ),
    },
  ];

  const initialForm = useMemo<PartForm>(() => {
    if (!showForm || showForm.mode === "create") return defaults;
    const r = showForm.row!;
    return { ...defaults,
      sku: r.sku, name: r.name, category: r.category ?? "", unit: r.unit ?? "pcs",
      quantityOnHand: r.quantityOnHand, reorderPoint: r.reorderPoint,
      reorderQuantity: r.reorderQuantity ?? 10, unitCost: r.unitCost ?? 0,
      location: r.location ?? "", supplier: r.supplier ?? "" };
  }, [showForm]);

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary">Inventory — Spare Parts</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">Manage SKUs, stock levels, and reorder thresholds.</p>
        </div>
        <button onClick={() => setShowForm({ mode: "create" })} className="bg-primary-container text-on-primary font-button text-button py-2 px-4 rounded flex items-center gap-2 hover:bg-primary-hover shadow-sm">
          <span className="material-symbols-outlined text-[18px]">add</span> Add Part
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-stack-md mb-stack-lg">
        <KpiCard label="Total SKUs" value={stats.data?.totalSkus ?? 0} icon="inventory_2" tone="primary" />
        <KpiCard label="Units on hand" value={stats.data?.totalUnits ?? 0} icon="storage" tone="info" />
        <KpiCard label="Inventory value" value={`$${(stats.data?.totalValue ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`} icon="payments" tone="success" />
        <KpiCard label="Low stock" value={stats.data?.lowStockCount ?? 0} icon="warning" tone="warning" />
      </div>

      <DataTable
        rows={t.rows} total={t.total} page={t.page} size={t.size}
        onPageChange={t.setPage} sort={t.sort} onSortChange={t.setSort}
        isLoading={t.isLoading && t.rows.length === 0} error={t.error}
        columns={columns} rowKey={(r) => r.id}
        emptyTitle="No parts match the filters"
        toolbar={
          <FilterBar
            q={t.q} onQChange={t.setQ}
            fields={[
              { key: "category", type: "select", label: "All categories", options: CAT_OPTS },
            ]}
            values={{ category: filters.category }}
            onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v, ...(k === "category" ? { lowStockOnly: false } : {}) }))}
            onClear={() => { t.setQ(""); setFilters({ category: "", lowStockOnly: false }); }}
            rightExtras={
              <label className="flex items-center gap-2 font-caption text-caption text-text-secondary px-2">
                <input type="checkbox" checked={filters.lowStockOnly} onChange={(e) => setFilters((p) => ({ ...p, lowStockOnly: e.target.checked }))} className="rounded border-border-subtle" />
                Low stock only
              </label>
            }
          />
        }
      />

      {showForm && (
        <FormModal<PartForm, InventoryPartDto>
          open={showForm !== null}
          onClose={() => setShowForm(null)}
          mode={showForm.mode}
          title={showForm.mode === "edit" ? `Edit ${showForm.row?.name}` : "Add Part"}
          schema={partSchema}
          defaultValues={initialForm}
          submit={async (v) => {
            if (showForm.mode === "edit" && showForm.row) {
              return (await api.put<InventoryPartDto>(`/inventory/${showForm.row.id}`, v)).data;
            }
            return (await api.post<InventoryPartDto>("/inventory", v)).data;
          }}
          invalidate={[["inventory"], ["inventory", "stats"]]}
          size="md"
        >
          {(form) => (
            <div className="grid grid-cols-2 gap-4">
              <Field form={form} name="sku" label="SKU" required>
                <input {...form.register("sku")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="name" label="Name" required>
                <input {...form.register("name")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="category" label="Category">
                <select {...form.register("category")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  <option value="">— any —</option>
                  {CAT_OPTS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </Field>
              <Field form={form} name="unit" label="Unit">
                <input {...form.register("unit")} placeholder="pcs" className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="quantityOnHand" label="Quantity on hand">
                <input type="number" min={0} {...form.register("quantityOnHand", { valueAsNumber: true })} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="reorderPoint" label="Reorder point">
                <input type="number" min={0} {...form.register("reorderPoint", { valueAsNumber: true })} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="reorderQuantity" label="Reorder qty">
                <input type="number" min={1} {...form.register("reorderQuantity", { valueAsNumber: true })} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="unitCost" label="Unit cost ($)">
                <input type="number" min={0} step="0.01" {...form.register("unitCost", { valueAsNumber: true })} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="location" label="Location">
                <input {...form.register("location")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="supplier" label="Supplier">
                <input {...form.register("supplier")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
            </div>
          )}
        </FormModal>
      )}

      <ConfirmDialog
        open={!!adjustTarget}
        title={`Adjust stock by ${adjustTarget?.delta ?? 0}?`}
        description={adjustTarget ? `${adjustTarget.part.sku} — ${adjustTarget.part.name}: new on-hand will be ${adjustTarget.part.quantityOnHand + adjustTarget.delta}.` : undefined}
        confirmLabel={adjustTarget && adjustTarget.delta < 0 ? "Decrement" : "Increment"}
        isLoading={adjustMut.isPending}
        onCancel={() => setAdjustTarget(null)}
        onConfirm={() => {
          if (!adjustTarget) return;
          adjustMut.mutate({ id: adjustTarget.part.id, delta: adjustTarget.delta }, { onSuccess: () => setAdjustTarget(null) });
        }}
      />

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete part?"
        description={confirmDelete ? `${confirmDelete.sku} — ${confirmDelete.name} will be permanently removed.` : undefined}
        confirmLabel="Delete"
        destructive
        isLoading={delMut.isPending}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          delMut.mutate(confirmDelete.id, { onSuccess: () => setConfirmDelete(null) });
        }}
      />

      <PartHistoryModal open={!!history && history.open} part={history?.part} onClose={() => setHistory(null)} />
    </div>
  );
}

function PartHistoryModal({ open, part, onClose }: { open: boolean; part?: InventoryPartDto | null; onClose: () => void }) {
  const history = useQuery({
    queryKey: ["inventory", "movements", part?.id],
    queryFn: async () => {
      const r = await api.get<{ content: InventoryMovementDto[]; totalElements: number }>(`/inventory/${part!.id}/movements?page=0&size=50`);
      return r.data;
    },
    enabled: open && !!part,
  });
  if (!open || !part) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-[0px_20px_50px_rgba(0,0,0,0.15)] w-full max-w-2xl max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-4 border-b border-border-subtle flex justify-between items-center sticky top-0 bg-white">
          <h3 className="font-headline-sm text-headline-sm">Stock movements — {part.sku}</h3>
          <button onClick={onClose} className="text-text-secondary hover:text-text-primary">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="p-4">
          {(history.data?.content ?? []).length === 0 ? (
            <p className="text-text-secondary text-center py-6">No movements recorded yet.</p>
          ) : (
            <table className="w-full text-body-md">
              <thead className="bg-surface-container-low">
                <tr className="text-left font-label-md text-text-secondary">
                  <th className="p-3">Date</th>
                  <th className="p-3">Δ</th>
                  <th className="p-3">After</th>
                  <th className="p-3">Reason</th>
                  <th className="p-3">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {(history.data?.content ?? []).map((m) => (
                  <tr key={m.id} className="hover:bg-surface-container-low/60">
                    <td className="p-3">{formatDateTime(m.createdAt)}</td>
                    <td className={`p-3 font-label-md ${m.delta > 0 ? "text-success" : m.delta < 0 ? "text-error" : ""}`}>{m.delta > 0 ? `+${m.delta}` : m.delta}</td>
                    <td className="p-3 font-label-md">{m.quantityAfter}</td>
                    <td className="p-3 text-text-secondary">{m.reason}</td>
                    <td className="p-3 text-text-secondary">{m.actorName ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
