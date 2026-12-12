import { useCallback, useEffect, useState } from "react";
import { getToken } from "./session";

// When the API server also serves the site it adds this tag, and requests stay on one origin.
const sameOrigin = document.querySelector('meta[name="api-base"]');
// Built in because some hosts build without reading .env.production.
const defaultApi = process.env.NODE_ENV === "production" ? "https://aalekha.onrender.com" : "http://localhost:3001";
export const API_URL = sameOrigin ? "" : (process.env.REACT_APP_API_URL || defaultApi).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields: Record<string, string> = {}) {
    super(message);
  }
}

type Options = { method?: string; body?: unknown; auth?: boolean; signal?: AbortSignal; keepalive?: boolean };

const send = async (path: string, { method = "GET", body, auth, signal, keepalive }: Options) => {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) headers.Authorization = `Bearer ${await getToken()}`;
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      signal,
      keepalive,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, "We couldn't reach the server. Check your connection and try again.");
  }
  if (response.ok) return response;
  const details = await response.json().catch(() => null);
  const fallback =
    response.status === 429 ? "That's a lot of requests. Wait a few minutes and try again." : "Something went wrong. Please try again.";
  throw new ApiError(response.status, details?.message || fallback, details?.fields);
};

export const api = async <T = void>(path: string, options: Options = {}): Promise<T> => {
  const response = await send(path, options);
  return (response.status === 204 ? undefined : await response.json()) as T;
};

export const apiFile = async (path: string) => (await send(path, { auth: true })).blob();

// Last response per path, shown at once on return visits while a fresh copy loads.
const cache = new Map<string, unknown>();
export const clearCache = () => cache.clear();

type State = { path: string | null; data?: unknown; error?: ApiError };

export function useApi<T>(path: string | null, { auth = false } = {}) {
  const [state, setState] = useState<State>({ path: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return undefined;
    const controller = new AbortController();
    api<T>(path, { auth, signal: controller.signal })
      .then((data) => {
        cache.set(path, data);
        setState({ path, data });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ path, error: error instanceof ApiError ? error : new ApiError(0, "Something went wrong. Please try again.") });
      });
    return () => controller.abort();
  }, [path, auth, attempt]);

  const reload = useCallback(() => {
    setState({ path: null });
    setAttempt((count) => count + 1);
  }, []);

  const current = state.path === path ? state : undefined;
  const cached = path ? cache.get(path) : undefined;
  const error = current?.error;
  // A failed refresh shouldn't hide content the reader already has, unless it is really gone.
  const data = (current?.data ?? (error && error.status >= 400 ? undefined : cached)) as T | undefined;
  return { data, error: data ? undefined : error, loading: Boolean(path) && !data && !error, reload };
}
