import { useMemo, useState } from "react";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import type {
  PurchaseOrderDto, PurchaseOrderStatus,
  SupplierDto, InventoryPartDto,
} from "@/types";
import { ColumnDef, DataTable, FilterBar, FormModal, Field, ConfirmDialog, KpiCard, StatusChip } from "@/components";
import { useApiMutation } from "@/hooks/useApiMutation";
import { useApiTable } from "@/hooks/useApiTable";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";

const STATUS_OPTS: { value: PurchaseOrderStatus; label: string; tone: "neutral" | "info" | "warning" | "success" | "error" }[] = [
  { value: "DRAFT",     label: "Draft",     tone: "neutral" },
  { value: "SUBMITTED", label: "Submitted", tone: "info" },
  { value: "APPROVED",  label: "Approved",  tone: "info" },
  { value: "ORDERED",   label: "Ordered",   tone: "warning" },
  { value: "RECEIVED",  label: "Received",  tone: "success" },
  { value: "CANCELLED", label: "Cancelled", tone: "error" },
];

const STATUS_TONE = Object.fromEntries(STATUS_OPTS.map((s) => [s.value, s.tone])) as Record<PurchaseOrderStatus, "neutral" | "info" | "warning" | "success" | "error">;

const lineSchema = z.object({
  partId: z.string().min(1, "Part required"),
  quantity: z.coerce.number().int().min(1, "Quantity ≥ 1"),
  unitCost: z.coerce.number().min(0),
});
type LineForm = z.infer<typeof lineSchema>;

const schema = z.object({
  poNumber: z.string().min(1, "PO number required").max(30),
  supplierId: z.string().min(1, "Supplier required"),
  orderDate: z.string().min(1, "Order date required"),
  expectedDate: z.string().optional().or(z.literal("")),
  notes: z.string().max(500).optional().or(z.literal("")),
  lines: z.array(lineSchema).min(1, "At least one line required"),
});
type Form = z.infer<typeof schema>;

const STATUS_TRANSITIONS: Record<PurchaseOrderStatus, PurchaseOrderStatus[]> = {
  DRAFT:     ["SUBMITTED", "CANCELLED"],
  SUBMITTED: ["APPROVED",  "CANCELLED"],
  APPROVED:  ["ORDERED",   "CANCELLED"],
  ORDERED:   ["RECEIVED",  "CANCELLED"],
  RECEIVED:  [],
  CANCELLED: [],
};

