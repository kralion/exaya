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

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { accept: "application/json" },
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

/**
 * Operaciones autenticadas del mismo origen (`/api/*`).
 *
 * Mandan el JWT de la sesión: la función verifica quién llama, filtra por su
 * `tenant_id` y habla con los servicios externos por él. Por eso las credenciales
 * de facturación (ruta y token de Nubefact) nunca pasan por aquí.
 */
export async function apiAuth<T>(
  method: "GET" | "PUT" | "POST",
  path: string,
  body?: unknown
): Promise<T> {
  const {
    data: { session },
  } = await getSupabase().auth.getSession();

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      accept: "application/json",
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  const respuesta = (await response.json().catch(() => null)) as
    | T
    | ErrorBody
    | null;

  if (!response.ok) {
    const error = respuesta as ErrorBody | null;
    throw new AppError(
      error?.code ?? "UNKNOWN",
      error?.message ?? "Ocurrió un error inesperado."
    );
  }

  return respuesta as T;
}
