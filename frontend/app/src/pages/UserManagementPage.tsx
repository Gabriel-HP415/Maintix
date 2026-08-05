import { useMemo, useState } from "react";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import type { UserDto, Role, DepartmentDto, UserSummary } from "@/types";
import {
  ColumnDef, DataTable, FilterBar, FormModal, Field, ConfirmDialog, KpiCard, StatusChip,
} from "@/components";
import { useApiMutation } from "@/hooks/useApiMutation";
import { useApiTable } from "@/hooks/useApiTable";
import { api } from "@/lib/api";

const ROLE_OPTS = [
  { value: "ADMIN", label: "Admin" },
  { value: "MANAGER", label: "Manager" },
  { value: "TECHNICIAN", label: "Technician" },
  { value: "WAREHOUSE_STAFF", label: "Warehouse Staff" },
  { value: "EMPLOYEE", label: "Employee" },
];

const createSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Min 6 characters"),
  fullName: z.string().min(1, "Full name is required"),
  phone: z.string().max(30).optional().or(z.literal("")),
  role: z.string(),
  departmentId: z.string().optional(),
  jobTitle: z.string().max(80).optional().or(z.literal("")),
});
const editSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  phone: z.string().max(30).optional().or(z.literal("")),
  role: z.string(),
  departmentId: z.string().optional(),
  jobTitle: z.string().max(80).optional().or(z.literal("")),
  active: z.boolean(),
});

type CreateForm = z.infer<typeof createSchema>;
type EditForm = z.infer<typeof editSchema>;

const ROLE_TONE: Record<Role, "error" | "warning" | "info" | "neutral"> = {
  ADMIN: "error",
  MANAGER: "warning",
  TECHNICIAN: "info",
  WAREHOUSE_STAFF: "neutral",
  EMPLOYEE: "neutral",
};

