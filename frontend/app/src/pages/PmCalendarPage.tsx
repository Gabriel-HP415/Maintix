import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PmScheduleDto } from "@/types";
import { formatDate } from "@/lib/utils";

function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function endOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth() + 1, 0); }

export default function PmCalendarPage() {
  const [cursor, setCursor] = useState(new Date());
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

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary">Preventive Maintenance Calendar</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">Plan and track scheduled PM activities across your equipment fleet.</p>
        </div>
        <div className="flex gap-2 items-center">
          <button
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            className="p-2 border border-border-subtle rounded-lg hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined">chevron_left</span>
          </button>
          <span className="font-label-md text-label-md px-3">{monthName}</span>
          <button
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            className="p-2 border border-border-subtle rounded-lg hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
          <button
            onClick={() => setCursor(new Date())}
            className="ml-2 px-3 py-2 border border-border-subtle rounded-lg text-body-md hover:bg-surface-container-low"
          >
            Today
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-stack-md mb-stack-lg">
        <SummaryCard label="Due This Week" value={upcoming.data?.dueThisWeek ?? 0} icon="schedule" tone="info" />
        <SummaryCard label="Due This Month" value={upcoming.data?.dueThisMonth ?? 0} icon="event" tone="primary" />
        <SummaryCard label="Overdue" value={upcoming.data?.overdue ?? 0} icon="warning" tone="error" />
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
                      <div key={p.id} className="px-1.5 py-0.5 rounded text-caption bg-primary-fixed/30 text-primary truncate">
                        {p.title}
                      </div>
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
        <div className="p-4 border-b border-border-subtle">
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
            </tr>
          </thead>
          <tbody>
            {(pms.data ?? []).map((p) => (
              <tr key={p.id} className="border-t border-border-subtle hover:bg-surface-container-low/50">
                <td className="p-3 font-label-md">{p.title}</td>
                <td className="p-3 text-text-secondary">{p.equipmentAssetTag}</td>
                <td className="p-3">{p.frequency}</td>
                <td className="p-3">{formatDate(p.nextDueAt)}</td>
                <td className="p-3 text-text-secondary">{formatDate(p.lastDoneAt)}</td>
                <td className="p-3">{p.assigneeName || "—"}</td>
              </tr>
            ))}
            {(!pms.data || pms.data.length === 0) && (
              <tr><td colSpan={6} className="p-6 text-center text-text-secondary">No PMs scheduled in this period.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, icon, tone }: { label: string; value: number; icon: string; tone: "primary"|"info"|"error" }) {
  const map = {
    primary: "bg-primary-fixed/30 text-primary",
    info: "bg-info/10 text-info",
    error: "bg-error/10 text-error"
  } as const;
  return (
    <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] p-4 flex justify-between items-start">
      <div>
        <p className="font-label-md text-label-md text-text-secondary">{label}</p>
        <h3 className="font-headline-lg text-headline-lg text-text-primary mt-1">{value}</h3>
      </div>
      <div className={`p-2 rounded-lg ${map[tone]}`}>
        <span className="material-symbols-outlined">{icon}</span>
      </div>
    </div>
  );
}