import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

interface WorkOrderDto {
  id: string;
  woNumber: string;
  title: string;
  status: string;
  priority: string;
  type: string;
  equipmentAssetTag?: string;
  equipmentName?: string;
  dueDate?: string;
  startedAt?: string;
  completedAt?: string;
  assigneeId?: string;
  assigneeName?: string;
}

export default function TechDashboard() {
  const { user } = useAuth();

  // Pull all WOs and filter client-side by current user (small dataset,
  // technician typically has <50 active WOs).
  const { data: page } = useQuery({
    queryKey: ["tech-work-orders"],
    queryFn: async () =>
      (await api.get<{ content: WorkOrderDto[]; totalElements: number }>(
        "/work-orders",
        { params: { size: 100 } }
      )).data
  });

  const allWOs = page?.content ?? [];
  const myWOs = allWOs.filter(
    (w) => w.assigneeId === user?.id && w.status !== "DONE" && w.status !== "CANCELLED"
  );
  const todayWOs = myWOs.filter((w) => {
    if (!w.dueDate) return true;
    return new Date(w.dueDate).toDateString() === new Date().toDateString();
  });
  const overdueWOs = myWOs.filter((w) => {
    if (!w.dueDate) return false;
    return new Date(w.dueDate) < new Date() && w.status !== "DONE";
  });
  const priorityWOs = myWOs.filter((w) => w.priority === "CRITICAL" || w.priority === "HIGH");

  return (
    <div className="p-container-margin max-w-container-max mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-md mb-xl">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface mb-xs">My Tasks</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Today's assigned work and critical priorities.
          </p>
        </div>
        <div className="flex gap-sm">
          <button className="px-md py-sm bg-surface-container border border-outline-variant text-on-surface font-label-md text-label-md rounded-lg hover:bg-surface-container-high transition-colors flex items-center gap-xs">
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>filter_list</span> Filter
          </button>
          <Link to="/work-orders" className="px-md py-sm bg-primary text-on-primary font-label-md text-label-md rounded-lg hover:bg-primary-hover transition-colors flex items-center gap-xs shadow-sm">
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>qr_code_scanner</span>
            Scan equipment
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-md">
        {/* KPI strip */}
        <div className="md:col-span-12 grid grid-cols-2 md:grid-cols-4 gap-md mb-md">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-md">
            <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-sm block">To Do Today</span>
            <div className="flex items-baseline gap-sm">
              <span className="font-headline-lg text-headline-lg text-on-surface">{todayWOs.length}</span>
              {overdueWOs.length > 0 && (
                <span className="font-body-sm text-body-sm text-error flex items-center">
                  <span className="material-symbols-outlined" style={{ fontSize: 14 }}>arrow_upward</span>
                  {overdueWOs.length} overdue
                </span>
              )}
            </div>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-md">
            <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-sm block">High Priority</span>
            <div className="flex items-baseline gap-sm">
              <span className="font-headline-lg text-headline-lg text-error">{priorityWOs.length}</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">Requires action</span>
            </div>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-md">
            <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-sm block">My Active</span>
            <div className="flex items-baseline gap-sm">
              <span className="font-headline-lg text-headline-lg text-on-surface">{myWOs.length}</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">in progress</span>
            </div>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-md">
            <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-sm block">Completed 30d</span>
            <div className="flex items-baseline gap-sm">
              <span className="font-headline-lg text-headline-lg text-on-surface">{allWOs.filter((w) => w.status === "DONE").length}</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">tasks closed</span>
            </div>
          </div>
        </div>

        {/* Task list */}
        <div className="md:col-span-12">
          <h2 className="font-headline-md text-headline-md text-on-surface border-b border-outline-variant pb-xs mb-md">My assigned work</h2>
          {myWOs.length === 0 ? (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-lg text-center">
              <span className="material-symbols-outlined text-success text-[48px]">check_circle</span>
              <p className="font-headline-md text-headline-md text-on-surface mt-sm">All caught up</p>
              <p className="font-body-md text-body-md text-on-surface-variant">No open work orders assigned to you right now.</p>
            </div>
          ) : (
            <div className="space-y-md">
              {myWOs.slice(0, 20).map((w) => {
                const isPriority = w.priority === "CRITICAL" || w.priority === "HIGH";
                return (
                  <Link
                    key={w.id}
                    to={`/work-orders`}
                    className={`block bg-surface-container-lowest border ${isPriority ? "border-error" : "border-outline-variant"} rounded-xl p-md hover:shadow-sm transition-all`}
                  >
                    <div className="absolute top-0 left-0 w-1 h-full bg-error" hidden={!isPriority} />
                    <div className="flex justify-between items-start mb-sm">
                      <div className="flex items-center gap-sm">
                        <span className={`px-2 py-1 rounded-sm font-caption text-caption ${w.priority === "CRITICAL" ? "bg-error-container text-on-error-container" : w.priority === "HIGH" ? "bg-[#fef3c7] text-[#92400e]" : "bg-primary-fixed text-on-primary-fixed"}`}>
                          {w.priority}
                        </span>
                        <span className="font-caption text-caption text-on-surface-variant">{w.woNumber}</span>
                      </div>
                      <span className="font-label-md text-label-md text-on-surface-variant bg-surface-container px-2 py-1 rounded-sm flex items-center gap-xs">
                        <span className="material-symbols-outlined" style={{ fontSize: 14 }}>schedule</span>
                        {w.dueDate ? new Date(w.dueDate).toLocaleDateString() : "No due"}
                      </span>
                    </div>
                    <h3 className="font-headline-md text-headline-md text-on-surface mb-xs">{w.title}</h3>
                    <div className="grid grid-cols-2 gap-sm">
                      <div>
                        <span className="font-label-md text-label-md text-on-surface-variant">Equipment</span>
                        <p className="font-body-md text-body-md text-on-surface font-medium">{w.equipmentAssetTag ?? "—"}</p>
                      </div>
                      <div>
                        <span className="font-label-md text-label-md text-on-surface-variant">Status</span>
                        <p className="font-body-md text-body-md text-on-surface font-medium">{w.status}</p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}