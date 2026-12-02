import { describe, expect, it } from "vitest";
import { authenticateRequest, unauthorizedResponse } from "../src/middleware/auth";
import { createMockD1Database } from "./helpers/mockBindings";

describe("authentication middleware", () => {
  it("does not query D1 when the session cookie is missing", async () => {
    const { db, calls } = createMockD1Database();
    await expect(authenticateRequest(new Request("https://api.partshub.test/api/me"), { DB: db })).resolves.toBeNull();
    expect(calls).toHaveLength(0);
  });
  it("looks up only a hash of the supplied session token", async () => {
    const { db, calls } = createMockD1Database([{ first: null }]);
    await expect(authenticateRequest(new Request("https://api.partshub.test/api/me", {
      headers: { Cookie: "other=value; ph_session=secret-session-token" },
    }), { DB: db, ADMIN_EMAIL: "domtyadham7@gmail.com" })).resolves.toBeNull();
    expect(calls[0].sql).toContain("token_hash");
    expect(calls[0].values[0]).not.toBe("secret-session-token");
  });
  it("returns a no-store 401 response for unauthenticated requests", async () => {
    const response = unauthorizedResponse();
    expect(response.status).toBe(401);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toMatchObject({ error: { code: "UNAUTHENTICATED" } });
  });
});


import { handleAuthRoute, matchesAuthRoute } from "../src/routes/auth";

describe("administrator and customer authentication policy", () => {
  it("rejects invalid public registration without creating a user", async () => {
    const { db, calls } = createMockD1Database();
    const response = await handleAuthRoute(new Request("https://api.partshub.test/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fullName: "Intruder", email: "intruder@example.test", password: "LongPassword123!", role: "admin" }) }), { DB: db });
    expect(matchesAuthRoute("/api/auth/register", "POST")).toBe(true);
    expect(response?.status).toBe(422);
    await expect(response?.json()).resolves.toMatchObject({ error: { code: "INVALID_REGISTRATION" } });
    expect(calls.some(call => call.sql.includes("INSERT INTO users"))).toBe(false);
  });
  it("requires Cloudflare administrator secrets before allowing sign-in", async () => {
    const { db, calls } = createMockD1Database();
    const response = await handleAuthRoute(new Request("https://api.partshub.test/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: "123" }) }), { DB: db as any });
    expect(response?.status).toBe(503);
    await expect(response?.json()).resolves.toMatchObject({ error: { code: "ADMIN_LOGIN_NOT_CONFIGURED" } });
    expect(calls.some(call => call.sql.includes("INSERT INTO users"))).toBe(false);
  });
});

describe("single-admin session enforcement", () => {
  it("rejects legacy sessions when the administrator email secret is absent", async () => {
    const { db, calls } = createMockD1Database();
    await expect(authenticateRequest(new Request("https://api.partshub.test/api/admin/overview", { headers: { Cookie: "ph_session=legacy" } }), { DB: db })).resolves.toBeNull();
    expect(calls).toHaveLength(0);
  });
  it("scopes authenticated sessions to the configured active administrator", async () => {
    const { db, calls } = createMockD1Database([{ first: null }]);
    await expect(authenticateRequest(new Request("https://api.partshub.test/api/admin/overview", { headers: { Cookie: "ph_session=admin-session" } }), { DB: db, ADMIN_EMAIL: "DOMTYADHAM7@gmail.com" })).resolves.toBeNull();
    expect(calls[0].sql).toContain("u.role='admin'");
    expect(calls[0].sql).toContain("lower(u.email)=?");
    expect(calls[0].values[2]).toBe("domtyadham7@gmail.com");
  });
});
