export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open, title, description, confirmLabel = "Confirm", cancelLabel = "Cancel",
  destructive = false, isLoading = false, onConfirm, onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={onCancel}>
      <div className="bg-white rounded-xl shadow-[0px_20px_50px_rgba(0,0,0,0.15)] w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="p-5 border-b border-border-subtle">
          <h3 className="font-headline-sm text-headline-sm">{title}</h3>
          {description && <p className="mt-2 font-body-md text-body-md text-text-secondary">{description}</p>}
        </div>
        <div className="p-4 flex justify-end gap-2">
          <button onClick={onCancel} disabled={isLoading} className="px-4 py-2 border border-border-subtle rounded-lg hover:bg-surface-container-low font-button text-button">{cancelLabel}</button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 rounded-lg font-button text-button text-white inline-flex items-center gap-2 disabled:opacity-60 ${
              destructive ? "bg-error hover:bg-error/90" : "bg-primary-container hover:bg-primary-hover"
            }`}
          >
            {isLoading && <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span>}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
