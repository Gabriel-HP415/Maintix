import { useMemo, useState } from "react";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import type { SupplierDto } from "@/types";
import { ColumnDef, DataTable, FilterBar, FormModal, Field, ConfirmDialog, KpiCard } from "@/components";
import { useApiMutation } from "@/hooks/useApiMutation";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";

const schema = z.object({
  code: z.string().min(1, "Code is required").max(30),
  name: z.string().min(1, "Name is required").max(200),
  contactName: z.string().max(150).optional().or(z.literal("")),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().max(30).optional().or(z.literal("")),
  address: z.string().max(300).optional().or(z.literal("")),
  taxId: z.string().max(50).optional().or(z.literal("")),
  notes: z.string().max(500).optional().or(z.literal("")),
  active: z.boolean(),
});
type Form = z.infer<typeof schema>;

const defaults: Form = {
  code: "", name: "", contactName: "", email: "", phone: "",
  address: "", taxId: "", notes: "", active: true,
};

export default function SuppliersPage() {
  const t = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => (await api.get<SupplierDto[]>("/inventory/suppliers")).data,
  });
  const summary = useQuery({
    queryKey: ["suppliers", "summary"],
    queryFn: async () => (await api.get<{ total: number; active: number }>("/inventory/suppliers/summary")).data,
  });
  const [showForm, setShowForm] = useState<{ mode: "create" | "edit"; row?: SupplierDto } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SupplierDto | null>(null);

  const delMut = useApiMutation<unknown, string>(async (id) => (await api.delete(`/inventory/suppliers/${id}`)).data, {
    successTitle: "Supplier deleted", errorTitle: "Could not delete supplier", invalidate: [["suppliers"]],
  });

  const columns: ColumnDef<SupplierDto>[] = [
    { key: "code", header: "Code", sortable: true, render: (r) => <span className="font-label-md">{r.code}</span> },
    { key: "name", header: "Name", sortable: true, render: (r) => r.name },
    { key: "contactName", header: "Contact", render: (r) => r.contactName || "—", className: "text-text-secondary" },
    { key: "email", header: "Email", render: (r) => r.email || "—", className: "text-text-secondary" },
    { key: "phone", header: "Phone", render: (r) => r.phone || "—", className: "text-text-secondary" },
    { key: "active", header: "Status", render: (r) => (
      <span className={`font-label-md ${r.active ? "text-success" : "text-text-secondary"}`}>
        {r.active ? "Active" : "Inactive"}
      </span>
    )},
    { key: "createdAt", header: "Created", render: (r) => <span className="text-text-secondary">{formatDate(r.createdAt)}</span> },
    { key: "actions", header: "", render: (r) => (
      <div className="flex items-center gap-1">
        <button onClick={() => setShowForm({ mode: "edit", row: r })} className="p-1 rounded hover:bg-surface-container-low border border-border-subtle" aria-label="Edit">
          <span className="material-symbols-outlined text-[16px]">edit</span>
        </button>
        <button onClick={() => setConfirmDelete(r)} className="p-1 rounded hover:bg-error/10 border border-border-subtle text-error" aria-label="Delete">
          <span className="material-symbols-outlined text-[16px]">delete</span>
        </button>
      </div>
    )},
  ];

  const initialForm = useMemo<Form>(() => {
    if (!showForm || showForm.mode === "create") return defaults;
    const r = showForm.row!;
    return {
      code: r.code, name: r.name,
      contactName: r.contactName ?? "", email: r.email ?? "",
      phone: r.phone ?? "", address: r.address ?? "",
      taxId: r.taxId ?? "", notes: r.notes ?? "",
      active: r.active,
    };
  }, [showForm]);

  const rows = t.data ?? [];

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary">Suppliers</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">Vendors that supply spare parts — managed by Warehouse Staff.</p>
        </div>
        <button onClick={() => setShowForm({ mode: "create" })} className="bg-primary-container text-on-primary font-button text-button py-2 px-4 rounded flex items-center gap-2 hover:bg-primary-hover shadow-sm">
          <span className="material-symbols-outlined text-[18px]">add</span> Add Supplier
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-stack-md mb-stack-lg">
        <KpiCard label="Total suppliers" value={summary.data?.total ?? 0} icon="store" tone="primary" />
        <KpiCard label="Active" value={summary.data?.active ?? 0} icon="verified" tone="success" />
        <KpiCard label="Inactive" value={(summary.data?.total ?? 0) - (summary.data?.active ?? 0)} icon="pause_circle" tone="neutral" />
      </div>

      <DataTable
        rows={rows}
        total={rows.length}
        page={0} size={rows.length || 1}
        onPageChange={() => {}}
        sort="" onSortChange={() => {}}
        isLoading={t.isLoading && rows.length === 0}
        error={t.error as Error | null}
        columns={columns} rowKey={(r) => r.id}
        emptyTitle="No suppliers yet"
        toolbar={
          <FilterBar
            q="" onQChange={() => {}}
            fields={[]}
            values={{}}
            onChange={() => {}}
            onClear={() => {}}
          />
        }
      />

      {showForm && (
        <FormModal<Form, SupplierDto>
          open={showForm !== null}
          onClose={() => setShowForm(null)}
          mode={showForm.mode}
          title={showForm.mode === "edit" ? `Edit ${showForm.row?.name}` : "Add Supplier"}
          schema={schema}
          defaultValues={initialForm}
          submit={async (v) => {
            if (showForm.mode === "edit" && showForm.row) {
              return (await api.put<SupplierDto>(`/inventory/suppliers/${showForm.row.id}`, v)).data;
            }
            return (await api.post<SupplierDto>("/inventory/suppliers", v)).data;
          }}
          invalidate={[["suppliers"]]}
          size="md"
        >
          {(form) => (
            <div className="grid grid-cols-2 gap-4">
              <Field form={form} name="code" label="Code" required>
                <input {...form.register("code")} placeholder="SUP-001" className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="name" label="Name" required>
                <input {...form.register("name")} placeholder="Acme Bearings Co." className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="contactName" label="Contact person">
                <input {...form.register("contactName")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="phone" label="Phone">
                <input {...form.register("phone")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="email" label="Email">
                <input type="email" {...form.register("email")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="taxId" label="Tax ID">
                <input {...form.register("taxId")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <div className="col-span-2">
                <Field form={form} name="address" label="Address">
                  <input {...form.register("address")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
                </Field>
              </div>
              <div className="col-span-2">
                <Field form={form} name="notes" label="Notes">
                  <textarea {...form.register("notes")} rows={2} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
                </Field>
              </div>
              <label className="col-span-2 flex items-center gap-2 font-caption text-caption text-text-secondary">
                <input type="checkbox" {...form.register("active")} className="rounded border-border-subtle" />
                Active
              </label>
            </div>
          )}
        </FormModal>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete supplier?"
        description={confirmDelete ? `${confirmDelete.code} — ${confirmDelete.name}` : undefined}
        confirmLabel="Delete" destructive
        isLoading={delMut.isPending}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          delMut.mutate(confirmDelete.id, { onSuccess: () => setConfirmDelete(null) });
        }}
      />
    </div>
  );
}