import type { Env } from "../index";

async function digest(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

async function attemptKey(request: Request, scope: string): Promise<string> {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  return digest(scope + ":" + ip);
}

export async function isRateLimited(request: Request, env: Env, scope: string, limit: number, windowMs = 15 * 60 * 1000): Promise<boolean> {
  const key = await attemptKey(request, scope);
  const since = new Date(Date.now() - windowMs).toISOString();
  const row = await env.DB.prepare("SELECT COUNT(*) AS total FROM auth_attempts WHERE key_hash=? AND created_at>?")
    .bind(key, since).first<{ total: number }>();
  await env.DB.prepare("DELETE FROM auth_attempts WHERE created_at<?")
    .bind(new Date(Date.now() - 86400000).toISOString()).run();
  return (row?.total || 0) >= limit;
}

export async function recordFailedAttempt(request: Request, env: Env, scope: string): Promise<void> {
  const key = await attemptKey(request, scope);
  await env.DB.prepare("INSERT INTO auth_attempts(id,key_hash) VALUES(?,?)")
    .bind(crypto.randomUUID(), key).run();
}
