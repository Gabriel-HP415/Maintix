import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon = "inbox",
  title,
  description,
  className,
  action,
}: {
  icon?: string;
  title: string;
  description?: string;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center py-10 px-4", className)}>
      <div className="w-12 h-12 rounded-full bg-surface-container-low text-text-secondary flex items-center justify-center mb-3">
        <span className="material-symbols-outlined">{icon}</span>
      </div>
      <h4 className="font-label-md text-label-md text-text-primary">{title}</h4>
      {description && <p className="font-caption text-caption text-text-secondary mt-1 max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
