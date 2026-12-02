import type { Env } from "../index";

const ADMIN_PASSWORD_ITERATIONS = 100000;

type PublicUser = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: "customer" | "merchant" | "admin";
  status: "active" | "pending" | "suspended";
  createdAt: string;
};

const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
const fail = (status: number, code: string, message: string) => json({ error: { code, message } }, status);
function cookieValue(request: Request, name: string) {
  return request.headers.get("Cookie")?.split(";").map(x => x.trim()).find(x => x.startsWith(name + "="))?.slice(name.length + 1) || null;
}
function hex(bytes: ArrayBuffer) {
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function randomToken(bytes = 32) {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return [...data].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function digest(value: string) {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}
async function passwordHash(password: string, salt: string, iterations = ADMIN_PASSWORD_ITERATIONS) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: Uint8Array.from(salt.match(/.{2}/g)!.map(x => parseInt(x, 16))),
    iterations,
    hash: "SHA-256",
  }, key, 256);
  return hex(bits);
}
async function constantTimeSecretMatch(candidate: string, expected: string) {
  const [left, right] = await Promise.all([digest(candidate), digest(expected)]);
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}
function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
}
function publicUser(row: any): PublicUser {
  return { id: row.id, fullName: row.full_name, email: row.email, phone: row.phone, role: row.role, status: row.status, createdAt: row.created_at };
}
async function allowAuthAttempt(request: Request, env: Env, scope: string, limit: number, windowSeconds = 900) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const key = await digest(scope + ":" + ip);
  const since = new Date(Date.now() - windowSeconds * 1000).toISOString();
  let row: { total: number } | null;
  try {
    row = await env.DB.prepare("SELECT COUNT(*) AS total FROM auth_attempts WHERE key_hash=? AND created_at>?")
      .bind(key, since).first<{ total: number }>();
  } catch {
    // Older production D1 databases may not have applied migration 0004 yet.
    // Create the rate-limit table safely, then retry the same query.
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS auth_attempts (id TEXT PRIMARY KEY, key_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
    await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_auth_attempts_key_created ON auth_attempts(key_hash,created_at)").run();
    row = await env.DB.prepare("SELECT COUNT(*) AS total FROM auth_attempts WHERE key_hash=? AND created_at>?")
      .bind(key, since).first<{ total: number }>();
  }
  await env.DB.prepare("INSERT INTO auth_attempts(id,key_hash) VALUES(?,?)").bind(crypto.randomUUID(), key).run();
  await env.DB.prepare("DELETE FROM auth_attempts WHERE created_at<?").bind(new Date(Date.now() - 86400000).toISOString()).run();
  return (row?.total || 0) < limit;
}
async function createSession(userId: string, env: Env) {
  const token = randomToken();
  const days = Math.min(30, Math.max(1, Number(env.SESSION_TTL_DAYS) || 14));
  const expires = new Date(Date.now() + days * 86400000).toISOString();
  await env.DB.prepare("INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES(?,?,?,?)")
    .bind(crypto.randomUUID(), userId, await digest(token), expires).run();
  return { token, expires };
}
function sessionCookie(token: string, maxAge: number) {
  return `ph_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}
function clearCookie() {
  return "ph_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";
}

export function matchesAuthRoute(pathname: string, method: string): boolean {
  return (pathname === "/api/auth/me" && method === "GET")
    || (["/api/auth/logout", "/api/auth/register", "/api/auth/login", "/api/auth/forgot-password"].includes(pathname) && method === "POST");
}

/** Ensure the minimal auth schema exists even if Cloudflare D1 migrations were not applied yet.
 * All statements are idempotent and match migrations 0003/0004.
 */
export async function ensureAuthSchema(env: Env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    phone TEXT,
    role TEXT NOT NULL CHECK(role IN ('customer','merchant','admin')),
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','pending','suspended')),
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    password_iterations INTEGER NOT NULL DEFAULT ${ADMIN_PASSWORD_ITERATIONS},
    email_verified_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    last_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS auth_attempts (
    id TEXT PRIMARY KEY,
    key_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role,status)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_auth_attempts_key_created ON auth_attempts(key_hash,created_at)").run();
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS merchant_profiles (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    store_name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    contact_phone TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','active','rejected','suspended')),
    business_type TEXT NOT NULL DEFAULT 'parts_store',
    city TEXT NOT NULL DEFAULT '',
    area TEXT NOT NULL DEFAULT '',
    address_line TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  for (const statement of [
    "ALTER TABLE merchant_profiles ADD COLUMN business_type TEXT NOT NULL DEFAULT 'parts_store'",
    "ALTER TABLE merchant_profiles ADD COLUMN city TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE merchant_profiles ADD COLUMN area TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE merchant_profiles ADD COLUMN address_line TEXT NOT NULL DEFAULT ''"
  ]) { try { await env.DB.prepare(statement).run(); } catch { /* Column already exists. */ } }
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    merchant_id TEXT NOT NULL REFERENCES merchant_profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('car_parts','motorcycle_parts','workshop')),
    fitment TEXT NOT NULL DEFAULT '',
    sku TEXT,
    description TEXT NOT NULL DEFAULT '',
    price_piasters INTEGER NOT NULL CHECK(price_piasters > 0),
    stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK(stock_quantity >= 0),
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','archived')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS product_images (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
    content_type TEXT NOT NULL CHECK(content_type IN ('image/jpeg','image/png','image/webp')),
    byte_size INTEGER NOT NULL CHECK(byte_size > 0 AND byte_size <= 1000000),
    image_data BLOB NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_merchant_profiles_status ON merchant_profiles(status)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_products_status_category ON products(status,category)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_products_merchant ON products(merchant_id,status)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_products_search_name ON products(name)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id)").run();
}

/** Handles the authentication endpoints. Returns null when the request belongs to another route. */
export async function handleAuthRoute(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!matchesAuthRoute(url.pathname, request.method)) return null;
  if (!env?.DB || typeof env.DB.prepare !== "function") {
    return fail(503, "DATABASE_NOT_CONFIGURED", "Administrator database connection is not configured.");
  }
  try {
    await ensureAuthSchema(env);
  } catch (error) {
    console.error("auth_schema_initialization_failed", error);
    return fail(503, "AUTH_SCHEMA_UNAVAILABLE", "Administrator sign-in storage is unavailable. Check the Cloudflare D1 binding and migrations.");
  }

  if (url.pathname === "/api/auth/me") {
    const token = cookieValue(request, "ph_session");
    if (!token) return json({ data: { user: null } });
    const row = await env.DB.prepare("SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.status!='suspended' AND (u.role!='admin' OR lower(u.email)=?)")
      .bind(await digest(token), new Date().toISOString(), env.ADMIN_EMAIL?.trim().toLowerCase() || "").first<any>();
    return json({ data: { user: row ? publicUser(row) : null } });
  }

  if (url.pathname === "/api/auth/logout") {
    const token = cookieValue(request, "ph_session");
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();
    return json({ data: { success: true } }, 200, { "Set-Cookie": clearCookie() });
  }

  let body: any;
  try { body = await request.json(); }
  catch { return fail(400, "INVALID_JSON", "Request body must be valid JSON."); }

  if (url.pathname === "/api/auth/register") {
    if (!await allowAuthAttempt(request, env, "account-registration", 6)) {
      return fail(429, "RATE_LIMITED", "Too many registration attempts. Try again in 15 minutes.");
    }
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
    if (env.ADMIN_EMAIL && email === env.ADMIN_EMAIL.trim().toLowerCase()) {
      return fail(409, "ADMIN_EMAIL_RESERVED", "This email is reserved for administrator access.");
    }
    const existing = await env.DB.prepare("SELECT id FROM users WHERE lower(email)=?").bind(email).first();
    if (existing) return fail(409, "EMAIL_ALREADY_REGISTERED", "An account with this email already exists.");
    const userId = crypto.randomUUID();
    const salt = randomToken(16);
    const hash = await passwordHash(password, salt, ADMIN_PASSWORD_ITERATIONS);
    const userStatus = role === "merchant" ? "pending" : "active";
    await env.DB.prepare("INSERT INTO users(id,full_name,email,phone,role,status,password_hash,password_salt,password_iterations) VALUES(?,?,?,?,?,?,?,?,?)")
      .bind(userId, fullName, email, phone || null, role, userStatus, hash, salt, ADMIN_PASSWORD_ITERATIONS).run();
    if (role === "merchant") {
      const merchantId = crypto.randomUUID();
      await env.DB.prepare("INSERT INTO merchant_profiles(id,user_id,store_name,description,contact_phone,status) VALUES(?,?,?,?,?,'pending')")
        .bind(merchantId, userId, fullName, "", phone || null).run();
      try {
        await env.DB.prepare("UPDATE merchant_profiles SET business_type=? WHERE id=?").bind(businessType, merchantId).run();
      } catch { /* Older marketplace schemas may not have the business_type column yet. */ }
    }
    const session = await createSession(userId, env);
    const row = await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(userId).first<any>();
    const maxAge = Math.floor((new Date(session.expires).getTime() - Date.now()) / 1000);
    return json({ data: { user: publicUser(row) } }, 201, { "Set-Cookie": sessionCookie(session.token, maxAge) });
  }

  if (url.pathname === "/api/auth/login") {
    if (typeof body.email === "string") {
      const email = body.email.trim().toLowerCase();
      const password = typeof body.password === "string" ? body.password : "";
      if (!validEmail(email) || !password || password.length > 128) return fail(422, "INVALID_CREDENTIALS", "Enter a valid email and password.");
      if (!await allowAuthAttempt(request, env, "account-password-login", 8)) {
        return fail(429, "RATE_LIMITED", "Too many sign-in attempts. Try again in 15 minutes.");
      }
      const row = await env.DB.prepare("SELECT * FROM users WHERE lower(email)=?").bind(email).first<any>();
      if (!row || row.role === "admin" || row.status === "suspended") {
        return fail(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
      }
      const iterations = Number(row.password_iterations) || ADMIN_PASSWORD_ITERATIONS;
      let passwordMatches = false;
      try {
        const candidate = await passwordHash(password, row.password_salt, iterations);
        passwordMatches = await constantTimeSecretMatch(candidate, row.password_hash);
      } catch { passwordMatches = false; }
      if (!passwordMatches) return fail(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
      const session = await createSession(row.id, env);
      const maxAge = Math.floor((new Date(session.expires).getTime() - Date.now()) / 1000);
      return json({ data: { user: publicUser(row) } }, 200, { "Set-Cookie": sessionCookie(session.token, maxAge) });
    }
    if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) return fail(503, "ADMIN_LOGIN_NOT_CONFIGURED", "Administrator sign-in is not configured yet.");

    let stage = "rate_limit";
    try {
      if (!await allowAuthAttempt(request, env, "admin-password-login", 8)) {
        return fail(429, "RATE_LIMITED", "Too many sign-in attempts. Try again in 15 minutes.");
      }

      stage = "verify_configured_password";
      const password = typeof body.password === "string" ? body.password : "";
      const configuredEmail = env.ADMIN_EMAIL.trim().toLowerCase();
      if (!validEmail(configuredEmail) || !password || !await constantTimeSecretMatch(password, env.ADMIN_PASSWORD)) {
        return fail(401, "INVALID_PASSWORD", "The administrator password is incorrect.");
      }

      stage = "load_admin_account";
      const existing = await env.DB.prepare("SELECT * FROM users WHERE email=?").bind(configuredEmail).first<any>();
      const adminCount = await env.DB.prepare("SELECT COUNT(*) AS total FROM users WHERE role='admin'").first<{ total: number }>();
      if (existing && existing.role !== "admin") return fail(409, "ADMIN_EMAIL_IN_USE", "The configured administrator identity belongs to a non-admin account. Resolve it before continuing.");
      if ((adminCount?.total || 0) > (existing ? 1 : 0)) return fail(409, "ADMIN_ALREADY_BOOTSTRAPPED", "More than one administrator already exists. Resolve the existing accounts before continuing.");
      if (!existing && (adminCount?.total || 0) > 0) return fail(409, "ADMIN_ALREADY_BOOTSTRAPPED", "An administrator already exists. The configured identity cannot create another administrator.");
      if (existing?.status === "suspended") return fail(403, "ACCOUNT_SUSPENDED", "This administrator account is suspended.");

      let userId = existing?.id as string | undefined;
      if (!existing) {
        stage = "create_admin_account";
        userId = crypto.randomUUID();
        const salt = randomToken(16);
        const hash = await passwordHash(password, salt);
        try {
          await env.DB.prepare("INSERT INTO users(id,full_name,email,phone,role,status,password_hash,password_salt,password_iterations) VALUES(?,?,?,NULL,'admin','active',?,?,?)")
            .bind(userId, "Parts Hub Administrator", configuredEmail, hash, salt, ADMIN_PASSWORD_ITERATIONS).run();
        } catch (error) {
          console.error("admin_bootstrap_failed", error);
          return fail(500, "ADMIN_BOOTSTRAP_FAILED", "Administrator setup could not be completed. Check the D1 users table and try again.");
        }
      } else {
        stage = "validate_stored_admin_credential";
        const storedSalt = typeof existing.password_salt === "string" ? existing.password_salt : "";
        const storedHash = typeof existing.password_hash === "string" ? existing.password_hash : "";
        const storedIterations = Number(existing.password_iterations) || ADMIN_PASSWORD_ITERATIONS;
        const validStoredCredential = /^[a-f0-9]{32}$/i.test(storedSalt)
          && /^[a-f0-9]{64}$/i.test(storedHash)
          && Number.isInteger(storedIterations)
          && storedIterations >= 100000
          && storedIterations <= ADMIN_PASSWORD_ITERATIONS;

        let matchesStoredCredential = false;
        if (validStoredCredential) {
          try {
            matchesStoredCredential = await passwordHash(password, storedSalt, storedIterations) === storedHash;
          } catch {
            console.warn("admin_stored_credential_invalid", { reason: "hash_verification_failed" });
          }
        }

        // ADMIN_PASSWORD was verified above. Repair a malformed or stale stored
        // hash from that configured secret and revoke old sessions. A password
        // that fails the configured-secret check can never reach this branch.
        if (!matchesStoredCredential) {
          stage = "repair_admin_credential";
          const salt = randomToken(16);
          const hash = await passwordHash(password, salt);
          const result = await env.DB.batch([
            env.DB.prepare("UPDATE users SET password_hash=?,password_salt=?,password_iterations=?,status='active',updated_at=? WHERE id=? AND role='admin'")
              .bind(hash, salt, ADMIN_PASSWORD_ITERATIONS, new Date().toISOString(), existing.id),
            env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(existing.id),
          ]);
          if ((result[0]?.meta?.changes ?? 0) < 1) {
            return fail(500, "ADMIN_CREDENTIAL_REPAIR_FAILED", "Administrator credentials could not be repaired. Check the D1 users table.");
          }
        }
      }

      stage = "revoke_invalid_sessions";
      await env.DB.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE role!='admin')").run();

      stage = "create_admin_session";
      const session = await createSession(userId!, env);

      stage = "load_admin_after_login";
      const row = await env.DB.prepare("SELECT * FROM users WHERE id=? AND role='admin' AND status='active'").bind(userId).first<any>();
      if (!row) return fail(500, "ADMIN_ACCOUNT_UNAVAILABLE", "Administrator account could not be loaded.");

      const maxAge = Math.floor((new Date(session.expires).getTime() - Date.now()) / 1000);
      return json({ data: { user: publicUser(row) } }, 200, { "Set-Cookie": sessionCookie(session.token, maxAge) });
    } catch (error) {
      console.error("admin_login_failed", {
        stage,
        error: error instanceof Error ? error.message : String(error),
      });
      return fail(503, "ADMIN_LOGIN_PROCESS_FAILED", `Administrator sign-in could not complete at stage: ${stage}. Check the D1 schema and binding, then retry.`);
    }
  }

  return fail(503, "RECOVERY_NOT_CONFIGURED", "Password recovery email delivery is not configured yet. Your account has not been changed.");
}
