import { AppError, type AppErrorCode } from "@/lib/supabase/errors";
import { getSupabase } from "@/lib/supabase/browser";

/**
 * Transporte HTTP para las operaciones que no pueden ir por PostgREST desde el
 * navegador: lecturas públicas sin sesión (RLS no da grants a `anon`) y proxies a
 * servicios con token (RENIEC).
 *
 * Los endpoints mantienen el sobre `{ status, response }` que devolvían los procedures
 * de tRPC, así que los componentes siguen leyendo `data.response`.
 */
const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? "/api";

/** Sobre que devuelven los endpoints HTTP: el mismo que devolvían los procedures. */
export type ApiOk<T> = { status: "success"; response: T };

type ErrorBody = { code?: AppErrorCode; message?: string };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      accept: "application/json",
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  const body = (await response.json().catch(() => null)) as
    | T
    | ErrorBody
    | null;

  if (!response.ok) {
    const error = body as ErrorBody | null;
    throw new AppError(
      error?.code ?? "UNKNOWN",
      error?.message ?? "Ocurrió un error inesperado."
    );
  }

  return body as T;
}

export function apiGet<T>(path: string, params?: Record<string, string>) {
  const query = params ? `?${new URLSearchParams(params).toString()}` : "";
  return request<T>(`${path}${query}`);
}

export function apiPost<T>(path: string, body: unknown) {
  return request<T>(path, { method: "POST", body: JSON.stringify(body) });
}

/**
 * Operaciones con `auth.admin` (service role) en la Edge Function `admin`.
 *
 * Mandan el JWT de la sesión: la función verifica quién llama y, para las acciones de
 * administración, que su rol sea `ADMIN`. El service role nunca sale de Supabase.
 */
const ADMIN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin`;

export async function apiAdmin<T>(
  action: string,
  payload?: unknown
): Promise<T> {
  const {
    data: { session },
  } = await getSupabase().auth.getSession();

  const response = await fetch(ADMIN_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
    body: JSON.stringify({ action, payload }),
  });

  const body = (await response.json().catch(() => null)) as
    | { response?: T }
    | ErrorBody
    | null;

  if (!response.ok) {
    const error = body as ErrorBody | null;
    throw new AppError(
      error?.code ?? "UNKNOWN",
      error?.message ?? "Ocurrió un error inesperado."
    );
  }

  return (body as { response: T } | null)?.response as T;
}
