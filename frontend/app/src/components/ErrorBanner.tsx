import { ApiError } from "@/lib/api";
import { apiErrorMessage } from "./Toast";

export function ErrorBanner({ error, onRetry, title = "Couldn't load this view" }: {
  error: unknown;
  title?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="bg-error/10 border border-error/30 text-error rounded-xl p-4">
      <div className="font-label-md text-label-md">{title}</div>
      <p className="font-caption text-caption mt-1 whitespace-pre-line">{apiErrorMessage(error)}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-2 text-error underline font-label-md text-label-md">
          Retry
        </button>
      )}
      {error instanceof ApiError && (
        <p className="font-caption text-caption mt-2">HTTP {error.status}</p>
      )}
    </div>
  );
}
