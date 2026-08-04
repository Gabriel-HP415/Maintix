import { useEffect, useState } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

export type ToastKind = "info" | "success" | "warn" | "error";

export interface ToastMessage {
  id: number;
  kind: ToastKind;
  title: string;
  description?: string;
}

let push: ((msg: Omit<ToastMessage, "id">) => void) | null = null;
let id = 0;
export function pushToast(msg: Omit<ToastMessage, "id">) { push?.(msg); }

export function ToastHost() {
  const [items, setItems] = useState<ToastMessage[]>([]);
  useEffect(() => {
    push = (msg) => {
      const next = { ...msg, id: ++id };
      setItems((p) => [...p, next]);
      setTimeout(() => setItems((p) => p.filter((x) => x.id !== next.id)), 5000);
    };
    return () => { push = null; };
  }, []);
  return (
    <div className="fixed bottom-4 right-4 z-[100] space-y-2 w-80">
      {items.map((t) => (
        <div key={t.id} className={cn(
          "rounded-lg border p-3 shadow-lg animate-fadeIn",
          t.kind === "success" && "bg-success/10 border-success/30 text-success",
          t.kind === "error" && "bg-error/10 border-error/30 text-error",
          t.kind === "warn" && "bg-warning/10 border-warning/30 text-warning",
          t.kind === "info" && "bg-info/10 border-info/30 text-info",
        )}>
          <div className="font-label-md text-label-md">{t.title}</div>
          {t.description && <div className="font-caption text-caption mt-1 opacity-90">{t.description}</div>}
        </div>
      ))}
    </div>
  );
}

/**
 * Tiny helper used by every feature page to map an {@link ApiError} (or any
 * thrown value) into a sensible toast + structured field-error map.
 */
export function apiErrorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.fieldErrors) {
      return Object.entries(e.fieldErrors)
        .map(([k, v]) => `${k}: ${v.join(", ")}`)
        .join("\n") || e.message;
    }
    return e.message;
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

export function useApiMutation<TData, TVars>(
  fn: (vars: TVars) => Promise<TData>,
  opts?: {
    success?: (data: TData, vars: TVars) => void;
    errorTitle?: string;
    successTitle?: string;
    invalidate?: string[][];
  }
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data, vars) => {
      pushToast({ kind: "success", title: opts?.successTitle ?? "Saved" });
      opts?.success?.(data, vars);
      opts?.invalidate?.forEach((k) => qc.invalidateQueries({ queryKey: k }));
    },
    onError: (e: unknown) => {
      pushToast({
        kind: "error",
        title: opts?.errorTitle ?? "Could not save",
        description: apiErrorMessage(e),
      });
    },
  });
}

/**
 * Re-export of the shared api client to keep import symmetry.
 */
export { api };
