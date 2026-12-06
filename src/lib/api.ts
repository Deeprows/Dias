const API_BASE = String(import.meta.env.VITE_DIAS_API_URL || "").replace(/\/$/, "");

export const diasApiUrl = (path: string) => `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;

export class DiasApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = "DiasApiError";
    this.status = status;
  }
}

export async function diasApi<T = any>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");
  const response = await fetch(diasApiUrl(path), {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json().catch(() => ({}))
    : {};
  if (!response.ok) {
    throw new DiasApiError(
      typeof payload?.error === "string" ? payload.error : `Request failed (${response.status}).`,
      response.status,
    );
  }
  return payload as T;
}

export function subscribeByPolling<T>(
  load: () => Promise<T>,
  onChange: (value: T) => void,
  onError: (error: Error) => void,
  intervalMs = 5000,
) {
  let active = true;
  let busy = false;
  const refresh = async () => {
    if (!active || busy) return;
    busy = true;
    try {
      const value = await load();
      if (active) onChange(value);
    } catch (error) {
      if (active) onError(error instanceof Error ? error : new Error("Unable to load Dias data."));
    } finally {
      busy = false;
    }
  };
  void refresh();
  const timer = window.setInterval(() => void refresh(), intervalMs);
  const onFocus = () => void refresh();
  window.addEventListener("focus", onFocus);
  return () => {
    active = false;
    window.clearInterval(timer);
    window.removeEventListener("focus", onFocus);
  };
}

export const jsonBody = (value: unknown) => JSON.stringify(value);

export type DiasUploadResult = { key: string; url?: string; private: boolean; contentType: string };

export async function uploadDiasFile(file: File, purpose: "listing" | "profile" | "verification" | "receipt"): Promise<DiasUploadResult> {
  const isPrivate = purpose === "verification" || purpose === "receipt";
  const form = new FormData();
  form.append("file", file, file.name);
  form.append("purpose", purpose);
  return diasApi<DiasUploadResult>(isPrivate ? "/api/uploads/private" : "/api/uploads/images", {
    method: "POST",
    body: form,
  });
}
