import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

interface ReportOverview {
  equipmentByStatus: Record<string, number>;
  workOrderByPriority: Record<string, number>;
  totalEquipment: number;
  totalWorkOrders: number;
  totalParts: number;
  lowStockCount: number;
}

interface ReportKpi {
  mttrHours: number;
  mtbfHours: number;
  availability: number;
  downtimeHoursThisMonth: number;
  completedCountLast90d: number;
}

export default function AdminDashboard() {
  const { user, organizationName } = useAuth();

  const overview = useQuery<ReportOverview>({
    queryKey: ["report-overview"],
    queryFn: async () => (await api.get<ReportOverview>("/reports/overview")).data
  });
  const kpi = useQuery<ReportKpi>({
    queryKey: ["report-kpi"],
    queryFn: async () => (await api.get<ReportKpi>("/reports/mttr-mtbf")).data
  });
  const userSummary = useQuery<{ total: number; active: number; byRole: Record<string, number> }>({
    queryKey: ["user-summary"],
    queryFn: async () => (await api.get("/users/summary")).data
  });

  const eqStatus = overview.data?.equipmentByStatus ?? {};
  const running = (eqStatus.RUNNING ?? 0) + (eqStatus.INSTALLED ?? 0);
  const broken = (eqStatus.BROKEN ?? 0) + (eqStatus.REPAIR ?? 0);
  const inMaintenance = eqStatus.MAINTENANCE ?? 0;
  const openWOs = overview.data?.totalWorkOrders ?? 0;

  return (
    <div className="p-container-margin max-w-container-max mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-md mb-xl">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface mb-xs">
            Welcome back, {user?.fullName?.split(" ")[0]}.
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            {organizationName} — Organization overview
          </p>
        </div>
        <Link to="/settings" className="bg-primary text-on-primary px-lg py-sm rounded-full font-label-md text-label-md hover:bg-primary-hover transition-colors flex items-center gap-sm shadow-sm">
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>settings</span>
          Organization settings
        </Link>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-md mb-lg">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
          <span className="font-label-md text-label-md text-secondary">Total Equipment</span>
          <span className="font-headline-lg text-headline-lg text-on-surface">{overview.data?.totalEquipment ?? "—"}</span>
          <span className="font-caption text-caption text-primary flex items-center gap-xs">
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>check_circle</span>
            {running} running
          </span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-warning" />
          <span className="font-label-md text-label-md text-secondary">Broken / In Repair</span>
          <span className="font-headline-lg text-headline-lg text-warning">{broken}</span>
          <span className="font-caption text-caption text-secondary">{inMaintenance} in scheduled maintenance</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-secondary" />
          <span className="font-label-md text-label-md text-secondary">Total Users</span>
          <span className="font-headline-lg text-headline-lg text-on-surface">{userSummary.data?.total ?? "—"}</span>
          <span className="font-caption text-caption text-secondary">{userSummary.data?.active ?? 0} active</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-success" />
          <span className="font-label-md text-label-md text-secondary">Availability</span>
          <span className="font-headline-lg text-headline-lg text-success">
            {kpi.data ? `${Math.round(kpi.data.availability * 100)}%` : "—"}
          </span>
          <span className="font-caption text-caption text-secondary">Last 90 days</span>
        </div>
      </div>

      {/* Secondary KPI row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-md mb-lg">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm">
          <span className="font-label-md text-label-md text-secondary">MTTR (Mean Time To Repair)</span>
          <span className="font-headline-md text-headline-md text-on-surface">{kpi.data ? `${kpi.data.mttrHours} hrs` : "—"}</span>
          <span className="font-caption text-caption text-on-surface-variant">Average repair duration</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm">
          <span className="font-label-md text-label-md text-secondary">MTBF (Mean Time Between Failures)</span>
          <span className="font-headline-md text-headline-md text-on-surface">{kpi.data ? `${kpi.data.mtbfHours} hrs` : "—"}</span>
          <span className="font-caption text-caption text-on-surface-variant">Average uptime between incidents</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm">
          <span className="font-label-md text-label-md text-secondary">Low Stock Alerts</span>
          <span className="font-headline-md text-headline-md text-error">{overview.data?.lowStockCount ?? "—"}</span>
          <span className="font-caption text-caption text-on-surface-variant">Parts requiring reorder</span>
        </div>
      </div>

      {/* Role distribution */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-md">Team composition</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-md">
          {(["ADMIN", "MANAGER", "TECHNICIAN", "WAREHOUSE_STAFF", "EMPLOYEE"] as const).map((r) => {
            const count = userSummary.data?.byRole?.[r] ?? 0;
            const label = r === "WAREHOUSE_STAFF" ? "Warehouse" : r.charAt(0) + r.slice(1).toLowerCase();
            return (
              <div key={r} className="bg-surface-container-low rounded-lg p-md flex flex-col gap-sm">
                <span className="font-label-md text-label-md text-secondary">{label}</span>
                <span className="font-headline-md text-headline-md text-on-surface">{count}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}