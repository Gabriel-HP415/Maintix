export function Spinner({ className = "h-6 w-6", label }: { className?: string; label?: string }) {
  return (
    <div className={("inline-flex items-center gap-2 " + className)} role="status">
      <span className="material-symbols-outlined text-primary-container animate-spin">progress_activity</span>
      {label && <span className="font-caption text-caption text-text-secondary">{label}</span>}
    </div>
  );
}

export function FullPageSpinner() {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-background">
      <Spinner className="h-10 w-10" />
    </div>
  );
}
