import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Tone = "primary" | "info" | "success" | "warning" | "error" | "neutral";

const TONE_MAP: Record<Tone, string> = {
  primary: "bg-primary-fixed/30 text-primary",
  info: "bg-info/10 text-info",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  error: "bg-error/10 text-error",
  neutral: "bg-surface-container text-secondary",
};

export function StatusChip({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex px-2 py-0.5 rounded-full font-caption text-caption", TONE_MAP[tone], className)}>
      {children}
    </span>
  );
}

export const TONE = {
  running: "success",
  done: "success",
  completed: "success",
  active: "success",
  maintenance: "warning",
  in_progress: "warning",
  review: "primary",
  scheduled: "info",
  backlog: "neutral",
  cancelled: "neutral",
  inactive: "neutral",
  broken: "error",
  critical: "error",
  overdue: "error",
} as const satisfies Record<string, Tone>;

export function StatusChipFor({ value }: { value: string }) {
  const tone = (TONE as any)[value.toLowerCase()] ?? "neutral";
  return <StatusChip tone={tone}>{value.replace(/_/g, " ")}</StatusChip>;
}

export function PriorityChip({ priority }: { priority: string }) {
  const tone: Tone =
    priority === "CRITICAL" ? "error" :
    priority === "HIGH" ? "warning" :
    priority === "MEDIUM" ? "info" :
    priority === "LOW" ? "neutral" : "neutral";
  return <StatusChip tone={tone}>{priority}</StatusChip>;
}

export function KpiCard({
  label, value, icon, tone = "primary", hint,
}: { label: string; value: ReactNode; icon: string; tone?: Tone; hint?: ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-border-subtle p-4 shadow-[0px_4px_12px_rgba(0,0,0,0.05)] hover:shadow-[0px_10px_25px_rgba(0,0,0,0.08)] transition-shadow">
      <div className="flex justify-between items-start">
        <div>
          <p className="font-label-md text-label-md text-text-secondary">{label}</p>
          <h3 className="font-headline-lg text-headline-lg text-text-primary mt-1">{value}</h3>
        </div>
        <div className={cn("p-2 rounded-lg", TONE_MAP[tone])}>
          <span className="material-symbols-outlined">{icon}</span>
        </div>
      </div>
      {hint && <div className="mt-3">{hint}</div>}
    </div>
  );
}
