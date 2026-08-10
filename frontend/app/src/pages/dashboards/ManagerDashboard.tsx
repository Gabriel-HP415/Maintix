import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";

interface ReportOverview {
  equipmentByStatus: Record<string, number>;
  workOrderByPriority: Record<string, number>;
  totalEquipment: number;
  totalWorkOrders: number;
}

interface ReportKpi {
  mttrHours: number;
  mtbfHours: number;
  availability: number;
  downtimeHoursThisMonth: number;
  completedCountLast90d: number;
}

export default function ManagerDashboard() {
  const overview = useQuery<ReportOverview>({
    queryKey: ["report-overview"],
    queryFn: async () => (await api.get<ReportOverview>("/reports/overview")).data
  });
  const kpi = useQuery<ReportKpi>({
    queryKey: ["report-kpi"],
    queryFn: async () => (await api.get<ReportKpi>("/reports/mttr-mtbf")).data
  });
  const topFailing = useQuery<Array<{ id: string; assetTag: string; name: string; woCount: number }>>({
    queryKey: ["top-failing"],
    queryFn: async () => (await api.get("/reports/top-failing-equipment")).data
  });

  const byPriority = overview.data?.workOrderByPriority ?? {};
  const totalWOs = overview.data?.totalWorkOrders ?? 0;

  return (
    <div className="p-container-margin max-w-container-max mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-md mb-xl">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Operations Overview</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Open work orders, technician workload, and maintenance KPIs.
          </p>
        </div>
        <Link to="/work-orders" className="bg-primary text-on-primary px-lg py-sm rounded-full font-label-md text-label-md hover:bg-primary-hover transition-colors flex items-center gap-sm shadow-sm">
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
          New work order
        </Link>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-md mb-lg">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md">
          <span className="font-label-md text-label-md text-secondary">Open Work Orders</span>
          <span className="font-headline-lg text-headline-lg text-on-surface">{totalWOs}</span>
          <span className="font-caption text-caption text-secondary">{byPriority.CRITICAL ?? 0} critical</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md">
          <span className="font-label-md text-label-md text-secondary">MTTR</span>
          <span className="font-headline-lg text-headline-lg text-on-surface">{kpi.data?.mttrHours ?? "—"} hrs</span>
          <span className="font-caption text-caption text-secondary">Last 90 days</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md">
          <span className="font-label-md text-label-md text-secondary">MTBF</span>
          <span className="font-headline-lg text-headline-lg text-on-surface">{kpi.data?.mtbfHours ?? "—"} hrs</span>
          <span className="font-caption text-caption text-secondary">Average uptime</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md">
          <span className="font-label-md text-label-md text-secondary">Availability</span>
          <span className="font-headline-lg text-headline-lg text-success">
            {kpi.data ? `${Math.round(kpi.data.availability * 100)}%` : "—"}
          </span>
          <span className="font-caption text-caption text-secondary">Last 90 days</span>
        </div>
      </div>

      {/* WO priority + top failing equipment */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-md">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-md">Work orders by priority</h2>
          <div className="space-y-md">
            {(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const).map((p) => {
              const count = byPriority[p] ?? 0;
              const max = Math.max(...Object.values(byPriority), 1);
              const pct = (count / max) * 100;
              const color = p === "CRITICAL" ? "bg-error" : p === "HIGH" ? "bg-warning" : p === "MEDIUM" ? "bg-primary" : "bg-secondary";
              return (
                <div key={p} className="flex items-center gap-md">
                  <span className="font-label-md text-label-md text-on-surface w-20">{p}</span>
                  <div className="flex-1 h-2 bg-surface-container-low rounded-full overflow-hidden">
                    <div className={`${color} h-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="font-caption text-caption text-on-surface w-8 text-right">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-md">Top failing equipment</h2>
          {topFailing.data && topFailing.data.length > 0 ? (
            <div className="space-y-sm">
              {topFailing.data.map((e) => (
                <Link
                  key={e.id}
                  to={`/equipment/${e.id}`}
                  className="flex items-center gap-md p-sm rounded hover:bg-surface-container-low transition-colors"
                >
                  <span className="material-symbols-outlined text-primary">construction</span>
                  <div className="flex-1">
                    <div className="font-label-md text-label-md text-on-surface">{e.name}</div>
                    <div className="font-caption text-caption text-on-surface-variant">{e.assetTag}</div>
                  </div>
                  <span className="font-label-md text-label-md text-error">{e.woCount} WO</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="font-body-sm text-body-sm text-on-surface-variant py-md">
              No work order data yet — create a few WOs to see the ranking.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}