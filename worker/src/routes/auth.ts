import type { Env } from "../index";

const PASSWORD_ITERATIONS = 310000;
type PublicUser = {
  id: string; fullName: string; email: string; phone: string | null;
  role: "customer" | "merchant"; status: "active" | "pending" | "suspended"; createdAt: string;
};
const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
const fail = (status: number, code: string, message: string) => json({ error: { code, message } }, status);
function cookieValue(request: Request, name: string) {
  return request.headers.get("Cookie")?.split(";").map(x => x.trim()).find(x => x.startsWith(name + "="))?.slice(name.length + 1) || null;
}
function hex(bytes: ArrayBuffer) { return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join(""); }
function randomToken(bytes = 32) { const data = new Uint8Array(bytes); crypto.getRandomValues(data); return [...data].map(b => b.toString(16).padStart(2, "0")).join(""); }
async function digest(value: string) { return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))); }
async function passwordHash(password: string, salt: string, iterations = PASSWORD_ITERATIONS) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: Uint8Array.from(salt.match(/.{2}/g)!.map(x => parseInt(x, 16))), iterations, hash: "SHA-256" }, key, 256);
  return hex(bits);
}
async function safeEqual(left: string, right: string) {
  const [a, b] = await Promise.all([digest(left), digest(right)]);
  let difference = 0; for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}
function validEmail(value: string) { return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value) && value.length <= 254; }
function publicUser(row: any): PublicUser {
  return { id: row.id, fullName: row.full_name, email: row.email, phone: row.phone, role: row.role, status: row.status, createdAt: row.created_at };
}
function sessionCookie(token: string, maxAge: number) { return `ph_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`; }
function clearCookie() { return "ph_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"; }
async function allowAuthAttempt(request: Request, env: Env, scope: string, limit: number) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown", key = await digest(scope + ":" + ip);
  const since = new Date(Date.now() - 900000).toISOString();
  const row = await env.DB.prepare("SELECT COUNT(*) AS total FROM auth_attempts WHERE key_hash=? AND created_at>?").bind(key, since).first<{ total: number }>();
  if ((row?.total || 0) >= limit) return false;
  await env.DB.prepare("INSERT INTO auth_attempts(id,key_hash) VALUES(?,?)").bind(crypto.randomUUID(), key).run();
  await env.DB.prepare("DELETE FROM auth_attempts WHERE created_at<?").bind(new Date(Date.now() - 86400000).toISOString()).run();
  return true;
}
async function createSessionStatement(userId: string, env: Env) {
  const token = randomToken(), days = Math.min(30, Math.max(1, Number(env.SESSION_TTL_DAYS) || 14));
  const expires = new Date(Date.now() + days * 86400000).toISOString();
  return { token, expires, statement: env.DB.prepare("INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES(?,?,?,?)").bind(crypto.randomUUID(), userId, await digest(token), expires) };
}
export function matchesAuthRoute(pathname: string, method: string): boolean {
  return (pathname === "/api/auth/me" && method === "GET")
    || (["/api/auth/logout", "/api/auth/register", "/api/auth/login", "/api/auth/forgot-password"].includes(pathname) && method === "POST");
}

