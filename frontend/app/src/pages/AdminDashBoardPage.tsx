import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import type { WorkOrderDto, EquipmentDto, PmScheduleDto } from "@/types";
import { KpiCard, PriorityChip, StatusChip } from "@/components";
import { formatDate, relativeTime } from "@/lib/utils";

interface Overview {
  equipmentByStatus: Record<string, number>;
  workOrderByPriority: Record<string, number>;
  totalEquipment: number;
  totalWorkOrders: number;
  totalParts: number;
  lowStockCount: number;
}

export default function AdminDashboardPage() {
  const overview = useQuery({ queryKey: ["reports", "overview"], queryFn: async () => (await api.get<Overview>("/reports/overview")).data });
  const recent = useQuery({ queryKey: ["work-orders", "recent"], queryFn: async () => (await api.get<{ content: WorkOrderDto[] }>("/work-orders?size=6&page=0&sort=updatedAt,desc")).data });
  const overdue = useQuery({ queryKey: ["work-orders", "overdue-dash"], queryFn: async () => (await api.get<{ content: WorkOrderDto[] }>("/work-orders?status=SCHEDULED&status=IN_PROGRESS&status=REVIEW&overdueOnly=true&size=4&sort=dueDate,asc")).data });
  const recentEquip = useQuery({ queryKey: ["equipment", "recent-dash"], queryFn: async () => (await api.get<{ content: EquipmentDto[] }>("/equipment?size=5&page=0&sort=updatedAt,desc")).data });
  const upcomingPm = useQuery({ queryKey: ["pm", "upcoming", "dash"], queryFn: async () => (await api.get<PmScheduleDto[]>("/pm/calendar?from=" + new Date().toISOString().slice(0, 10) + "&to=" + new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10))).data });

  const ov = overview.data;

  return (
    <div>
      <div className="mb-stack-lg">
        <h2 className="font-headline-md text-headline-md text-text-primary">Welcome back!</h2>
        <p className="font-body-md text-body-md text-text-secondary mt-1">Live snapshot of your maintenance operation.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-stack-md mb-stack-lg">
        <KpiCard label="Total Equipment" value={ov?.totalEquipment ?? 0} icon="precision_manufacturing" tone="primary" />
        <KpiCard label="Active Work Orders" value={ov?.totalWorkOrders ?? 0} icon="assignment" tone="warning" />
        <KpiCard label="Spare Parts" value={ov?.totalParts ?? 0} icon="inventory_2" tone="info" />
        <KpiCard label="Low Stock" value={ov?.lowStockCount ?? 0} icon="warning" tone="error" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-md mb-stack-lg">
        <div className="lg:col-span-2 bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)]">
          <div className="p-4 border-b border-border-subtle flex justify-between items-center">
            <h3 className="font-headline-sm text-headline-sm">Recent work orders</h3>
            <Link to="/work-orders" className="text-primary text-body-md hover:underline">View all →</Link>
          </div>
          <table className="w-full text-body-md">
            <thead className="bg-surface-container-low">
              <tr className="text-left font-label-md text-text-secondary">
                <th className="p-3">WO</th>
                <th className="p-3">Title</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {(recent.data?.content ?? []).map((w) => (
                <tr key={w.id} className="hover:bg-surface-container-low/60">
                  <td className="p-3 font-label-md">{w.woNumber}</td>
                  <td className="p-3 truncate max-w-[280px]">{w.title}</td>
                  <td className="p-3"><PriorityChip priority={w.priority} /></td>
                  <td className="p-3"><StatusChip tone={w.status === "IN_PROGRESS" ? "warning" : w.status === "DONE" ? "success" : "info"}>{w.status.replace("_", " ")}</StatusChip></td>
                  <td className="p-3 text-right text-text-secondary">{relativeTime(w.updatedAt)}</td>
                </tr>
              ))}
              {(recent.data?.content ?? []).length === 0 && <tr><td colSpan={5} className="p-6 text-center text-text-secondary">No work orders yet.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)]">
          <div className="p-4 border-b border-border-subtle">
            <h3 className="font-headline-sm text-headline-sm">Equipment status mix</h3>
          </div>
          <div className="p-4 space-y-3">
            {Object.entries(ov?.equipmentByStatus ?? {}).map(([k, v]) => {
              const total = Object.values(ov?.equipmentByStatus ?? {}).reduce((a, b) => a + b, 0) || 1;
              const pct = (v / total) * 100;
              const tone = k === "RUNNING" ? "bg-success" : k === "MAINTENANCE" ? "bg-warning" : k === "BROKEN" ? "bg-error" : "bg-secondary";
              return (
                <div key={k}>
                  <div className="flex justify-between mb-1">
                    <span className="font-label-md text-label-md">{k.replace("_", " ")}</span>
                    <span className="font-caption text-caption text-text-secondary">{v}</span>
                  </div>
                  <div className="w-full bg-surface-container-high rounded-full h-2">
                    <div className={`${tone} h-2 rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {Object.keys(ov?.equipmentByStatus ?? {}).length === 0 && <p className="text-text-secondary">No equipment yet.</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-stack-md">
        <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)]">
          <div className="p-4 border-b border-border-subtle">
            <h3 className="font-headline-sm text-headline-sm">Overdue items</h3>
          </div>
          <ul className="divide-y divide-border-subtle">
            {(overdue.data?.content ?? []).map((w) => (
              <li key={w.id} className="px-4 py-3 flex items-center gap-3">
                <span className="material-symbols-outlined text-warning">warning</span>
                <div className="flex-1 min-w-0">
                  <p className="font-label-md text-label-md truncate">{w.title}</p>
                  <p className="text-caption text-text-secondary">Due {formatDate(w.dueDate)}</p>
                </div>
                <PriorityChip priority={w.priority} />
              </li>
            ))}
            {(overdue.data?.content ?? []).length === 0 && <li className="px-4 py-6 text-center text-text-secondary">No overdue work. Great work!</li>}
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)]">
          <div className="p-4 border-b border-border-subtle">
            <h3 className="font-headline-sm text-headline-sm">Upcoming PMs (14 days)</h3>
          </div>
          <ul className="divide-y divide-border-subtle">
            {(upcomingPm.data ?? []).slice(0, 6).map((p) => (
              <li key={p.id} className="px-4 py-3 flex items-center gap-3">
                <span className="material-symbols-outlined text-primary">event</span>
                <div className="flex-1 min-w-0">
                  <p className="font-label-md text-label-md truncate">{p.title}</p>
                  <p className="text-caption text-text-secondary">{p.equipmentAssetTag ?? "—"} · {formatDate(p.nextDueAt)}</p>
                </div>
                <span className="text-caption text-text-secondary">{p.frequency}</span>
              </li>
            ))}
            {(upcomingPm.data ?? []).length === 0 && <li className="px-4 py-6 text-center text-text-secondary">No PMs in the next two weeks.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
