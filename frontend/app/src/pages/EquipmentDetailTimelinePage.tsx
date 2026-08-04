import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { EquipmentDto, WorkOrderDto } from "@/types";
import { formatDate, relativeTime, statusChipClass } from "@/lib/utils";

export default function EquipmentDetailTimelinePage() {
  const { id } = useParams<{ id: string }>();
  const equipment = useQuery({
    queryKey: ["equipment", id],
    queryFn: async () => (await api.get<EquipmentDto>(`/equipment/${id}`)).data,
    enabled: !!id
  });
  const workOrders = useQuery({
    queryKey: ["work-orders", "all"],
    queryFn: async () => (await api.get<{ content: WorkOrderDto[] }>(`/work-orders?size=50`)).data
  });

  if (!equipment.data) return <div className="p-8 text-center text-text-secondary">Loading...</div>;
  const e = equipment.data;
  const events: { date: string; title: string; type: "wo-created" | "wo-completed" | "inspection" | "install" | "warranty"; meta?: string }[] = [];

  // Build a synthetic but data-driven timeline from work orders + lifecycle data
  if (e.installedAt) events.push({ date: e.installedAt, title: "Installed", type: "install" });
  (workOrders.data?.content ?? [])
    .filter((w) => w.equipmentId === id)
    .forEach((w) => {
      events.push({ date: w.createdAt, title: `${w.woNumber} — ${w.title}`, type: "wo-created", meta: `${w.status} · ${w.priority}` });
      if (w.completedAt) events.push({ date: w.completedAt, title: `${w.woNumber} completed`, type: "wo-completed" });
    });
  if (e.warrantyExpiresAt) events.push({ date: e.warrantyExpiresAt, title: "Warranty expires", type: "warranty" });
  if (e.lastMaintenanceAt) events.push({ date: e.lastMaintenanceAt, title: "Last maintenance", type: "inspection" });

  events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div>
      <div className="flex items-center gap-2 text-caption text-text-secondary mb-stack-md">
        <Link to="/equipment" className="hover:text-primary">Equipment</Link>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <Link to={`/equipment/${id}`} className="hover:text-primary">{e.name}</Link>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <span className="text-text-primary font-label-md">Timeline</span>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary">Maintenance Timeline — {e.name}</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">Complete chronological history of all maintenance events.</p>
        </div>
        <div className="flex gap-2">
          <button className="bg-white border border-border-subtle text-text-primary font-button text-button py-2 px-4 rounded flex items-center gap-2 hover:bg-surface-container-low shadow-sm">
            <span className="material-symbols-outlined text-[18px]">file_download</span>
            Export PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-md mb-stack-lg">
        <Summary label="Total Events" value={events.length.toString()} icon="timeline" />
        <Summary label="Work Orders" value={events.filter((x) => x.type.startsWith("wo")).length.toString()} icon="assignment" tone="info" />
        <Summary label="Last Activity" value={events[0] ? relativeTime(events[0].date) : "—"} icon="schedule" tone="warning" />
      </div>

      <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] p-6">
        <ol className="relative border-l border-border-subtle ml-3 space-y-6">
          {events.map((ev, idx) => (
            <li key={idx} className="ml-6">
              <span className={`absolute -left-2 flex items-center justify-center w-5 h-5 rounded-full ring-4 ring-white ${toneBg(ev.type)}`}>
                <span className="material-symbols-outlined text-[12px] text-white">{toneIcon(ev.type)}</span>
              </span>
              <div className="flex items-center gap-2 mb-1">
                <time className="font-label-md text-label-md text-text-primary">{formatDate(ev.date)}</time>
                <span className="font-caption text-caption text-text-secondary">· {relativeTime(ev.date)}</span>
              </div>
              <h3 className="font-label-md text-label-md text-text-primary">{ev.title}</h3>
              {ev.meta && <p className="text-body-md text-text-secondary mt-1">{ev.meta}</p>}
            </li>
          ))}
          {events.length === 0 && (
            <li className="ml-6 text-text-secondary">No timeline events for this asset yet.</li>
          )}
        </ol>
      </div>
    </div>
  );
}

function Summary({ label, value, icon, tone = "primary" }: { label: string; value: string; icon: string; tone?: "primary"|"info"|"warning" }) {
  const colors = {
    primary: "bg-primary-fixed/30 text-primary",
    info: "bg-info/10 text-info",
    warning: "bg-warning/10 text-warning"
  } as const;
  return (
    <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] p-4 flex justify-between items-start">
      <div>
        <p className="font-label-md text-label-md text-text-secondary">{label}</p>
        <h3 className="font-headline-lg text-headline-lg text-text-primary mt-1">{value}</h3>
      </div>
      <div className={`p-2 rounded-lg ${colors[tone]}`}>
        <span className="material-symbols-outlined">{icon}</span>
      </div>
    </div>
  );
}

function toneBg(t: string) {
  switch (t) {
    case "wo-completed": return "bg-success";
    case "wo-created": return "bg-info";
    case "inspection": return "bg-warning";
    case "install": return "bg-primary";
    case "warranty": return "bg-error";
    default: return "bg-secondary";
  }
}
function toneIcon(t: string) {
  switch (t) {
    case "wo-completed": return "check";
    case "wo-created": return "assignment";
    case "inspection": return "visibility";
    case "install": return "build_circle";
    case "warranty": return "verified_user";
    default: return "event";
  }
}