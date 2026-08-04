import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { api } from "@/lib/api";
import type { EquipmentDto, WorkOrderDto, PmScheduleDto, UserDto, DepartmentDto } from "@/types";
import { StatusChip, PriorityChip, FormModal, Field, KpiCard, ErrorBanner } from "@/components";
import { useApiMutation } from "@/hooks/useApiMutation";
import { formatDate, formatDateTime, relativeTime } from "@/lib/utils";

const editSchema = z.object({
  status: z.string(),
  healthScore: z.coerce.number().min(0).max(100),
  nextMaintenanceAt: z.string().optional().or(z.literal("")),
  notes: z.string().max(2000).optional().or(z.literal("")),
  criticality: z.string(),
});
type EditForm = z.infer<typeof editSchema>;

export default function EquipmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const eq = useQuery({ queryKey: ["equipment", id], queryFn: async () => (await api.get<EquipmentDto>(`/equipment/${id}`)).data, enabled: !!id });
  const wo = useQuery({ queryKey: ["equipment", id, "work-orders"], queryFn: async () => (await api.get<{ content: WorkOrderDto[]; totalElements: number }>(`/work-orders?equipmentId=${id}&size=20&page=0&sort=createdAt,desc`)).data, enabled: !!id });
  const pm = useQuery({ queryKey: ["equipment", id, "pm"], queryFn: async () => (await api.get<{ content: PmScheduleDto[] }>(`/pm?equipmentId=${id}&size=20&page=0`)).data, enabled: !!id });
  const users = useQuery({ queryKey: ["users", "all"], queryFn: async () => (await api.get<{ content: UserDto[] }>(`/users?size=100&page=0`)).data });
  const departments = useQuery({ queryKey: ["departments", "all"], queryFn: async () => (await api.get<DepartmentDto[]>(`/departments`)).data });

  const [editOpen, setEditOpen] = useState(false);

  const update = useApiMutation<EquipmentDto, EditForm>(
    async (v) => (await api.put<EquipmentDto>(`/equipment/${id}`, v)).data,
    { invalidate: [["equipment"]], successTitle: "Equipment updated", onSuccess: () => setEditOpen(false) }
  );

  if (eq.isLoading) return <p>Loading…</p>;
  if (eq.error || !eq.data) return <ErrorBanner error={eq.error} onRetry={() => eq.refetch()} />;
  const e = eq.data;

  const initial: EditForm = {
    status: e.status,
    healthScore: e.healthScore ?? 100,
    nextMaintenanceAt: e.nextMaintenanceAt ?? "",
    notes: e.notes ?? "",
    criticality: e.criticality ?? "MEDIUM",
  };

  // Build a simple timeline by merging WOs + PMs by date descending.
  const timeline = [
    ...(wo.data?.content ?? []).map((w) => ({ kind: "wo" as const, ts: w.createdAt, ref: w })),
    ...(pm.data?.content ?? []).filter((p) => p.lastDoneAt).map((p) => ({ kind: "pm" as const, ts: p.lastDoneAt!, ref: p })),
  ].sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());

  return (
    <div>
      <Link to="/equipment" className="text-body-md text-primary hover:underline inline-flex items-center gap-1 mb-stack-md">
        <span className="material-symbols-outlined text-[18px]">arrow_back</span> Back to inventory
      </Link>

      <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] overflow-hidden mb-stack-lg">
        <div className="h-32 bg-gradient-to-r from-primary-container to-secondary" />
        <div className="p-6 flex flex-col md:flex-row md:items-center gap-4">
          <div className="w-20 h-20 rounded-xl bg-white -mt-12 border-4 border-white shadow-md flex items-center justify-center">
            <span className="material-symbols-outlined text-primary text-[40px]">precision_manufacturing</span>
          </div>
          <div className="flex-1">
            <h2 className="font-headline-md text-headline-md">{e.name}</h2>
            <p className="text-text-secondary mt-1">Asset Tag: <span className="font-label-md text-label-md">{e.assetTag}</span> · {e.manufacturer ?? "—"} · {e.model ?? "—"}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <StatusChip tone={e.status === "RUNNING" ? "success" : e.status === "MAINTENANCE" ? "warning" : e.status === "BROKEN" ? "error" : "neutral"}>{e.status}</StatusChip>
              <StatusChip tone="info">{e.category ?? "—"}</StatusChip>
              <StatusChip tone="neutral">{e.criticality ?? "—"} criticality</StatusChip>
            </div>
          </div>
          <button onClick={() => setEditOpen(true)} className="bg-primary-container text-white font-button text-button py-2 px-4 rounded-lg hover:bg-primary-hover flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">edit</span> Edit
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-stack-md mb-stack-lg">
        <KpiCard label="Health" value={e.healthScore != null ? `${e.healthScore}%` : "—"} icon="favorite" tone={e.healthScore && e.healthScore < 60 ? "error" : e.healthScore && e.healthScore < 80 ? "warning" : "success"} />
        <KpiCard label="Department" value={e.departmentName ?? "—"} icon="apartment" tone="primary" />
        <KpiCard label="Location" value={e.location ?? "—"} icon="place" tone="info" />
        <KpiCard label="Next maintenance" value={formatDate(e.nextMaintenanceAt)} icon="event" tone="warning" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-stack-md">
        <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)]">
          <div className="p-4 border-b border-border-subtle">
            <h3 className="font-headline-sm text-headline-sm">Recent work orders</h3>
          </div>
          <ul className="divide-y divide-border-subtle">
            {(wo.data?.content ?? []).map((w) => (
              <li key={w.id} className="p-4 flex items-center gap-3">
                <PriorityChip priority={w.priority} />
                <div className="flex-1 min-w-0">
                  <p className="font-label-md truncate">{w.title}</p>
                  <p className="text-caption text-text-secondary">{w.woNumber} · {formatDateTime(w.createdAt)}</p>
                </div>
                <StatusChip tone={w.status === "DONE" ? "success" : w.status === "IN_PROGRESS" ? "warning" : "info"}>{w.status.replace("_", " ")}</StatusChip>
              </li>
            ))}
            {(wo.data?.content ?? []).length === 0 && <li className="p-6 text-center text-text-secondary">No work orders linked to this equipment.</li>}
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)]">
          <div className="p-4 border-b border-border-subtle">
            <h3 className="font-headline-sm text-headline-sm">Timeline</h3>
          </div>
          <ul className="p-4 space-y-4 max-h-[420px] overflow-y-auto">
            {timeline.length === 0 && <li className="text-text-secondary text-center">No activity yet.</li>}
            {timeline.map((t, i) => (
              <li key={i} className="flex gap-3">
                <span className={`material-symbols-outlined ${t.kind === "wo" ? "text-primary-container" : "text-success"}`}>{t.kind === "wo" ? "build" : "verified"}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-label-md truncate">{t.kind === "wo" ? t.ref.title : (t.ref as PmScheduleDto).title}</p>
                  <p className="text-caption text-text-secondary">{relativeTime(t.ts)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] mt-stack-lg p-6">
        <h3 className="font-headline-sm text-headline-sm mb-4">Specifications</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-body-md">
          <Spec label="Manufacturer" value={e.manufacturer} />
          <Spec label="Model" value={e.model} />
          <Spec label="Serial number" value={e.serialNumber} />
          <Spec label="Installed" value={formatDate(e.installedAt)} />
          <Spec label="Warranty expires" value={formatDate(e.warrantyExpiresAt)} />
          <Spec label="Last maintenance" value={formatDate(e.lastMaintenanceAt)} />
          <Spec label="Purchase cost" value={e.purchaseCost != null ? `$${e.purchaseCost}` : undefined} />
          <Spec label="Created" value={formatDateTime(e.createdAt)} />
          <Spec label="Updated" value={formatDateTime(e.updatedAt)} />
        </div>
        {e.notes && (
          <div className="mt-4">
            <p className="font-label-md text-label-md text-text-secondary">Notes</p>
            <p className="mt-1 text-body-md">{e.notes}</p>
          </div>
        )}
      </div>

      <FormModal<EditForm, EquipmentDto>
        open={editOpen}
        onClose={() => setEditOpen(false)}
        mode="edit"
        title={`Edit ${e.name}`}
        schema={editSchema}
        defaultValues={initial}
        submit={async (v) => update.mutateAsync(v)}
        invalidate={[]}
        size="md"
      >
        {(form) => (
          <div className="grid grid-cols-2 gap-4">
            <Field form={form} name="status" label="Status">
              <select {...form.register("status")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                {["RUNNING","MAINTENANCE","BROKEN","INACTIVE"].map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field form={form} name="criticality" label="Criticality">
              <select {...form.register("criticality")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                {["LOW","MEDIUM","HIGH"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field form={form} name="healthScore" label="Health score (0-100)">
              <input type="number" min={0} max={100} {...form.register("healthScore", { valueAsNumber: true })} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
            </Field>
            <Field form={form} name="nextMaintenanceAt" label="Next maintenance">
              <input type="date" {...form.register("nextMaintenanceAt")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
            </Field>
            <Field form={form} name="notes" label="Notes" className="col-span-2">
              <textarea rows={4} {...form.register("notes")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
            </Field>
          </div>
        )}
      </FormModal>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <p className="font-label-md text-label-md text-text-secondary">{label}</p>
      <p className="font-label-md text-label-md text-text-primary">{value ?? "—"}</p>
    </div>
  );
}
