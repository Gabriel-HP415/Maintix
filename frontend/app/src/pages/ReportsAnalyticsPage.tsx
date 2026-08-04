import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { KpiCard } from "@/components";
import type { EquipmentDto } from "@/types";

interface Overview {
  equipmentByStatus: Record<string, number>;
  workOrderByPriority: Record<string, number>;
  totalEquipment: number;
  totalWorkOrders: number;
  totalParts: number;
  lowStockCount: number;
}
interface CostTrend { month: string; actual: number; target: number }
interface Mttr { mttrHours: number; mtbfHours: number; availability: number; downtimeHoursThisMonth: number; completedCountLast90d: number }
interface TopFailing { id: string; assetTag: string; name: string; woCount: number }

export default function ReportsAnalyticsPage() {
  const overview = useQuery({ queryKey: ["reports", "overview"], queryFn: async () => (await api.get<Overview>("/reports/overview")).data });
  const costTrend = useQuery({ queryKey: ["reports", "cost-trend"], queryFn: async () => (await api.get<CostTrend[]>("/reports/cost-trend")).data });
  const mttr = useQuery({ queryKey: ["reports", "mttr"], queryFn: async () => (await api.get<Mttr>("/reports/mttr-mtbf")).data });
  const top = useQuery({ queryKey: ["reports", "top"], queryFn: async () => (await api.get<TopFailing[]>("/reports/top-failing-equipment")).data });
  const recentEquip = useQuery({ queryKey: ["equipment", "recent"], queryFn: async () => (await api.get<{ content: EquipmentDto[] }>("/equipment?size=5&page=0")).data });

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary">Reports & Analytics</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">Operational insights computed from your live CMMS data.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-stack-md mb-stack-lg">
        <KpiCard label="MTTR (hours)" value={mttr.data ? mttr.data.mttrHours.toFixed(1) : "—"} icon="timer" tone="info" hint={mttr.data ? `Based on ${mttr.data.completedCountLast90d} completed WOs (90d)` : undefined} />
        <KpiCard label="MTBF (hours)" value={mttr.data ? mttr.data.mtbfHours.toFixed(1) : "—"} icon="update" tone="success" />
        <KpiCard label="Availability" value={mttr.data ? `${(mttr.data.availability * 100).toFixed(1)}%` : "—"} icon="verified" tone="primary" />
        <KpiCard label="Downtime (90d)" value={mttr.data ? `${mttr.data.downtimeHoursThisMonth.toFixed(1)}h` : "—"} icon="pause_circle" tone="warning" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-stack-md mb-stack-lg">
        <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] flex flex-col h-80">
          <div className="p-4 border-b border-border-subtle">
            <h3 className="font-headline-sm text-headline-sm">Cost vs Target (6 mo)</h3>
          </div>
          <div className="p-4 flex-1">
            <CostBarChart data={costTrend.data ?? []} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] p-4">
          <h3 className="font-headline-sm text-headline-sm mb-3">Work Orders by Priority</h3>
          <PriorityBars data={overview.data?.workOrderByPriority ?? {}} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] mb-stack-lg">
        <div className="p-4 border-b border-border-subtle">
          <h3 className="font-headline-sm text-headline-sm">Top Failing Equipment</h3>
          <p className="text-caption text-text-secondary">Assets with the most work orders over the lifetime of the system.</p>
        </div>
        <table className="w-full text-body-md">
          <thead className="bg-surface-container-low">
            <tr className="text-left font-label-md text-text-secondary">
              <th className="p-3">Asset Tag</th>
              <th className="p-3">Name</th>
              <th className="p-3 text-right">Work Orders</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {(top.data ?? []).map((t) => (
              <tr key={t.id} className="hover:bg-surface-container-low/60">
                <td className="p-3 font-label-md">{t.assetTag}</td>
                <td className="p-3">{t.name}</td>
                <td className="p-3 text-right font-label-md">{t.woCount}</td>
              </tr>
            ))}
            {(top.data ?? []).length === 0 && <tr><td colSpan={3} className="p-6 text-center text-text-secondary">No work orders recorded yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-stack-md">
        <div className="bg-white rounded-xl border border-border-subtle p-4 shadow-[0px_4px_12px_rgba(0,0,0,0.05)]">
          <h3 className="font-headline-sm text-headline-sm mb-3">Equipment status mix</h3>
          <ul className="space-y-2">
            {Object.entries(overview.data?.equipmentByStatus ?? {}).map(([k, v]) => (
              <li key={k} className="flex justify-between">
                <span className="text-text-secondary">{k.replace("_", " ")}</span>
                <span className="font-label-md">{v}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-white rounded-xl border border-border-subtle p-4 shadow-[0px_4px_12px_rgba(0,0,0,0.05)]">
          <h3 className="font-headline-sm text-headline-sm mb-3">Totals</h3>
          <ul className="space-y-2">
            <li className="flex justify-between"><span className="text-text-secondary">Equipment</span><span className="font-label-md">{overview.data?.totalEquipment ?? 0}</span></li>
            <li className="flex justify-between"><span className="text-text-secondary">Work orders</span><span className="font-label-md">{overview.data?.totalWorkOrders ?? 0}</span></li>
            <li className="flex justify-between"><span className="text-text-secondary">Parts</span><span className="font-label-md">{overview.data?.totalParts ?? 0}</span></li>
            <li className="flex justify-between"><span className="text-text-secondary">Low stock</span><span className="font-label-md text-warning">{overview.data?.lowStockCount ?? 0}</span></li>
          </ul>
        </div>
        <div className="bg-white rounded-xl border border-border-subtle p-4 shadow-[0px_4px_12px_rgba(0,0,0,0.05)]">
          <h3 className="font-headline-sm text-headline-sm mb-3">Recently updated</h3>
          <ul className="space-y-2">
            {(recentEquip.data?.content ?? []).map((e) => (
              <li key={e.id} className="flex justify-between">
                <span className="font-label-md">{e.assetTag}</span>
                <span className="text-text-secondary">{e.name}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function CostBarChart({ data }: { data: CostTrend[] }) {
  if (!data.length) return <p className="text-center text-text-secondary py-10">No completed work orders in the last 6 months.</p>;
  const max = Math.max(1, ...data.map((d) => Number(d.actual) || 0), ...data.map((d) => Number(d.target) || 0));
  return (
    <div className="h-full flex items-end gap-3">
      {data.map((c) => {
        const actualH = ((Number(c.actual) || 0) / max) * 80;
        const targetH = ((Number(c.target) || 0) / max) * 80;
        return (
          <div key={c.month} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full flex gap-1 items-end h-48">
              <div className="flex-1 bg-primary-container rounded-t" style={{ height: `${actualH}%`, minHeight: "4px" }} />
              <div className="flex-1 bg-border-subtle rounded-t" style={{ height: `${targetH}%`, minHeight: "4px" }} />
            </div>
            <span className="font-caption text-caption text-text-secondary">{c.month}</span>
          </div>
        );
      })}
    </div>
  );
}

function PriorityBars({ data }: { data: Record<string, number> }) {
  const order = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];
  const total = Object.values(data).reduce((a, b) => a + b, 0) || 1;
  return (
    <div className="space-y-3">
      {order.map((p) => {
        const v = data[p] ?? 0;
        const pct = (v / total) * 100;
        const tone = p === "CRITICAL" ? "bg-error" : p === "HIGH" ? "bg-warning" : p === "MEDIUM" ? "bg-info" : "bg-secondary";
        return (
          <div key={p}>
            <div className="flex justify-between mb-1">
              <span className="font-label-md text-label-md">{p}</span>
              <span className="font-caption text-caption text-text-secondary">{v} ({pct.toFixed(0)}%)</span>
            </div>
            <div className="w-full bg-surface-container-high rounded-full h-2">
              <div className={`${tone} h-2 rounded-full`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
