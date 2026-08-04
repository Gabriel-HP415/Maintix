import { useQueryClient, useMutation } from "@tanstack/react-query";
import { ApiError, apiErrorMessage, api } from "@/lib/api";
import { pushToast } from "@/components";

export interface UseApiMutationOptions<TData, TVars> {
  successTitle?: string;
  errorTitle?: string;
  invalidate?: string[][];
  onSuccess?: (data: TData, vars: TVars) => void;
  onError?: (err: ApiError, vars: TVars) => void;
}

/**
 * Single canonical mutation hook used by every feature page. Surfaces the
 * validation toast, runs client-supplied callbacks, invalidates the supplied
 * react-query key space, and re-throws the error so callers can navigate.
 */
export function useApiMutation<TData, TVars>(
  fn: (vars: TVars) => Promise<TData>,
  opts: UseApiMutationOptions<TData, TVars> = {}
) {
  const qc = useQueryClient();
  return useMutation<TData, ApiError, TVars>({
    mutationFn: fn,
    onSuccess: (data, vars) => {
      pushToast({ kind: "success", title: opts.successTitle ?? "Saved" });
      opts.invalidate?.forEach((k) => qc.invalidateQueries({ queryKey: k }));
      opts.onSuccess?.(data, vars);
    },
    onError: (err, vars) => {
      pushToast({
        kind: "error",
        title: opts.errorTitle ?? "Could not save",
        description: apiErrorMessage(err),
      });
      opts.onError?.(err, vars);
    },
  });
}

export { api, ApiError, apiErrorMessage };
