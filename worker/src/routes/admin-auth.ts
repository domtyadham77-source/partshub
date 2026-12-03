import type { Env } from "../index";

const ITERATIONS = 310000;
const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
const fail = (status: number, code: string, message: string) => json({ error: { code, message } }, status);
function cookieValue(request: Request, name: string) {
  return request.headers.get("Cookie")?.split(";").map(x => x.trim()).find(x => x.startsWith(name + "="))?.slice(name.length + 1) || null;
}
function hex(bytes: ArrayBuffer) { return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join(""); }
function randomToken(bytes = 32) {
  const data = new Uint8Array(bytes); crypto.getRandomValues(data);
  return [...data].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function digest(value: string) { return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))); }
async function passwordHash(password: string, salt: string, iterations = ITERATIONS) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: Uint8Array.from(salt.match(/.{2}/g)!.map(x => parseInt(x, 16))),
    iterations,
    hash: "SHA-256",
  }, key, 256);
  return hex(bits);
}
async function constantTimeMatch(left: string, right: string) {
  const [a, b] = await Promise.all([digest(left), digest(right)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function validStrongPassword(value: string) {
  return value.length >= 14 && value.length <= 128
    && /[a-z]/.test(value) && /[A-Z]/.test(value)
    && /[0-9]/.test(value) && /[^A-Za-z0-9]/.test(value);
}
function cookie(token: string, maxAge: number) {
  return `ph_admin_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}
function clearCookie() { return "ph_admin_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"; }
async function permissionsFor(env: Env, id: string): Promise<string[]> {
  const result = await env.DB.prepare("SELECT permission_key FROM admin_account_permissions WHERE admin_account_id=? ORDER BY permission_key").bind(id).all<{ permission_key: string }>();
  return (result.results || []).map(row => row.permission_key);
}
async function publicAccount(env: Env, row: any) {
  return {
    id: row.id,
    fullName: row.full_name,
    username: row.username,
    email: row.username,
    phone: null,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
    permissions: row.role === "super_admin" ? ["*"] : await permissionsFor(env, row.id),
  };
}
async function allowAttempt(request: Request, env: Env, scope: string, limit = 8) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const key = await digest(scope + ":" + ip);
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const row = await env.DB.prepare("SELECT COUNT(*) AS total FROM auth_attempts WHERE key_hash=? AND created_at>?").bind(key, since).first<{ total: number }>();
  await env.DB.prepare("INSERT INTO auth_attempts(id,key_hash) VALUES(?,?)").bind(crypto.randomUUID(), key).run();
  await env.DB.prepare("DELETE FROM auth_attempts WHERE created_at<?").bind(new Date(Date.now() - 86400000).toISOString()).run();
  return (row?.total || 0) < limit;
}
async function createSession(env: Env, accountId: string) {
  const token = randomToken();
  const days = Math.min(30, Math.max(1, Number(env.SESSION_TTL_DAYS) || 14));
  const expires = new Date(Date.now() + days * 86400000).toISOString();
  await env.DB.prepare("INSERT INTO admin_sessions(id,admin_account_id,token_hash,expires_at) VALUES(?,?,?,?)")
    .bind(crypto.randomUUID(), accountId, await digest(token), expires).run();
  return { token, expires };
}

export function matchesAdminAuthRoute(path: string, method: string) {
  return (path === "/api/auth/me" && method === "GET")
    || (["/api/auth/login", "/api/auth/logout", "/api/auth/admin/bootstrap"].includes(path) && method === "POST");
}

/** Separate staff/super-admin authentication. Marketplace users remain in users/sessions. */
export async function handleAdminAuthRoute(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!matchesAdminAuthRoute(url.pathname, request.method)) return null;

  if (!env?.DB || typeof env.DB.prepare !== "function") return fail(503, "DATABASE_NOT_CONFIGURED", "Administrator storage is unavailable.");

  if (url.pathname === "/api/auth/me") {
    const token = cookieValue(request, "ph_admin_session");
    if (!token) return null;
    const row = await env.DB.prepare(
      "SELECT a.* FROM admin_sessions s JOIN admin_accounts a ON a.id=s.admin_account_id WHERE s.token_hash=? AND s.expires_at>? AND a.status='active'"
    ).bind(await digest(token), new Date().toISOString()).first<any>();
    if (!row) return json({ data: { user: null } }, 200, { "Set-Cookie": clearCookie() });
    await env.DB.prepare("UPDATE admin_sessions SET last_seen_at=? WHERE token_hash=?").bind(new Date().toISOString(), await digest(token)).run();
    return json({ data: { user: await publicAccount(env, row) } });
  }

  if (url.pathname === "/api/auth/logout") {
    const token = cookieValue(request, "ph_admin_session");
    if (token) await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(await digest(token)).run();
    const userToken = cookieValue(request, "ph_session");
    if (userToken) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(userToken)).run();
    const response = json({ data: { success: true } }, 200, { "Set-Cookie": clearCookie() });
    const headers = new Headers(response.headers);
    headers.append("Set-Cookie", "ph_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0");
    return new Response(response.body, { status: response.status, headers });
  }

  let body: any;
  try { body = await request.json(); } catch { return fail(400, "INVALID_JSON", "Request body must be valid JSON."); }

  if (url.pathname === "/api/auth/admin/bootstrap") {
    const configuredToken = env.SUPER_ADMIN_BOOTSTRAP_TOKEN || "";
    const suppliedToken = typeof body.bootstrapToken === "string" ? body.bootstrapToken : "";
    if (configuredToken.length < 32 || !suppliedToken || !await constantTimeMatch(suppliedToken, configuredToken)) {
      return fail(404, "NOT_FOUND", "The requested setup operation is unavailable.");
    }
    if (!await allowAttempt(request, env, "super-admin-bootstrap", 5)) return fail(429, "RATE_LIMITED", "Too many setup attempts. Try again later.");
    const existing = await env.DB.prepare("SELECT id FROM admin_accounts WHERE role='super_admin' LIMIT 1").first<{ id: string }>();
    if (existing) return fail(409, "SUPER_ADMIN_ALREADY_CREATED", "The Super Admin account has already been initialized.");
    const username = String(body.username || "").trim();
    const fullName = String(body.fullName || "").trim();
    const password = typeof body.password === "string" ? body.password : "";
    if (!/^[A-Za-z0-9._-]{3,40}$/.test(username) || fullName.length < 2 || fullName.length > 100 || !validStrongPassword(password)) {
      return fail(422, "INVALID_BOOTSTRAP_DETAILS", "Enter a valid username, full name, and a strong password of at least 14 characters with upper/lowercase letters, a number, and a symbol.");
    }
    const salt = randomToken(16);
    const hash = await passwordHash(password, salt);
    try {
      await env.DB.prepare("INSERT INTO admin_accounts(id,username,full_name,role,status,password_hash,password_salt,password_iterations) VALUES('SUPER_ADMIN_0001',?,?,'super_admin','active',?,?,?)")
        .bind(username, fullName, hash, salt, ITERATIONS).run();
    } catch {
      return fail(409, "SUPER_ADMIN_SETUP_CONFLICT", "The Super Admin could not be initialized. Check whether an administrator already exists.");
    }
    return json({ data: { success: true, accountId: "SUPER_ADMIN_0001" } }, 201);
  }

  if (!await allowAttempt(request, env, "admin-account-login", 8)) return fail(429, "RATE_LIMITED", "Too many sign-in attempts. Try again in 15 minutes.");
  const username = String(body.username || "").trim();
  const password = typeof body.password === "string" ? body.password : "";
  if (!username || !password || username.length > 40 || password.length > 128) return fail(401, "INVALID_CREDENTIALS", "The username or password is incorrect.");
  const row = await env.DB.prepare("SELECT * FROM admin_accounts WHERE username=? COLLATE NOCASE").bind(username).first<any>();
  if (!row) {
    const initialized = await env.DB.prepare("SELECT id FROM admin_accounts WHERE role='super_admin' LIMIT 1").first<{id:string}>();
    if (!initialized) return fail(503, "SUPER_ADMIN_NOT_INITIALIZED", "The Super Admin account has not been initialized yet.");
    return fail(401, "INVALID_CREDENTIALS", "The username or password is incorrect.");
  }
  if (row.status !== "active") return fail(401, "INVALID_CREDENTIALS", "The username or password is incorrect.");
  const iterations = Number(row.password_iterations) || ITERATIONS;
  const validHash = /^[a-f0-9]{32}$/i.test(String(row.password_salt || ""))
    && /^[a-f0-9]{64}$/i.test(String(row.password_hash || ""))
    && Number.isInteger(iterations) && iterations >= 100000 && iterations <= ITERATIONS;
  if (!validHash || !await constantTimeMatch(await passwordHash(password, row.password_salt, iterations), row.password_hash)) {
    return fail(401, "INVALID_CREDENTIALS", "The username or password is incorrect.");
  }
  const session = await createSession(env, row.id);
  await env.DB.prepare("UPDATE admin_accounts SET last_login_at=?,updated_at=? WHERE id=?")
    .bind(new Date().toISOString(), new Date().toISOString(), row.id).run();
  const maxAge = Math.floor((new Date(session.expires).getTime() - Date.now()) / 1000);
  return json({ data: { user: await publicAccount(env, row) } }, 200, { "Set-Cookie": cookie(session.token, maxAge) });
}
