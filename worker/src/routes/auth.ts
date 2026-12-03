import type { Env } from "../index";

type PublicUser = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: "customer" | "merchant";
  status: "active" | "pending" | "suspended";
  createdAt: string;
};
const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
const fail = (status: number, code: string, message: string) => json({ error: { code, message } }, status);
function cookieValue(request: Request, name: string) {
  return request.headers.get("Cookie")?.split(";").map(x => x.trim()).find(x => x.startsWith(name + "="))?.slice(name.length + 1) || null;
}
async function digest(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function publicUser(row: any): PublicUser {
  return { id: row.id, fullName: row.full_name, email: row.email, phone: row.phone, role: row.role, status: row.status, createdAt: row.created_at };
}
export function matchesAuthRoute(pathname: string, method: string): boolean {
  return (pathname === "/api/auth/me" && method === "GET")
    || (["/api/auth/logout", "/api/auth/register", "/api/auth/login", "/api/auth/forgot-password"].includes(pathname) && method === "POST");
}

/** Marketplace identity endpoints. Administrator identities are handled separately in admin-auth.ts. */
export async function handleAuthRoute(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!matchesAuthRoute(url.pathname, request.method)) return null;
  if (!env?.DB || typeof env.DB.prepare !== "function") return fail(503, "DATABASE_NOT_CONFIGURED", "Account storage is unavailable.");

  if (url.pathname === "/api/auth/register") {
    return fail(403, "REGISTRATION_DISABLED", "Public account registration is currently disabled.");
  }
  if (url.pathname === "/api/auth/login") {
    return fail(403, "ADMIN_AUTH_REQUIRED", "Use the configured administrator access page for administrator sign-in.");
  }
  if (url.pathname === "/api/auth/forgot-password") {
    return fail(503, "RECOVERY_NOT_CONFIGURED", "Password recovery is not configured yet.");
  }

  if (url.pathname === "/api/auth/me") {
    const token = cookieValue(request, "ph_session");
    if (!token) return json({ data: { user: null } });
    const row = await env.DB.prepare(
      "SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.status='active' AND u.role IN ('customer','merchant')"
    ).bind(await digest(token), new Date().toISOString()).first<any>();
    return json({ data: { user: row ? publicUser(row) : null } });
  }

  if (url.pathname === "/api/auth/logout") {
    const token = cookieValue(request, "ph_session");
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();
    return json({ data: { success: true } }, 200, { "Set-Cookie": "ph_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0" });
  }
  return null;
}
