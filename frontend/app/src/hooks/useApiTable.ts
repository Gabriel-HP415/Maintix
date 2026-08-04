import { useMemo, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { getPage, PageResponse } from "@/lib/api";

export interface TableFilter {
  key: string;
  value: string | number | boolean | undefined | null;
}

export interface UseApiTableArgs<F extends Record<string, unknown> = Record<string, unknown>> {
  /** API endpoint relative to baseURL, e.g. "/equipment". Must accept page/size/sort/q + extra filters. */
  endpoint: string;
  /** Additional filter params merged into the request alongside page/size/sort/q. */
  filters?: F;
  /** Optional debounce ms for the q input — prevents hammering the API on every keystroke. */
  searchDebounceMs?: number;
  /** Initial page size. */
  initialSize?: number;
}

export interface UseApiTableResult<T> {
  q: string;
  setQ: (v: string) => void;
  page: number;
  setPage: (n: number) => void;
  size: number;
  setSize: (n: number) => void;
  sort: string;
  setSort: (s: string) => void;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  data: PageResponse<T> | undefined;
  rows: T[];
  total: number;
  totalPages: number;
  refresh: () => void;
}

/**
 * Single canonical hook used by every list-style page. Owns:
 *  - debounced search text
 *  - page / size
 *  - sort=field,asc string (multi-field with ;)
 *  - automatic transmission of filter params
 *  - React Query cache key generation (includes all params)
 *  - loading / fetching / error flags
 */
export function useApiTable<T, F extends Record<string, unknown> = Record<string, unknown>>(
  args: UseApiTableArgs<F>
): UseApiTableResult<T> {
  const [q, setQRaw] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(args.initialSize ?? 20);
  const [sort, setSort] = useState<string>("");

  // debounce updates to q
  // (kept simple so we don't need a useEffect-based delay library)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const setQ = useCallback((v: string) => {
    setQRaw(v);
    setPage(0);
    const delay = args.searchDebounceMs ?? 300;
    (setQ as any).__timer && clearTimeout((setQ as any).__timer);
    (setQ as any).__timer = setTimeout(() => setQDebounced(v), delay);
  }, [args.searchDebounceMs]);

  const params = useMemo(() => {
    const out: Record<string, unknown> = { page, size, q: qDebounced };
    if (sort) out.sort = sort;
    if (args.filters) {
      for (const [k, v] of Object.entries(args.filters)) {
        if (v === undefined || v === null || v === "") continue;
        out[k] = v;
      }
    }
    return out;
  }, [page, size, qDebounced, sort, args.filters]);

  const queryKey = [args.endpoint, params];

  const query = useQuery({
    queryKey,
    queryFn: async () => getPage<T>(args.endpoint, params),
    placeholderData: (prev) => prev,
  });

  return {
    q, setQ, page, setPage, size, setSize, sort, setSort,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    data: query.data,
    rows: query.data?.content ?? [],
    total: query.data?.totalElements ?? 0,
    totalPages: query.data?.totalPages ?? 0,
    refresh: () => query.refetch(),
  };
}

/**
 * Helper used inside tables to flip a sort column.
 * Convention:  sort string is "field,asc" or "field,desc"; multi-sort with ";" separator.
 */
export function toggleSort(current: string, field: string): string {
  const parts = current ? current.split(";") : [];
  const me = parts.find((p) => p.split(",")[0] === field);
  if (!me) {
    return current ? `${current};${field},asc` : `${field},asc`;
  }
  const dir = me.split(",")[1];
  const without = parts.filter((p) => p !== me);
  return without.join(";") + (without.length ? ";" : "") + `${field},${dir === "asc" ? "desc" : "asc"}`;
}
