import axios, { AxiosError, AxiosRequestConfig } from "axios";

const baseURL = (import.meta.env.VITE_API_BASE_URL as string) || "/api";

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" }
});

let memoryAccessToken: string | null = null;
export function setAccessToken(t: string | null) { memoryAccessToken = t; }
export function getAccessToken() { return memoryAccessToken; }

api.interceptors.request.use((config) => {
  if (memoryAccessToken) {
    config.headers = config.headers || {};
    (config.headers as any).Authorization = `Bearer ${memoryAccessToken}`;
  }
  return config;
});

let refreshing: Promise<string | null> | null = null;
async function refreshAccessToken(): Promise<string | null> {
  try {
    const r = await axios.post(`${baseURL}/auth/refresh`, {}, { withCredentials: true });
    const token = r.data?.accessToken as string | undefined;
    if (token) { setAccessToken(token); return token; }
    return null;
  } catch { return null; }
}

export interface FieldErrorMap {
  [field: string]: string[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors?: FieldErrorMap;
  readonly raw: unknown;
  constructor(message: string, status: number, fieldErrors: FieldErrorMap | undefined, raw: unknown) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.raw = raw;
  }
}

function toApiError(e: AxiosError<any>): ApiError {
  const status = e.response?.status ?? 0;
  const body = e.response?.data;
  const message = body?.message || e.message || `Request failed (${status})`;
  return new ApiError(message, status, body?.fieldErrors, body);
}

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const original = err.config as AxiosRequestConfig & { _retry?: boolean };
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      refreshing = refreshing || refreshAccessToken();
      const t = await refreshing;
      refreshing = null;
      if (t) {
        (original.headers as any) = { ...(original.headers || {}), Authorization: `Bearer ${t}` };
        return api(original);
      }
    }
    return Promise.reject(toApiError(err));
  }
);

export interface PageResponse<T> {
  content: T[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
  summary?: Record<string, unknown>;
}

/** Type-safe helper: GET an endpoint that returns {@link PageResponse}. */
export async function getPage<T>(path: string, params?: Record<string, unknown>): Promise<PageResponse<T>> {
  const r = await api.get<PageResponse<T>>(path, { params });
  return r.data;
}

/**
 * Pretty-print an unknown error into a single string suitable for a toast
 * description. Server-supplied field errors are flattened to "field: msg" lines.
 */
export function apiErrorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.fieldErrors) {
      const lines = Object.entries(e.fieldErrors)
        .map(([k, v]) => `${k}: ${v.join(", ")}`)
        .join("\n");
      if (lines) return lines;
    }
    return e.message || `HTTP ${e.status}`;
  }
  if (e instanceof Error) return e.message;
  if (typeof e === "string") return e;
  return "Unknown error";
}
