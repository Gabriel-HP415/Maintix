import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@/lib/api";
import type { PmScheduleDto, EquipmentDto, UserDto } from "@/types";
import { FormModal, Field, KpiCard } from "@/components";
import { useApiMutation } from "@/hooks/useApiMutation";
import { formatDate } from "@/lib/utils";

function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function endOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth() + 1, 0); }

export default function PmCalendarPage() {
  const [cursor, setCursor] = useState(new Date());
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PmScheduleDto | null>(null);
  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);

  const pms = useQuery({
    queryKey: ["pm", "calendar", monthStart.toISOString(), monthEnd.toISOString()],
    queryFn: async () => {
      const from = monthStart.toISOString().slice(0, 10);
      const to = monthEnd.toISOString().slice(0, 10);
      return (await api.get<PmScheduleDto[]>(`/pm/calendar?from=${from}&to=${to}`)).data;
    }
  });
  const upcoming = useQuery({
    queryKey: ["pm", "upcoming"],
    queryFn: async () => (await api.get<{ dueThisWeek: number; dueThisMonth: number; overdue: number }>(`/pm/upcoming`)).data
  });
  const equipment = useQuery({ queryKey: ["equipment", "all"], queryFn: async () => (await api.get<{ content: EquipmentDto[] }>("/equipment?size=200&page=0")).data });
  const users = useQuery({
    queryKey: ["users", "all"],
    queryFn: async () => (await api.get<{ content: UserDto[] }>("/users?size=100&page=0&active=true")).data
  });

  const doneMut = useApiMutation<PmScheduleDto, string>(async (id) => (await api.post<PmScheduleDto>(`/pm/${id}/done`)).data, {
    invalidate: [["pm", "calendar"], ["pm", "upcoming"]],
    successTitle: "PM completed",
  });

  const days = useMemo(() => {
    const firstWeekday = monthStart.getDay();
    const total = monthEnd.getDate();
    const cells: { date: Date | null; items: PmScheduleDto[] }[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ date: null, items: [] });
    for (let d = 1; d <= total; d++) {
      const date = new Date(cursor.getFullYear(), cursor.getMonth(), d);
      const items = (pms.data ?? []).filter((p) => p.nextDueAt && new Date(p.nextDueAt).toDateString() === date.toDateString());
      cells.push({ date, items });
    }
    return cells;
  }, [cursor, pms.data]);

  const monthName = cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  const initial = useMemo<PmForm>(() => {
    if (!editing) return { title: "", description: "", equipmentId: "", assigneeId: "", frequency: "MONTHLY", nextDueAt: monthStart.toISOString().slice(0, 10), estimatedHours: 1, active: true };
    return {
      title: editing.title,
      description: editing.description ?? "",
      equipmentId: editing.equipmentId,
      assigneeId: editing.assigneeId ?? "",
      frequency: editing.frequency,
      nextDueAt: editing.nextDueAt ?? monthStart.toISOString().slice(0, 10),
      estimatedHours: editing.estimatedHours ?? 1,
      active: editing.active,
    };
  }, [editing, monthStart]);

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary">Preventive Maintenance Calendar</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">Plan and track scheduled PM activities across your equipment fleet.</p>
        </div>
        <div className="flex gap-2 items-center">
          <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} className="p-2 border border-border-subtle rounded-lg hover:bg-surface-container-low" aria-label="Prev">
            <span className="material-symbols-outlined">chevron_left</span>
          </button>
          <span className="font-label-md text-label-md px-3">{monthName}</span>
          <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} className="p-2 border border-border-subtle rounded-lg hover:bg-surface-container-low" aria-label="Next">
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
          <button onClick={() => setCursor(new Date())} className="ml-2 px-3 py-2 border border-border-subtle rounded-lg text-body-md hover:bg-surface-container-low">Today</button>
          <button onClick={() => { setEditing(null); setShowForm(true); }} className="bg-primary-container text-white font-button text-button py-2 px-4 rounded flex items-center gap-2 hover:bg-primary-hover shadow-sm">
            <span className="material-symbols-outlined text-[18px]">add</span> Schedule PM
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-stack-md mb-stack-lg">
        <KpiCard label="Due This Week" value={upcoming.data?.dueThisWeek ?? 0} icon="schedule" tone="info" />
        <KpiCard label="Due This Month" value={upcoming.data?.dueThisMonth ?? 0} icon="event" tone="primary" />
        <KpiCard label="Overdue" value={upcoming.data?.overdue ?? 0} icon="warning" tone="error" />
      </div>

      <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] overflow-hidden">
        <div className="grid grid-cols-7 border-b border-border-subtle bg-surface-container-low">
          {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => (
            <div key={d} className="p-2 text-center font-label-md text-label-md text-text-secondary">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((c, i) => (
            <div key={i} className="min-h-[100px] border-r border-b border-border-subtle p-1 text-caption">
              {c.date ? (
                <>
                  <div className={`font-label-md text-label-md ${c.date.toDateString() === new Date().toDateString() ? "text-primary-container" : "text-text-primary"}`}>
                    {c.date.getDate()}
                  </div>
                  <div className="space-y-1 mt-1">
                    {c.items.slice(0, 3).map((p) => (
                      <button key={p.id} onClick={() => { setEditing(p); setShowForm(true); }} className="w-full text-left px-1.5 py-0.5 rounded text-caption bg-primary-fixed/30 text-primary truncate hover:bg-primary-fixed/50">
                        {p.title}
                      </button>
                    ))}
                    {c.items.length > 3 && (
                      <div className="text-caption text-text-secondary">+{c.items.length - 3} more</div>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] mt-stack-lg">
        <div className="p-4 border-b border-border-subtle flex justify-between items-center">
          <h3 className="font-headline-sm text-headline-sm">Scheduled PMs This Month</h3>
        </div>
        <table className="w-full text-body-md">
          <thead className="bg-surface-container-low">
            <tr className="text-left font-label-md text-text-secondary">
              <th className="p-3">Title</th>
              <th className="p-3">Equipment</th>
              <th className="p-3">Frequency</th>
              <th className="p-3">Next Due</th>
              <th className="p-3">Last Done</th>
              <th className="p-3">Assignee</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {(pms.data ?? []).map((p) => (
              <tr key={p.id} className="hover:bg-surface-container-low/60">
                <td className="p-3 font-label-md">{p.title}</td>
                <td className="p-3 text-text-secondary">{p.equipmentAssetTag}</td>
                <td className="p-3">{p.frequency}</td>
                <td className="p-3">{formatDate(p.nextDueAt)}</td>
                <td className="p-3 text-text-secondary">{formatDate(p.lastDoneAt)}</td>
                <td className="p-3">{p.assigneeName || "—"}</td>
                <td className="p-3 text-right">
                  <button onClick={() => doneMut.mutate(p.id)} disabled={doneMut.isPending} className="px-2 py-1 border border-border-subtle rounded hover:bg-surface-container-low text-body-md disabled:opacity-60">
                    {doneMut.isPending ? "…" : "Mark done"}
                  </button>
                </td>
              </tr>
            ))}
            {(!pms.data || pms.data.length === 0) && (
              <tr><td colSpan={7} className="p-6 text-center text-text-secondary">No PMs scheduled in this period.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <FormModal<PmForm, PmScheduleDto>
          open
          onClose={() => setShowForm(false)}
          mode={editing ? "edit" : "create"}
          title={editing ? `Edit ${editing.title}` : "New PM Schedule"}
          schema={pmSchema}
          defaultValues={initial}
          submit={async (v) => editing
            ? (await api.put<PmScheduleDto>(`/pm/${editing.id}`, v)).data
            : (await api.post<PmScheduleDto>("/pm", v)).data}
          invalidate={[["pm", "calendar"], ["pm", "upcoming"]]}
          successTitle={editing ? "PM updated" : "PM scheduled"}
          size="md"
        >
          {(form) => (
            <div className="grid grid-cols-2 gap-4">
              <Field form={form} name="title" label="Title" required className="col-span-2">
                <input {...form.register("title")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="equipmentId" label="Equipment" required>
                <select {...form.register("equipmentId")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  <option value="">— select —</option>
                  {(equipment.data?.content ?? []).map((e) => <option key={e.id} value={e.id}>{e.assetTag} — {e.name}</option>)}
                </select>
              </Field>
              <Field form={form} name="assigneeId" label="Assignee">
                <select {...form.register("assigneeId")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  <option value="">— Unassigned —</option>
                  {(users.data?.content ?? []).map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
                </select>
              </Field>
              <Field form={form} name="frequency" label="Frequency" required>
                <select {...form.register("frequency")} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
                  {["DAILY","WEEKLY","MONTHLY","QUARTERLY","SEMI_ANNUAL","ANNUAL"].map((f) => <option key={f}>{f}</option>)}
                </select>
              </Field>
              <Field form={form} name="nextDueAt" label="Next due date" required>
                <input type="date" {...form.register("nextDueAt")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="estimatedHours" label="Estimated hours">
                <input type="number" min={0} step="0.5" {...form.register("estimatedHours", { valueAsNumber: true })} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
              <Field form={form} name="active" label="Active">
                <label className="inline-flex items-center gap-2"><input type="checkbox" {...form.register("active")} className="rounded border-border-subtle" /> Schedule is active</label>
              </Field>
              <Field form={form} name="description" label="Description" className="col-span-2">
                <textarea rows={3} {...form.register("description")} className="w-full px-3 py-2 border border-border-subtle rounded-lg" />
              </Field>
            </div>
          )}
        </FormModal>
      )}
    </div>
  );
}

const pmSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(1000).optional().or(z.literal("")),
  equipmentId: z.string().min(1, "Equipment is required"),
  assigneeId: z.string().optional(),
  frequency: z.string(),
  nextDueAt: z.string().min(1, "Next-due date is required"),
  estimatedHours: z.coerce.number().min(0).optional(),
  active: z.boolean(),
});
type PmForm = z.infer<typeof pmSchema>;
