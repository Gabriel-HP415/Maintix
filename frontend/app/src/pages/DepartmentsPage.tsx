import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@/lib/api";
import type { DepartmentDto, DepartmentTreeNode, UserDto } from "@/types";
import { FormModal, Field, ConfirmDialog } from "@/components";
import { useApiMutation } from "@/hooks/useApiMutation";

const deptSchema = z.object({
  name: z.string().min(1, "Name is required").max(150),
  description: z.string().max(500).optional().or(z.literal("")),
  location: z.string().max(100).optional().or(z.literal("")),
  parentId: z.string().optional(),
  icon: z.string().max(30).optional().or(z.literal("")),
  managerId: z.string().optional(),
});
type DeptForm = z.infer<typeof deptSchema>;

export default function DepartmentsPage() {
  const list = useQuery({ queryKey: ["departments", "all"], queryFn: async () => (await api.get<DepartmentDto[]>("/departments")).data });
  const tree = useQuery({ queryKey: ["departments", "tree"], queryFn: async () => (await api.get<DepartmentTreeNode[]>("/departments/tree")).data });
  const users = useQuery({ queryKey: ["users", "all"], queryFn: async () => (await api.get<{ content: UserDto[] }>("/users?size=100&page=0")).data });

  const [showForm, setShowForm] = useState<{ mode: "create" | "edit"; row?: DepartmentDto; parentId?: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DepartmentDto | null>(null);
  const [selected, setSelected] = useState<DepartmentDto | null>(null);

  const delMut = useApiMutation<unknown, string>(async (id) => (await api.delete(`/departments/${id}`)).data, {
    invalidate: [["departments"]], successTitle: "Department removed",
  });

  const initial = useMemo<DeptForm>(() => {
    if (!showForm || showForm.mode === "create") {
      return { name: "", description: "", location: "", parentId: showForm?.parentId ?? "", icon: "", managerId: "" };
    }
    const r = showForm.row!;
    return { name: r.name, description: r.description ?? "", location: r.location ?? "", parentId: r.parentId ?? "", icon: r.icon ?? "", managerId: r.managerId ?? "" };
  }, [showForm]);

  const memberCount = (id: string) => (users.data?.content ?? []).filter((u) => u.departmentId === id).length;

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary">Departments</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">Organisational structure with rollup counts of members and equipment.</p>
        </div>
        <button onClick={() => setShowForm({ mode: "create" })} className="bg-primary-container text-on-primary font-button text-button py-2 px-4 rounded flex items-center gap-2 hover:bg-primary-hover shadow-sm">
          <span className="material-symbols-outlined text-[18px]">add</span> New Department
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-md">
        <div className="lg:col-span-2 bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] p-4">
          <h3 className="font-headline-sm text-headline-sm mb-3">Tree</h3>
          {(tree.data ?? []).length === 0 && <p className="text-text-secondary text-center py-6">No departments yet.</p>}
          <ul className="space-y-1">
            {(tree.data ?? []).map((n) => (
              <TreeNode key={n.node.id} node={n} memberCount={memberCount(n.node.id)} onSelect={setSelected} onEdit={(d) => setShowForm({ mode: "edit", row: d })} onAdd={(d) => setShowForm({ mode: "create", parentId: d.id })} onDelete={(d) => setConfirmDelete(d)} />
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] p-4 h-fit">
          <h3 className="font-headline-sm text-headline-sm mb-3">Detail</h3>
          {!selected && <p className="text-text-secondary">Select a department to view its members.</p>}
          {selected && (
            <div>
              <h4 className="font-label-lg text-label-lg">{selected.name}</h4>
              <p className="text-caption text-text-secondary mt-1">{selected.description ?? "No description"}</p>
              <div className="mt-3 text-caption text-text-secondary">{selected.location ?? "No location"}</div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="p-3 bg-surface-container-low rounded-lg text-center">
                  <div className="font-headline-sm text-headline-sm">{selected.employeeCount ?? 0}</div>
                  <div className="text-caption text-text-secondary">Employees</div>
                </div>
                <div className="p-3 bg-surface-container-low rounded-lg text-center">
                  <div className="font-headline-sm text-headline-sm">{selected.equipmentCount ?? 0}</div>
                  <div className="text-caption text-text-secondary">Equipment</div>
                </div>
              </div>
              <h5 className="font-label-md text-label-md mt-4 mb-2">Members</h5>
              <ul className="space-y-1 max-h-60 overflow-y-auto">
                {(users.data?.content ?? []).filter((u) => u.departmentId === selected.id).map((u) => (
                  <li key={u.id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-surface-container-low">
                    <div className="w-7 h-7 rounded-full bg-primary-container text-white flex items-center justify-center text-caption">
                      {u.fullName[0]}
                    </div>
                    <div>
                      <div className="font-label-md text-label-md">{u.fullName}</div>
                      <div className="text-caption text-text-secondary">{u.jobTitle ?? u.role}</div>
                    </div>
                  </li>
                ))}
                {(users.data?.content ?? []).filter((u) => u.departmentId === selected.id).length === 0 && (
                  <li className="text-caption text-text-secondary">No members assigned.</li>
                )}
              </ul>
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <FormModal<DeptForm, DepartmentDto>
          open
          onClose={() => setShowForm(null)}
          mode={showForm.mode}
          title={showForm.mode === "edit" ? `Edit ${showForm.row?.name}` : (showForm.parentId ? "Add Sub-Department" : "New Department")}
          schema={deptSchema}
          defaultValues={initial}
          submit={async (v) => showForm.mode === "edit" && showForm.row
            ? (await api.put<DepartmentDto>(`/departments/${showForm.row.id}`, v)).data
            : (await api.post<DepartmentDto>("/departments", v)).data}
          invalidate={[["departments"]]}
          size="md"
        >
          {(form) => (
            <div className="grid grid-cols-2 gap-4">
              <Field form={form} name="name" label="Name" required className="col-span-2">
                <input {...form.register("name")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="description" label="Description" className="col-span-2">
                <textarea rows={3} {...form.register("description")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="location" label="Location">
                <input {...form.register("location")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="icon" label="Icon (Material symbol)">
                <input {...form.register("icon")} placeholder="apartment, factory, engineering…" className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="parentId" label="Parent department">
                <select {...form.register("parentId")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  <option value="">— None (root) —</option>
                  {(list.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </Field>
              <Field form={form} name="managerId" label="Manager (user id)">
                <select {...form.register("managerId")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  <option value="">— None —</option>
                  {(users.data?.content ?? []).map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
                </select>
              </Field>
            </div>
          )}
        </FormModal>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete department?"
        description={confirmDelete ? `${confirmDelete.name} will be permanently removed. Departments with members or children cannot be deleted.` : undefined}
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

function TreeNode({ node, memberCount, onSelect, onEdit, onAdd, onDelete }: {
  node: DepartmentTreeNode;
  memberCount: number;
  onSelect: (d: DepartmentDto) => void;
  onEdit: (d: DepartmentDto) => void;
  onAdd: (d: DepartmentDto) => void;
  onDelete: (d: DepartmentDto) => void;
}) {
  const [open, setOpen] = useState(true);
  return (
    <li>
      <div className="flex items-center gap-2 px-2 py-1 hover:bg-surface-container-low rounded">
        <button onClick={() => setOpen(!open)} className="text-text-secondary" aria-label={open ? "Collapse" : "Expand"}>
          <span className="material-symbols-outlined text-[18px]">{open ? "expand_more" : "chevron_right"}</span>
        </button>
        <span className="material-symbols-outlined text-[18px] text-text-secondary">{node.node.icon || "apartment"}</span>
        <button onClick={() => onSelect(node.node)} className="font-label-md text-label-md hover:text-primary">{node.node.name}</button>
        <span className="text-caption text-text-secondary">· {memberCount} members</span>
        <span className="text-caption text-text-secondary">· {node.node.equipmentCount ?? 0} equipment</span>
        <div className="ml-auto flex items-center gap-1">
          <button onClick={() => onAdd(node.node)} className="p-1 rounded hover:bg-surface-container-high" title="Add sub-department">
            <span className="material-symbols-outlined text-[16px]">add</span>
          </button>
          <button onClick={() => onEdit(node.node)} className="p-1 rounded hover:bg-surface-container-high" title="Edit">
            <span className="material-symbols-outlined text-[16px]">edit</span>
          </button>
          <button onClick={() => onDelete(node.node)} className="p-1 rounded hover:bg-error/10 text-error" title="Delete">
            <span className="material-symbols-outlined text-[16px]">delete</span>
          </button>
        </div>
      </div>
      {open && node.children?.length > 0 && (
        <ul className="ml-6 border-l border-border-subtle pl-3 space-y-1">
          {node.children.map((c) => (
            <TreeNode key={c.node.id} node={c} memberCount={0} onSelect={onSelect} onEdit={onEdit} onAdd={onAdd} onDelete={onDelete} />
          ))}
        </ul>
      )}
    </li>
  );
}
