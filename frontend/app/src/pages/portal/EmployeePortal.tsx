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
  reporterId?: string;
  equipmentName?: string;
}

export default function EmployeePortal() {
  const { user } = useAuth();

  // Fetch the user's own reported WOs (reporter = current user).
  // Server-side we don't yet expose a "my requests" endpoint, so we filter
  // by reporterId on the client.
  const { data } = useQuery({
    queryKey: ["employee-portal-wos"],
    queryFn: async () =>
      (await api.get<{ content: WorkOrderDto[] }>("/work-orders", { params: { size: 200 } })).data
  });

  const myRequests = (data?.content ?? []).filter((w) => w.reporterId === user?.id);
  const inProgress = myRequests.filter((w) => w.status === "IN_PROGRESS" || w.status === "SCHEDULED");
  const open = myRequests.filter((w) => w.status === "BACKLOG");
  const completed = myRequests.filter((w) => w.status === "DONE");

  return (
    <div className="p-container-margin max-w-container-max mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-md mb-xl">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Welcome back, {user?.fullName?.split(" ")[0]}</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Report equipment problems and track your requests.
          </p>
        </div>
        <Link to="/work-orders" className="bg-primary hover:bg-primary-hover text-on-primary font-label-md text-label-md py-sm px-lg rounded-lg shadow-sm transition-all flex items-center gap-sm">
          <span className="material-symbols-outlined">add_circle</span>
          Report Equipment Problem
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-md mb-lg">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md">
          <span className="font-label-md text-label-md text-secondary">Open</span>
          <span className="font-headline-lg text-headline-lg text-on-surface block">{open.length}</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md">
          <span className="font-label-md text-label-md text-secondary">In Progress</span>
          <span className="font-headline-lg text-headline-lg text-primary block">{inProgress.length}</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md">
          <span className="font-label-md text-label-md text-secondary">Completed</span>
          <span className="font-headline-lg text-headline-lg text-success block">{completed.length}</span>
        </div>
      </div>

      {/* Recent requests */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="px-lg py-md border-b border-outline-variant bg-surface-bright">
          <h3 className="font-headline-md text-headline-md text-on-surface">My recent requests</h3>
        </div>
        {myRequests.length === 0 ? (
          <div className="p-lg text-center">
            <span className="material-symbols-outlined text-success text-[48px]">verified</span>
            <p className="font-headline-md text-headline-md text-on-surface mt-sm">No requests yet</p>
            <p className="font-body-md text-body-md text-on-surface-variant">
              When you report a broken machine, it'll show up here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low font-label-md text-label-md text-on-surface-variant border-b border-outline-variant">
                  <th className="px-lg py-sm font-semibold">Equipment</th>
                  <th className="px-lg py-sm font-semibold">Problem</th>
                  <th className="px-lg py-sm font-semibold">Status</th>
                  <th className="px-lg py-sm font-semibold">Priority</th>
                </tr>
              </thead>
              <tbody className="font-body-sm text-body-sm text-on-surface divide-y divide-outline-variant">
                {myRequests.slice(0, 20).map((w) => (
                  <tr key={w.id} className="hover:bg-surface-bright transition-colors">
                    <td className="px-lg py-md font-medium">{w.equipmentName ?? "—"}</td>
                    <td className="px-lg py-md text-on-surface-variant">{w.title}</td>
                    <td className="px-lg py-md">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full font-caption text-caption ${
                        w.status === "DONE" ? "bg-surface-container-highest text-on-surface"
                        : w.status === "IN_PROGRESS" || w.status === "SCHEDULED" ? "bg-primary-fixed text-on-primary-fixed"
                        : "bg-error-container text-on-error-container"
                      }`}>
                        {w.status}
                      </span>
                    </td>
                    <td className="px-lg py-md">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full font-caption text-caption ${
                        w.priority === "CRITICAL" ? "bg-error text-on-error"
                        : w.priority === "HIGH" ? "bg-error-container text-on-error-container"
                        : "bg-surface-variant text-on-surface-variant"
                      }`}>
                        {w.priority}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}