/** Customer and merchant identities only. Administrator authentication remains isolated in admin-auth.ts. */
export async function handleAuthRoute(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!matchesAuthRoute(url.pathname, request.method)) return null;
  if (!env?.DB || typeof env.DB.prepare !== "function") return fail(503, "DATABASE_NOT_CONFIGURED", "Account storage is unavailable.");

  if (url.pathname === "/api/auth/me") {
    const token = cookieValue(request, "ph_session");
    if (!token) return json({ data: { user: null } });
    const row = await env.DB.prepare("SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.status!='suspended' AND u.role IN ('customer','merchant')")
      .bind(await digest(token), new Date().toISOString()).first<any>();
    return json({ data: { user: row ? publicUser(row) : null } });
  }

  if (url.pathname === "/api/auth/logout") {
    const token = cookieValue(request, "ph_session");
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();
    return json({ data: { success: true } }, 200, { "Set-Cookie": clearCookie() });
  }

  let body: any;
  try { body = await request.json(); } catch { return fail(400, "INVALID_JSON", "Request body must be valid JSON."); }

  if (url.pathname === "/api/auth/register") {
    if (!await allowAuthAttempt(request, env, "account-registration", 6)) return fail(429, "RATE_LIMITED", "Too many registration attempts. Try again in 15 minutes.");
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim().slice(0, 30) : null;
    const role = body.role === "merchant" ? "merchant" : body.role === "customer" ? "customer" : "";
    const businessType = typeof body.businessType === "string" ? body.businessType : "parts_store";
    const password = typeof body.password === "string" ? body.password : "";
    if (fullName.length < 2 || fullName.length > 90 || !validEmail(email)
      || !["customer", "merchant"].includes(role)
      || !["parts_store", "garage", "maintenance_center", "motorcycle_workshop"].includes(businessType)
      || password.length < 10 || password.length > 128) {
      return fail(422, "INVALID_REGISTRATION", "Check your name, email, account type, business type, and password (at least 10 characters).");
    }
    const existing = await env.DB.prepare("SELECT id FROM users WHERE lower(email)=?").bind(email).first();
    if (existing) return fail(409, "EMAIL_ALREADY_REGISTERED", "An account with this email already exists.");

    const userId = crypto.randomUUID(), salt = randomToken(16), hash = await passwordHash(password, salt);
    const merchantId = role === "merchant" ? crypto.randomUUID() : null;
    const session = await createSessionStatement(userId, env);
    const statements = [
      env.DB.prepare("INSERT INTO users(id,full_name,email,phone,role,status,password_hash,password_salt,password_iterations) VALUES(?,?,?,?,?,'active',?,?,?)")
        .bind(userId, fullName, email, phone || null, role, hash, salt, PASSWORD_ITERATIONS),
      ...(merchantId ? [env.DB.prepare("INSERT INTO merchant_profiles(id,user_id,store_name,description,contact_phone,status,business_type) VALUES(?,?,?,'',?,'pending',?)")
        .bind(merchantId, userId, fullName, phone || null, businessType)] : []),
      session.statement
    ];
    try { await env.DB.batch(statements); }
    catch (error) {
      console.error("marketplace_registration_failed", error);
      return fail(409, "ACCOUNT_CREATE_FAILED", "The account could not be created. Check whether this email is already registered.");
    }
    const row = { id: userId, full_name: fullName, email, phone: phone || null, role, status: "active", created_at: new Date().toISOString() };
    const maxAge = Math.floor((new Date(session.expires).getTime() - Date.now()) / 1000);
    return json({ data: { user: publicUser(row) } }, 201, { "Set-Cookie": sessionCookie(session.token, maxAge) });
  }

  if (url.pathname === "/api/auth/login") {
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email) return fail(403, "ADMIN_AUTH_REQUIRED", "Administrator sign-in uses the separate administrator access page.");
    if (!validEmail(email) || !password || password.length > 128) return fail(422, "INVALID_CREDENTIALS", "Enter a valid email and password.");
    if (!await allowAuthAttempt(request, env, "account-password-login", 8)) return fail(429, "RATE_LIMITED", "Too many sign-in attempts. Try again in 15 minutes.");
    const row = await env.DB.prepare("SELECT * FROM users WHERE lower(email)=? AND role IN ('customer','merchant')").bind(email).first<any>();
    if (!row || row.status === "suspended") return fail(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
    let matches = false;
    try { matches = await safeEqual(await passwordHash(password, row.password_salt, Number(row.password_iterations) || PASSWORD_ITERATIONS), row.password_hash); }
    catch { matches = false; }
    if (!matches) return fail(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
    const session = await createSessionStatement(row.id, env);
    await env.DB.prepare("INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES(?,?,?,?)").bind(crypto.randomUUID(), row.id, await digest(session.token), session.expires).run();
    const maxAge = Math.floor((new Date(session.expires).getTime() - Date.now()) / 1000);
    return json({ data: { user: publicUser(row) } }, 200, { "Set-Cookie": sessionCookie(session.token, maxAge) });
  }

  if (url.pathname === "/api/auth/forgot-password") return fail(503, "RECOVERY_NOT_CONFIGURED", "Password recovery is not configured yet.");
  return null;
}