export default function UserManagementPage() {
  const [filters, setFilters] = useState({ role: "", departmentId: "", active: "" });
  const t = useApiTable<UserDto>({
    endpoint: "/users",
    filters: {
      role: filters.role || undefined,
      departmentId: filters.departmentId || undefined,
      active: filters.active === "" ? undefined : filters.active === "true",
    },
  });

  const summary = (t.data?.summary ?? {}) as unknown as UserSummary;
  const departments = useQuery({
    queryKey: ["departments", "all"],
    queryFn: async () => (await api.get<DepartmentDto[]>("/departments")).data
  });

  const [showForm, setShowForm] = useState<{ mode: "create" | "edit"; row?: UserDto } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<UserDto | null>(null);

  const delMut = useApiMutation<unknown, string>(async (id) => (await api.delete(`/users/${id}`)).data, {
    successTitle: "User deleted", errorTitle: "Could not delete user",
    invalidate: [["users"]],
  });

  const columns: ColumnDef<UserDto>[] = [
    {
      key: "fullName", header: "User", sortable: true, sortField: "fullName",
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.avatarUrl ? (
            <img src={r.avatarUrl} alt="" className="w-9 h-9 rounded-full object-cover" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-primary-container text-white flex items-center justify-center font-label-md text-label-md">
              {r.fullName?.[0]}
            </div>
          )}
          <div>
            <p className="font-label-md text-label-md text-text-primary">{r.fullName}</p>
            <p className="font-caption text-caption text-text-secondary">{r.email}</p>
          </div>
        </div>
      ),
    },
    { key: "role", header: "Role", sortable: true,
      render: (r) => <StatusChip tone={ROLE_TONE[r.role]}>{r.role}</StatusChip> },
    { key: "departmentId", header: "Department", sortable: true, sortField: "department.name",
      render: (r) => r.departmentName || "—", className: "text-text-secondary" },
    { key: "active", header: "Status", sortable: true,
      render: (r) => r.active ? <StatusChip tone="success">Active</StatusChip> : <StatusChip tone="neutral">Inactive</StatusChip> },
    {
      key: "actions", header: "", className: "w-32 text-right",
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => setShowForm({ mode: "edit", row: r })} className="text-text-secondary hover:text-primary p-1 rounded hover:bg-surface-container-low" aria-label="Edit">
            <span className="material-symbols-outlined text-[18px]">edit</span>
          </button>
          <button onClick={() => setConfirmDelete(r)} className="text-error hover:bg-error/10 p-1 rounded" aria-label="Delete">
            <span className="material-symbols-outlined text-[18px]">delete</span>
          </button>
        </div>
      ),
    },
  ];

  const createInit: CreateForm = useMemo(() => ({
    email: "", password: "", fullName: "", phone: "",
    role: "TECHNICIAN", departmentId: "", jobTitle: "",
  }), []);
  const editInit: EditForm = useMemo(() => {
    if (!showForm || showForm.mode === "create") return { fullName: "", phone: "", role: "TECHNICIAN", departmentId: "", jobTitle: "", active: true };
    const r = showForm.row!;
    return { fullName: r.fullName, phone: r.phone ?? "", role: r.role, departmentId: r.departmentId ?? "", jobTitle: r.jobTitle ?? "", active: r.active };
  }, [showForm]);

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary">User Management</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">Manage employees, roles, and department assignments.</p>
        </div>
        <button onClick={() => setShowForm({ mode: "create" })} className="bg-primary-container text-on-primary font-button text-button py-2 px-4 rounded flex items-center gap-2 hover:bg-primary-hover shadow-sm">
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          Invite User
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-stack-md mb-stack-lg">
        <KpiCard label="Total" value={summary.total ?? 0} icon="groups" tone="primary" />
        <KpiCard label="Active" value={summary.active ?? 0} icon="check_circle" tone="success" />
        <KpiCard label="Managers" value={summary.byRole?.MANAGER ?? 0} icon="supervisor_account" tone="warning" />
        <KpiCard label="Technicians" value={summary.byRole?.TECHNICIAN ?? 0} icon="engineering" tone="info" />
      </div>

      <DataTable
        rows={t.rows} total={t.total} page={t.page} size={t.size}
        onPageChange={t.setPage} sort={t.sort} onSortChange={t.setSort}
        isLoading={t.isLoading && t.rows.length === 0} error={t.error}
        columns={columns} rowKey={(r) => r.id}
        emptyTitle="No users match the filters"
        toolbar={
          <FilterBar
            q={t.q} onQChange={t.setQ}
            fields={[
              { key: "role", type: "select", label: "All roles", options: ROLE_OPTS },
              { key: "departmentId", type: "select", label: "All departments", options: (departments.data ?? []).map((d) => ({ value: d.id, label: d.name })) },
              { key: "active", type: "select", label: "Any status", options: [{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }] },
            ]}
            values={filters}
            onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
            onClear={() => { t.setQ(""); setFilters({ role: "", departmentId: "", active: "" }); }}
          />
        }
      />

      {showForm?.mode === "create" && (
        <FormModal<CreateForm, UserDto>
          open
          onClose={() => setShowForm(null)}
          mode="create"
          title="Invite user"
          schema={createSchema}
          defaultValues={createInit}
          submit={async (v) => (await api.post<UserDto>("/users", v)).data}
          invalidate={[["users"]]}
          size="md"
        >
          {(form) => (
            <div className="grid grid-cols-2 gap-4">
              <Field form={form} name="fullName" label="Full name" required>
                <input {...form.register("fullName")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="email" label="Email" required>
                <input type="email" {...form.register("email")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="password" label="Initial password" required hint="At least 6 characters">
                <input type="text" {...form.register("password")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="phone" label="Phone">
                <input {...form.register("phone")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="role" label="Role" required>
                <select {...form.register("role")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  {ROLE_OPTS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </Field>
              <Field form={form} name="departmentId" label="Department">
                <select {...form.register("departmentId")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  <option value="">— None —</option>
                  {(departments.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </Field>
              <Field form={form} name="jobTitle" label="Job title" className="col-span-2">
                <input {...form.register("jobTitle")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
            </div>
          )}
        </FormModal>
      )}

      {showForm?.mode === "edit" && showForm.row && (
        <FormModal<EditForm, UserDto>
          open
          onClose={() => setShowForm(null)}
          mode="edit"
          title={`Edit ${showForm.row.fullName}`}
          schema={editSchema}
          defaultValues={editInit}
          submit={async (v) => (await api.put<UserDto>(`/users/${showForm.row!.id}`, v)).data}
          invalidate={[["users"]]}
          size="md"
        >
          {(form) => (
            <div className="grid grid-cols-2 gap-4">
              <Field form={form} name="fullName" label="Full name" required>
                <input {...form.register("fullName")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="phone" label="Phone">
                <input {...form.register("phone")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="role" label="Role">
                <select {...form.register("role")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  {ROLE_OPTS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </Field>
              <Field form={form} name="departmentId" label="Department">
                <select {...form.register("departmentId")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  <option value="">— None —</option>
                  {(departments.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </Field>
              <Field form={form} name="jobTitle" label="Job title" className="col-span-2">
                <input {...form.register("jobTitle")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="active" label="Status" className="col-span-2">
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" {...form.register("active")} className="rounded border-border-subtle" />
                  Account is active
                </label>
              </Field>
            </div>
          )}
        </FormModal>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete user?"
        description={confirmDelete ? `${confirmDelete.fullName} (${confirmDelete.email}) will be permanently removed.` : undefined}
        confirmLabel="Delete"
        destructive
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
