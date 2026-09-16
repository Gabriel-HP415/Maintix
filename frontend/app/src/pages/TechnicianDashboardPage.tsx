import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { WorkOrderDto } from "@/types";
import { PriorityChip, StatusChip } from "@/components";

export default function TechnicianDashboardPage() {
  const workOrders = useQuery({
    queryKey: ["technician", "work-orders"],
    queryFn: async () =>
      (
        await api.get<{ content: WorkOrderDto[] }>(
          "/work-orders?size=6&page=0&sort=dueDate,asc"
        )
      ).data,
  });

  const orders = workOrders.data?.content ?? [];

  return (
    <div>
      <div className="mb-stack-lg">
        <h2 className="font-headline-md text-headline-md text-text-primary">
          Technician Dashboard
        </h2>
        <p className="font-body-md text-body-md text-text-secondary mt-1">
          Monitor and manage your assigned maintenance work.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-stack-md mb-stack-lg">
        <Link
          to="/work-orders"
          className="bg-white rounded-xl border border-border-subtle p-5 shadow-sm hover:shadow-md"
        >
          <span className="material-symbols-outlined text-primary text-3xl">
            assignment
          </span>
          <h3 className="font-headline-sm text-headline-sm mt-2">
            Work Orders
          </h3>
          <p className="text-text-secondary mt-1">
            View and update maintenance tasks.
          </p>
        </Link>

        <Link
          to="/pm-calendar"
          className="bg-white rounded-xl border border-border-subtle p-5 shadow-sm hover:shadow-md"
        >
          <span className="material-symbols-outlined text-primary text-3xl">
            calendar_month
          </span>
          <h3 className="font-headline-sm text-headline-sm mt-2">
            PM Calendar
          </h3>
          <p className="text-text-secondary mt-1">
            Check upcoming preventive maintenance.
          </p>
        </Link>

        <Link
          to="/equipment"
          className="bg-white rounded-xl border border-border-subtle p-5 shadow-sm hover:shadow-md"
        >
          <span className="material-symbols-outlined text-primary text-3xl">
            precision_manufacturing
          </span>
          <h3 className="font-headline-sm text-headline-sm mt-2">
            Equipment
          </h3>
          <p className="text-text-secondary mt-1">
            Inspect equipment information.
          </p>
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-border-subtle shadow-sm">
        <div className="p-4 border-b border-border-subtle flex justify-between items-center">
          <h3 className="font-headline-sm text-headline-sm">
            Maintenance Work Orders
          </h3>

          <Link
            to="/work-orders"
            className="text-primary text-body-md hover:underline"
          >
            View all →
          </Link>
        </div>

        <table className="w-full text-body-md">
          <thead className="bg-surface-container-low">
            <tr className="text-left font-label-md text-text-secondary">
              <th className="p-3">WO</th>
              <th className="p-3">Title</th>
              <th className="p-3">Priority</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border-subtle">
            {orders.map((w) => (
              <tr key={w.id} className="hover:bg-surface-container-low/60">
                <td className="p-3 font-label-md">{w.woNumber}</td>
                <td className="p-3">{w.title}</td>
                <td className="p-3">
                  <PriorityChip priority={w.priority} />
                </td>
                <td className="p-3">
                  <StatusChip
                    tone={
                      w.status === "IN_PROGRESS"
                        ? "warning"
                        : w.status === "DONE"
                        ? "success"
                        : "info"
                    }
                  >
                    {w.status.replace("_", " ")}
                  </StatusChip>
                </td>
              </tr>
            ))}

            {orders.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="p-6 text-center text-text-secondary"
                >
                  No work orders available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
