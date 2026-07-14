// Lightweight in-app diagnostics store for debugging auth/network issues.
// Captures sanitized entries only — never stores passwords or full emails.

export type DiagLevel = "info" | "warn" | "error";

export interface DiagEntry {
  id: string;
  ts: number;
  level: DiagLevel;
  scope: string; // e.g. "auth.signIn"
  message: string;
  meta?: Record<string, unknown>;
}

const STORAGE_KEY = "pawpal.diagnostics.v1";
const MAX_ENTRIES = 50;

type Listener = (entries: DiagEntry[]) => void;
const listeners = new Set<Listener>();

function load(): DiagEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function save(entries: DiagEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore quota errors
  }
}

let entries: DiagEntry[] = load();

export function getDiagnostics(): DiagEntry[] {
  return entries;
}

export function subscribeDiagnostics(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  save(entries);
  listeners.forEach((l) => l(entries));
}

/** Sanitize an email for logs: keep first char + domain, e.g. j***@example.com */
export function maskEmail(email?: string | null): string {
  if (!email) return "(none)";
  const [local, domain] = email.split("@");
  if (!domain) return "(malformed)";
  const head = local.slice(0, 1);
  return `${head}***@${domain}`;
}

const SENSITIVE_KEYS = /password|token|apikey|api_key|secret|authorization|cookie/i;

function sanitizeMeta(meta?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (SENSITIVE_KEYS.test(k)) {
      out[k] = "[redacted]";
      continue;
    }
    if (k.toLowerCase() === "email" && typeof v === "string") {
      out[k] = maskEmail(v);
      continue;
    }
    out[k] = v;
  }
  return out;
}

export function logDiagnostic(
  scope: string,
  message: string,
  opts: { level?: DiagLevel; meta?: Record<string, unknown> } = {}
) {
  const entry: DiagEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ts: Date.now(),
    level: opts.level ?? "info",
    scope,
    message,
    meta: sanitizeMeta(opts.meta),
  };
  entries = [entry, ...entries].slice(0, MAX_ENTRIES);
  emit();
}

export function clearDiagnostics() {
  entries = [];
  emit();
}

/** Describe an unknown error object into a plain, safe record. */
export function describeError(err: unknown): Record<string, unknown> {
  if (!err) return { value: String(err) };
  if (err instanceof Error) {
    const anyErr = err as any;
    return {
      name: err.name,
      message: err.message,
      status: anyErr.status ?? anyErr.statusCode,
      code: anyErr.code,
      cause: anyErr.cause ? String(anyErr.cause) : undefined,
    };
  }
  if (typeof err === "object") {
    try {
      return JSON.parse(JSON.stringify(err));
    } catch {
      return { value: String(err) };
    }
  }
  return { value: String(err) };
}

/** Probe the Supabase auth endpoint. Returns timing + status; never sends credentials. */
export async function probeSupabaseAuth(): Promise<Record<string, unknown>> {
  const url = (import.meta as any).env?.VITE_SUPABASE_URL as string | undefined;
  const key = (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
  if (!url) return { ok: false, error: "VITE_SUPABASE_URL missing" };
  const target = `${url.replace(/\/$/, "")}/auth/v1/health`;
  const started = performance.now();
  try {
    const res = await fetch(target, {
      method: "GET",
      headers: key ? { apikey: key } : {},
    });
    const durationMs = Math.round(performance.now() - started);
    let body: string | undefined;
    try {
      body = (await res.text()).slice(0, 200);
    } catch {
      // ignore
    }
    return {
      ok: res.ok,
      status: res.status,
      durationMs,
      endpoint: target,
      body,
    };
  } catch (err) {
    const durationMs = Math.round(performance.now() - started);
    return {
      ok: false,
      durationMs,
      endpoint: target,
      error: describeError(err),
    };
  }
}

export function getEnvSummary(): Record<string, unknown> {
  const url = (import.meta as any).env?.VITE_SUPABASE_URL as string | undefined;
  const key = (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
  return {
    origin: typeof window !== "undefined" ? window.location.origin : "(ssr)",
    href: typeof window !== "undefined" ? window.location.href : "(ssr)",
    online: typeof navigator !== "undefined" ? navigator.onLine : undefined,
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent : undefined,
    language: typeof navigator !== "undefined" ? navigator.language : undefined,
    supabaseHost: url ? new URL(url).host : "(missing)",
    publishableKeyPrefix: key ? `${key.slice(0, 8)}…(${key.length} chars)` : "(missing)",
    mode: (import.meta as any).env?.MODE,
    prod: (import.meta as any).env?.PROD,
  };
}
