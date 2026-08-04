import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(d: string | Date | null | undefined) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(d: string | Date | null | undefined) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function relativeTime(d: string | Date | null | undefined) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function statusChipClass(status: string) {
  switch (status) {
    case "RUNNING": case "DONE": case "COMPLETED": return "bg-success/10 text-success";
    case "MAINTENANCE": case "IN_PROGRESS": case "REVIEW": case "SCHEDULED": return "bg-warning/10 text-warning";
    case "BROKEN": case "CRITICAL": case "OVERDUE": return "bg-error/10 text-error";
    case "INACTIVE": case "CANCELLED": case "BACKLOG": return "bg-surface-container text-secondary";
    default: return "bg-surface-container text-secondary";
  }
}

export function priorityChipClass(p: string) {
  switch (p) {
    case "CRITICAL": return "bg-error/10 text-error";
    case "HIGH": return "bg-warning/10 text-warning";
    case "MEDIUM": return "bg-info/10 text-info";
    case "LOW": return "bg-surface-container text-secondary";
    default: return "bg-surface-container text-secondary";
  }
}