import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import type { WorkOrderDto, WorkOrderStatus, EquipmentDto, UserDto, Role } from "@/types";
import {
  FormModal, Field, KpiCard, StatusChip, PriorityChip, EmptyState,
} from "@/components";
import { useApiMutation } from "@/hooks/useApiMutation";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";

const STATUS_ORDER: WorkOrderStatus[] = ["BACKLOG", "SCHEDULED", "IN_PROGRESS", "REVIEW", "DONE"];
const TONE: Record<WorkOrderStatus, string> = {
  BACKLOG: "bg-surface-container text-secondary",
  SCHEDULED: "bg-info/10 text-info",
  IN_PROGRESS: "bg-warning/10 text-warning",
  REVIEW: "bg-primary-fixed/30 text-primary",
  DONE: "bg-success/10 text-success",
  CANCELLED: "bg-surface-container text-secondary",
};
const TONE_P: Record<WorkOrderStatus, React.CSSProperties> = {
  BACKLOG: {}, SCHEDULED: {}, IN_PROGRESS: {}, REVIEW: {}, DONE: {}, CANCELLED: {},
};

export default function WorkOrdersKanbanPage() {
  const board = useQuery({
    queryKey: ["work-orders", "board"],
    queryFn: async () => (await api.get<Record<WorkOrderStatus, WorkOrderDto[]>>("/work-orders/board")).data
  });
  const counts = useQuery({
    queryKey: ["work-orders", "stats", "status"],
    queryFn: async () => (await api.get<Record<string, number>>("/work-orders/stats/status")).data
  });
  const overdue = useQuery({
    queryKey: ["work-orders", "overdue"],
    queryFn: async () => (await api.get<{ content: WorkOrderDto[]; totalElements: number }>("/work-orders?status=SCHEDULED&status=IN_PROGRESS&status=REVIEW&overdueOnly=true&size=5&sort=dueDate,asc")).data
  });

  const moveMut = useApiMutation<WorkOrderDto, { id: string; status: WorkOrderStatus }>(
    async ({ id, status }) => (await api.post<WorkOrderDto>(`/work-orders/${id}/status`, { status })).data,
    { successTitle: "Work order moved", errorTitle: "Could not move work order",
      invalidate: [["work-orders"]] }
  );

  const equipment = useQuery({ queryKey: ["equipment", "all"], queryFn: async () => (await api.get<{ content: EquipmentDto[] }>("/equipment?size=100&page=0")).data });
  const technicians = useQuery({
    queryKey: ["users", "all"],
    queryFn: async () => (await api.get<{ content: UserDto[] }>("/users?size=100&page=0&active=true")).data
  });

  const [showForm, setShowForm] = useState(false);
  const [assignee, setAssignee] = useState<string>("");
  const [priorityFilter, setPriorityFilter] = useState<string>("");

  const onDragStart = (e: React.DragEvent, id: string) => e.dataTransfer.setData("text/plain", id);
  const onDrop = (e: React.DragEvent, status: WorkOrderStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    if (id) moveMut.mutate({ id, status });
  };

  const totals = useMemo(() => {
    const data = board.data ?? ({} as Record<WorkOrderStatus, WorkOrderDto[]>);
    const all = STATUS_ORDER.flatMap((s) => data[s] ?? []);
    const inProgress = data.IN_PROGRESS?.length ?? 0;
    const overdueCount = overdue.data?.totalElements ?? 0;
    const done = data.DONE?.length ?? 0;
    return { all, inProgress, overdueCount, done };
  }, [board.data, overdue.data]);

  const matchesFilter = (w: WorkOrderDto) => !priorityFilter || w.priority === priorityFilter;

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary">Work Orders</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">Drag cards across columns to update status. Backend enforces valid transitions.</p>
        </div>
        <div className="flex gap-2">
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="px-3 py-2 border border-border-subtle rounded-lg bg-white text-body-md">
            <option value="">All priorities</option>
            {["LOW","MEDIUM","HIGH","CRITICAL"].map((p) => <option key={p}>{p}</option>)}
          </select>
          <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="px-3 py-2 border border-border-subtle rounded-lg bg-white text-body-md">
            <option value="">All assignees</option>
            {(technicians.data?.content ?? []).map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
          </select>
          <button onClick={() => setShowForm(true)} className="bg-primary-container text-on-primary font-button text-button py-2 px-4 rounded flex items-center gap-2 hover:bg-primary-hover shadow-sm">
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Work Order
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-stack-md mb-stack-lg">
        <KpiCard label="Total active" value={(totals.all.length - totals.done).toLocaleString()} icon="assignment" tone="primary" />
        <KpiCard label="In progress" value={totals.inProgress.toLocaleString()} icon="build" tone="warning" />
        <KpiCard label="Done" value={totals.done.toLocaleString()} icon="check_circle" tone="success" />
        <KpiCard label="Overdue" value={totals.overdueCount.toLocaleString()} icon="warning" tone="error" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-stack-md">
        {STATUS_ORDER.map((c) => {
          const all = board.data?.[c] ?? [];
          const items = assignee ? all.filter((w) => w.assigneeId === assignee) : all;
          const filtered = items.filter(matchesFilter);
          return (
            <div key={c} className="bg-surface-container-low rounded-xl border border-border-subtle flex flex-col min-h-[400px]"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => onDrop(e, c)}>
              <div className="p-3 border-b border-border-subtle flex justify-between items-center sticky top-0 bg-surface-container-low rounded-t-xl">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex px-2 py-0.5 rounded-full font-caption text-caption ${TONE[c]}`}>{c.replace("_", " ")}</span>
                  <span className="font-caption text-caption text-text-secondary">{filtered.length}</span>
                </div>
                {counts.data && <span className="font-caption text-caption text-text-secondary">{counts.data[c] ?? 0}</span>}
              </div>
              <div className="p-2 space-y-2 flex-1">
                {filtered.map((w) => (
                  <WoCard key={w.id} wo={w} onDragStart={onDragStart} />
                ))}
                {filtered.length === 0 && (
                  <div className="text-center text-caption text-text-secondary py-6 border-2 border-dashed border-border-subtle rounded-lg">
                    Drop here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {showForm && (
        <WoForm
          equipment={equipment.data?.content ?? []}
          users={technicians.data?.content ?? []}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
}

function WoCard({ wo, onDragStart }: { wo: WorkOrderDto; onDragStart: (e: React.DragEvent, id: string) => void }) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, wo.id)}
      className="bg-white rounded-lg border border-border-subtle shadow-[0px_2px_4px_rgba(0,0,0,0.04)] hover:shadow-[0px_4px_12px_rgba(0,0,0,0.08)] p-3 cursor-grab active:cursor-grabbing transition-shadow"
    >
      <div className="flex justify-between items-start mb-2">
        <span className="font-caption text-caption text-text-secondary">{wo.woNumber}</span>
        <PriorityChip priority={wo.priority} />
      </div>
      <h4 className="font-label-md text-label-md text-text-primary mb-2 line-clamp-2">{wo.title}</h4>
      <div className="flex items-center gap-2 text-caption text-text-secondary mb-2">
        <span className="material-symbols-outlined text-[14px]">precision_manufacturing</span>
        <span className="truncate">{wo.equipmentAssetTag || wo.equipmentName || "—"}</span>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          {wo.assigneeAvatar ? (
            <img className="w-6 h-6 rounded-full object-cover" src={wo.assigneeAvatar} alt="" />
          ) : (
            <div className="w-6 h-6 rounded-full bg-primary-container text-white flex items-center justify-center text-caption text-[10px]">
              {wo.assigneeName?.[0] ?? "?"}
            </div>
          )}
          <span className="text-caption truncate max-w-[120px]">{wo.assigneeName || "Unassigned"}</span>
        </div>
        <span className="text-caption text-text-secondary">{wo.dueDate ? formatDate(wo.dueDate) : "—"}</span>
      </div>
    </div>
  );
}

const woSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().max(2000).optional().or(z.literal("")),
  equipmentId: z.string().optional(),
  assigneeId: z.string().optional(),
  priority: z.string(),
  type: z.string(),
  dueDate: z.string().optional().or(z.literal("")),
  estimatedHours: z.coerce.number().min(0).optional(),
});
type WoForm = z.infer<typeof woSchema>;

function WoForm({ equipment, users, onClose }: {
  equipment: EquipmentDto[]; users: UserDto[]; onClose: () => void;
}) {
  const createMut = useApiMutation<WorkOrderDto, WoForm>(
    async (v) => (await api.post<WorkOrderDto>("/work-orders", { ...v, status: "BACKLOG" })).data,
    { invalidate: [["work-orders"]], successTitle: "Work order created", onSuccess: () => onClose() }
  );

  return (
    <FormModal<WoForm, WorkOrderDto>
      open
      onClose={onClose}
      mode="create"
      title="Create Work Order"
      schema={woSchema}
      defaultValues={{ title: "", description: "", equipmentId: "", assigneeId: "", priority: "MEDIUM", type: "CORRECTIVE", dueDate: "", estimatedHours: 1 }}
      submit={async (v) => createMut.mutateAsync(v)}
      invalidate={[]}
      size="md"
    >
      {(form) => (
        <div className="grid grid-cols-2 gap-4">
          <Field form={form} name="title" label="Title" required className="col-span-2">
            <input {...form.register("title")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
          </Field>
          <Field form={form} name="description" label="Description" className="col-span-2">
            <textarea rows={3} {...form.register("description")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
          </Field>
          <Field form={form} name="equipmentId" label="Equipment">
            <select {...form.register("equipmentId")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
              <option value="">— None —</option>
              {equipment.map((e) => <option key={e.id} value={e.id}>{e.assetTag} — {e.name}</option>)}
            </select>
          </Field>
          <Field form={form} name="assigneeId" label="Assignee">
            <select {...form.register("assigneeId")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
              <option value="">— Unassigned —</option>
              {users.filter((u) => u.active).map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
            </select>
          </Field>
          <Field form={form} name="priority" label="Priority">
            <select {...form.register("priority")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
              {["LOW","MEDIUM","HIGH","CRITICAL"].map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field form={form} name="type" label="Type">
            <select {...form.register("type")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
              {["CORRECTIVE","PREVENTIVE","INSPECTION","EMERGENCY"].map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field form={form} name="dueDate" label="Due Date">
            <input type="date" {...form.register("dueDate")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
          </Field>
          <Field form={form} name="estimatedHours" label="Estimated Hours">
            <input type="number" min={0} step="0.5" {...form.register("estimatedHours", { valueAsNumber: true })} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
          </Field>
        </div>
      )}
    </FormModal>
  );
}