export default function PurchaseOrdersPage() {
  const [filters, setFilters] = useState({ status: "", supplierId: "" });
  const t = useApiTable<PurchaseOrderDto>({
    endpoint: "/inventory/purchase-orders",
    filters: {
      status: filters.status || undefined,
      supplierId: filters.supplierId || undefined,
    },
  });

  const summary = useQuery({
    queryKey: ["po", "summary"],
    queryFn: async () => (await api.get<{ openCount: number; committedCost: number; recent: PurchaseOrderDto[] }>("/inventory/purchase-orders/summary")).data,
  });
  const suppliers = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => (await api.get<SupplierDto[]>("/inventory/suppliers")).data,
  });
  const parts = useQuery({
    queryKey: ["inventory", "all"],
    queryFn: async () => {
      const r = await api.get<{ content: InventoryPartDto[] }>("/inventory?page=0&size=200");
      return r.data.content;
    },
  });

  const [showForm, setShowForm] = useState<{ mode: "create" | "edit"; row?: PurchaseOrderDto } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<PurchaseOrderDto | null>(null);
  const [detail, setDetail] = useState<PurchaseOrderDto | null>(null);

  const delMut = useApiMutation<unknown, string>(
    async (id) => (await api.delete(`/inventory/purchase-orders/${id}`)).data,
    { successTitle: "PO deleted", errorTitle: "Could not delete PO", invalidate: [["po"], ["inventory", "purchase-orders"]] },
  );

  const transitionMut = useApiMutation<PurchaseOrderDto, { id: string; status: PurchaseOrderStatus }>(
    async ({ id, status }) => (await api.post<PurchaseOrderDto>(`/inventory/purchase-orders/${id}/transition`, { status })).data,
    { successTitle: "Status updated", errorTitle: "Could not transition", invalidate: [["po"], ["inventory", "purchase-orders"]] },
  );

  const receiveMut = useApiMutation<PurchaseOrderDto, string>(
    async (id) => (await api.post<PurchaseOrderDto>(`/inventory/purchase-orders/${id}/receive`)).data,
    {
      successTitle: "PO received — stock updated",
      errorTitle: "Could not receive PO",
      invalidate: [["po"], ["inventory", "purchase-orders"], ["inventory"], ["inventory", "stats"]],
    },
  );

  const columns: ColumnDef<PurchaseOrderDto>[] = [
    { key: "poNumber", header: "PO #", sortable: true, render: (r) => <span className="font-label-md">{r.poNumber}</span> },
    { key: "supplierName", header: "Supplier", sortable: true, render: (r) => r.supplierName || "—" },
    { key: "status", header: "Status", render: (r) => (
      <StatusChip tone={STATUS_TONE[r.status]}>{r.status}</StatusChip>
    )},
    { key: "orderDate", header: "Order date", sortable: true, render: (r) => formatDate(r.orderDate) },
    { key: "expectedDate", header: "Expected", render: (r) => r.expectedDate ? formatDate(r.expectedDate) : "—", className: "text-text-secondary" },
    { key: "totalCost", header: "Total", className: "text-right", render: (r) => `$${r.totalCost.toFixed(2)}` },
    { key: "actions", header: "", render: (r) => (
      <div className="flex items-center gap-1">
        <button onClick={() => setDetail(r)} className="p-1 rounded hover:bg-surface-container-low border border-border-subtle" aria-label="View" title="View details">
          <span className="material-symbols-outlined text-[16px]">visibility</span>
        </button>
        {(r.status === "DRAFT" || r.status === "CANCELLED") && (
          <button onClick={() => setConfirmDelete(r)} className="p-1 rounded hover:bg-error/10 border border-border-subtle text-error" aria-label="Delete" title="Delete (only DRAFT/CANCELLED)">
            <span className="material-symbols-outlined text-[16px]">delete</span>
          </button>
        )}
      </div>
    )},
  ];

  const initialForm = useMemo<Form>(() => {
    if (!showForm || showForm.mode === "create") {
      return {
        poNumber: `PO-${Date.now().toString().slice(-6)}`,
        supplierId: "", orderDate: new Date().toISOString().slice(0, 10),
        expectedDate: "", notes: "",
        lines: [{ partId: "", quantity: 1, unitCost: 0 }],
      };
    }
    const r = showForm.row!;
    return {
      poNumber: r.poNumber,
      supplierId: r.supplierId,
      orderDate: r.orderDate,
      expectedDate: r.expectedDate ?? "",
      notes: r.notes ?? "",
      lines: r.lines.map((l) => ({ partId: l.partId, quantity: l.quantity, unitCost: l.unitCost })),
    };
  }, [showForm]);

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary">Purchase Orders</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">Restock workflow — Warehouse Staff create POs and receive parts to update stock.</p>
        </div>
        <button onClick={() => setShowForm({ mode: "create" })} className="bg-primary-container text-on-primary font-button text-button py-2 px-4 rounded flex items-center gap-2 hover:bg-primary-hover shadow-sm">
          <span className="material-symbols-outlined text-[18px]">add</span> New PO
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-stack-md mb-stack-lg">
        <KpiCard label="Open POs" value={summary.data?.openCount ?? 0} icon="pending" tone="warning" />
        <KpiCard label="Committed cost" value={`$${(summary.data?.committedCost ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`} icon="payments" tone="primary" />
        <KpiCard label="Recent" value={summary.data?.recent?.length ?? 0} icon="receipt_long" tone="info" />
      </div>

      <DataTable
        rows={t.rows} total={t.total} page={t.page} size={t.size}
        onPageChange={t.setPage} sort={t.sort} onSortChange={t.setSort}
        isLoading={t.isLoading && t.rows.length === 0}
        error={t.error as Error | null}
        columns={columns} rowKey={(r) => r.id ?? r.poNumber}
        emptyTitle="No purchase orders yet"
        toolbar={
          <FilterBar
            q={t.q} onQChange={t.setQ}
            fields={[
              { key: "status", type: "select", label: "All statuses", options: STATUS_OPTS.map((s) => ({ value: s.value, label: s.label })) },
              { key: "supplierId", type: "select", label: "All suppliers",
                options: (suppliers.data ?? []).map((s) => ({ value: s.id, label: s.name })) },
            ]}
            values={{ status: filters.status, supplierId: filters.supplierId }}
            onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
            onClear={() => { t.setQ(""); setFilters({ status: "", supplierId: "" }); }}
          />
        }
      />

      {showForm && (
        <FormModal<Form, PurchaseOrderDto>
          open={showForm !== null}
          onClose={() => setShowForm(null)}
          mode={showForm.mode}
          title={showForm.mode === "edit" ? `Edit ${showForm.row?.poNumber}` : "New Purchase Order"}
          schema={schema}
          defaultValues={initialForm}
          submit={async (v) => {
            const body: PurchaseOrderDto = {
              poNumber: v.poNumber,
              supplierId: v.supplierId,
              status: "DRAFT",
              orderDate: v.orderDate,
              expectedDate: v.expectedDate || undefined,
              totalCost: 0,
              notes: v.notes,
              lines: v.lines.map((l) => ({
                partId: l.partId, quantity: l.quantity, unitCost: l.unitCost,
                lineTotal: l.quantity * l.unitCost, receivedQty: 0,
              })),
            };
            if (showForm.mode === "edit" && showForm.row) {
              return (await api.put<PurchaseOrderDto>(`/inventory/purchase-orders/${showForm.row.id}`, body)).data;
            }
            return (await api.post<PurchaseOrderDto>("/inventory/purchase-orders", body)).data;
          }}
          invalidate={[["po"], ["inventory", "purchase-orders"]]}
          size="lg"
        >
          {(form) => {
            const supplierId = form.watch("supplierId");
            const supplierParts = (parts.data ?? []);
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Field form={form} name="poNumber" label="PO Number" required>
                    <input {...form.register("poNumber")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
                  </Field>
                  <Field form={form} name="supplierId" label="Supplier" required>
                    <select {...form.register("supplierId")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                      <option value="">— select —</option>
                      {(suppliers.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
                    </select>
                  </Field>
                  <Field form={form} name="orderDate" label="Order date" required>
                    <input type="date" {...form.register("orderDate")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
                  </Field>
                  <Field form={form} name="expectedDate" label="Expected date">
                    <input type="date" {...form.register("expectedDate")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
                  </Field>
                  <div className="col-span-2">
                    <Field form={form} name="notes" label="Notes">
                      <textarea {...form.register("notes")} rows={2} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
                    </Field>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-label-lg text-label-lg">Line items</h4>
                    <button type="button" onClick={() => form.setValue("lines", [...form.getValues("lines"), { partId: "", quantity: 1, unitCost: 0 }])}
                      className="font-caption text-caption text-primary hover:underline">
                      + Add line
                    </button>
                  </div>
                  <table className="w-full text-body-sm">
                    <thead className="bg-surface-container-low">
                      <tr className="text-left font-label-md text-text-secondary">
                        <th className="p-2">Part</th>
                        <th className="p-2 w-24">Qty</th>
                        <th className="p-2 w-32">Unit cost</th>
                        <th className="p-2 w-32 text-right">Total</th>
                        <th className="p-2 w-8"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {form.watch("lines").map((_, idx) => (
                        <tr key={idx}>
                          <td className="p-2">
                            <select {...form.register(`lines.${idx}.partId`)} className="w-full px-2 py-1 border border-border-subtle rounded">
                              <option value="">— part —</option>
                              {supplierParts.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
                            </select>
                          </td>
                          <td className="p-2"><input type="number" min={1} {...form.register(`lines.${idx}.quantity`, { valueAsNumber: true })} className="w-full px-2 py-1 border border-border-subtle rounded" /></td>
                          <td className="p-2"><input type="number" min={0} step="0.01" {...form.register(`lines.${idx}.unitCost`, { valueAsNumber: true })} className="w-full px-2 py-1 border border-border-subtle rounded" /></td>
                          <td className="p-2 text-right font-label-md">
                            ${(((form.watch(`lines.${idx}.quantity`) as number) || 0) * ((form.watch(`lines.${idx}.unitCost`) as number) || 0)).toFixed(2)}
                          </td>
                          <td className="p-2 text-center">
                            <button type="button" onClick={() => {
                              const lines = form.getValues("lines");
                              if (lines.length > 1) form.setValue("lines", lines.filter((_, i) => i !== idx));
                            }} className="text-error hover:bg-error/10 rounded p-1">
                              <span className="material-symbols-outlined text-[16px]">delete</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-surface-container-low font-label-md">
                        <td colSpan={3} className="p-2 text-right">Grand total</td>
                        <td className="p-2 text-right">
                          ${form.watch("lines").reduce((s, l) => s + ((l.quantity || 0) * (l.unitCost || 0)), 0).toFixed(2)}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            );
          }}
        </FormModal>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete PO?"
        description={confirmDelete ? `${confirmDelete.poNumber} — ${confirmDelete.supplierName}` : undefined}
        confirmLabel="Delete" destructive
        isLoading={delMut.isPending}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete?.id) return;
          delMut.mutate(confirmDelete.id, { onSuccess: () => setConfirmDelete(null) });
        }}
      />

      {detail && (
        <PurchaseOrderDetailModal
          po={detail}
          onClose={() => setDetail(null)}
          onTransition={(s) => transitionMut.mutate({ id: detail.id!, status: s })}
          onReceive={() => receiveMut.mutate(detail.id!)}
        />
      )}
    </div>
  );
}

function PurchaseOrderDetailModal({
  po, onClose, onTransition, onReceive,
}: {
  po: PurchaseOrderDto;
  onClose: () => void;
  onTransition: (s: PurchaseOrderStatus) => void;
  onReceive: () => void;
}) {
  const next = STATUS_TRANSITIONS[po.status];
  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-[0px_20px_50px_rgba(0,0,0,0.15)] w-full max-w-3xl max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-4 border-b border-border-subtle flex justify-between items-center sticky top-0 bg-white">
          <div>
            <h3 className="font-headline-sm text-headline-sm">{po.poNumber}</h3>
            <p className="text-text-secondary font-body-sm">{po.supplierName}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusChip tone={STATUS_TONE[po.status]}>{po.status}</StatusChip>
            <button onClick={onClose} className="text-text-secondary hover:text-text-primary">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-3 gap-4 text-body-md">
            <div><span className="text-text-secondary">Order date:</span> {formatDate(po.orderDate)}</div>
            <div><span className="text-text-secondary">Expected:</span> {po.expectedDate ? formatDate(po.expectedDate) : "—"}</div>
            <div><span className="text-text-secondary">Received:</span> {po.receivedDate ? formatDate(po.receivedDate) : "—"}</div>
            <div className="col-span-3"><span className="text-text-secondary">Notes:</span> {po.notes || "—"}</div>
            <div><span className="text-text-secondary">Created by:</span> {po.createdByName || "—"}</div>
            <div><span className="text-text-secondary">Approved by:</span> {po.approvedByName || "—"}</div>
          </div>

          <table className="w-full text-body-md">
            <thead className="bg-surface-container-low">
              <tr className="text-left font-label-md text-text-secondary">
                <th className="p-3">SKU</th>
                <th className="p-3">Part</th>
                <th className="p-3 w-20 text-right">Qty</th>
                <th className="p-3 w-28 text-right">Unit cost</th>
                <th className="p-3 w-28 text-right">Total</th>
                <th className="p-3 w-20 text-right">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {po.lines.map((l) => (
                <tr key={l.id ?? l.partId}>
                  <td className="p-3 font-label-md">{l.partSku}</td>
                  <td className="p-3">{l.partName}</td>
                  <td className="p-3 text-right">{l.quantity}</td>
                  <td className="p-3 text-right">${l.unitCost.toFixed(2)}</td>
                  <td className="p-3 text-right font-label-md">${l.lineTotal.toFixed(2)}</td>
                  <td className="p-3 text-right">{l.receivedQty ?? 0}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-surface-container-low font-label-md">
                <td colSpan={4} className="p-3 text-right">Total</td>
                <td className="p-3 text-right">${po.totalCost.toFixed(2)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>

          {next.length > 0 && (
            <div className="border-t border-border-subtle pt-3 flex flex-wrap gap-2">
              <span className="font-label-md text-text-secondary mr-2 self-center">Move to:</span>
              {next.map((s) => (
                <button key={s} onClick={() => onTransition(s)}
                  className="px-3 py-1.5 rounded bg-primary-container text-on-primary font-caption hover:bg-primary-hover text-caption">
                  {s}
                </button>
              ))}
              {po.status === "ORDERED" && (
                <button onClick={onReceive}
                  className="px-3 py-1.5 rounded bg-success text-on-success font-caption text-caption ml-auto">
                  Receive all (update stock)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}