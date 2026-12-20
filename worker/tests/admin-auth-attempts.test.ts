import { describe, expect, it } from "vitest";
import { handleAdminAuthRoute } from "../src/routes/admin-auth";
import { createMockD1Database } from "./helpers/mockBindings";

describe("administrator authentication failure tracking", () => {
  it("checks the bootstrap limit before token validation and records an invalid token", async () => {
    const { db, calls } = createMockD1Database([{ first: { total: 0 } }, {}, {}]);
    const response = await handleAdminAuthRoute(new Request("https://api.partshub.test/api/admin-auth/bootstrap", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10" },
      body: JSON.stringify({ bootstrapToken: "incorrect-token" }),
    }), { DB: db, SUPER_ADMIN_BOOTSTRAP_TOKEN: "a".repeat(40) });
    expect(response?.status).toBe(404);
    expect(calls.map(call => call.sql.trim().split(/\s+/).slice(0, 3).join(" "))).toEqual([
      "SELECT COUNT(*) AS",
      "DELETE FROM auth_attempts",
      "INSERT INTO auth_attempts(id,key_hash)",
    ]);
  });

  it("does not count a successful bootstrap as a failed attempt", async () => {
    const token = "bootstrap-token-that-is-longer-than-32-characters";
    const { db, calls } = createMockD1Database([{ first: { total: 0 } }, {}, { first: null }, { changes: 1 }]);
    const response = await handleAdminAuthRoute(new Request("https://api.partshub.test/api/admin-auth/bootstrap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bootstrapToken: token }),
    }), {
      DB: db,
      SUPER_ADMIN_BOOTSTRAP_TOKEN: token,
      SUPER_ADMIN_USERNAME: "root-admin",
      SUPER_ADMIN_PASSWORD: "StrongRootPassword123!",
    });
    expect(response?.status).toBe(201);
    expect(calls.some(call => call.sql.includes("INSERT INTO auth_attempts"))).toBe(false);
    const insert = calls.find(call => call.sql.includes("INSERT INTO admin_accounts"));
    expect(insert?.values[4]).toBeDefined();
  });

  it("rejects a weak configured bootstrap password without creating an administrator", async () => {
    const token = "bootstrap-token-that-is-longer-than-32-characters";
    const { db, calls } = createMockD1Database([{ first: { total: 0 } }, {}, { first: null }]);
    const response = await handleAdminAuthRoute(new Request("https://api.partshub.test/api/admin-auth/bootstrap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bootstrapToken: token }),
    }), { DB: db, SUPER_ADMIN_BOOTSTRAP_TOKEN: token, SUPER_ADMIN_USERNAME: "root-admin", SUPER_ADMIN_PASSWORD: "weakpassword" });
    expect(response?.status).toBe(503);
    expect(calls.some(call => call.sql.includes("INSERT INTO admin_accounts"))).toBe(false);
  });
});
