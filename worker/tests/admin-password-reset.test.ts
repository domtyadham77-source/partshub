import { describe, expect, it } from "vitest";
import { handleAdminRoute } from "../src/routes/admin";
import { hashPassword, PBKDF2_ITERATIONS } from "../src/lib/passwords";
import { createMockD1Database } from "./helpers/mockBindings";

const adminSession = [
  { first: { id: "admin-1", full_name: "Staff User", username: "staff", role: "admin", status: "active" } },
  { rows: [{ permission_key: "users.manage" }] },
];

describe("administrator marketplace-user password reset", () => {
  it("hashes the replacement password and revokes all user sessions", async () => {
    const { db, calls } = createMockD1Database([...adminSession, { first: { id: "user-1", role: "customer" } }, { changes: 1 }, { changes: 1 }]);
    const response = await handleAdminRoute(new Request("https://api.partshub.test/api/admin/users/user-1/password", {
      method: "POST",
      headers: { Cookie: "ph_admin_session=staff-session", "Content-Type": "application/json" },
      body: JSON.stringify({ password: "NewSecurePass123!" }),
    }), { DB: db });
    expect(response?.status).toBe(200);
    await expect(response?.json()).resolves.toMatchObject({ data: { success: true, id: "user-1", sessionsRevoked: true } });
    const update = calls.find(call => call.sql.includes("UPDATE users SET password_hash"));
    expect(update).toBeDefined();
    expect(update?.values[0]).toMatch(/^[a-f0-9]{64}$/);
    expect(update?.values[2]).toBe(PBKDF2_ITERATIONS);
    expect(update?.values[0]).not.toBe("NewSecurePass123!");
    expect(calls.some(call => call.sql.includes("DELETE FROM sessions WHERE user_id=?") && call.values[0] === "user-1")).toBe(true);
  });

  it("does not allow resetting a marketplace admin identity through the users endpoint", async () => {
    const { db, calls } = createMockD1Database([...adminSession, { first: { id: "admin-user", role: "admin" } }]);
    const response = await handleAdminRoute(new Request("https://api.partshub.test/api/admin/users/admin-user/password", {
      method: "POST",
      headers: { Cookie: "ph_admin_session=staff-session", "Content-Type": "application/json" },
      body: JSON.stringify({ password: "NewSecurePass123!" }),
    }), { DB: db });
    expect(response?.status).toBe(403);
    expect(calls.some(call => call.sql.includes("UPDATE users SET password_hash"))).toBe(false);
    expect(calls.some(call => call.sql.includes("DELETE FROM sessions"))).toBe(false);
  });

  it("denies an unrecognized administrator endpoint by default", async () => {
    const { db } = createMockD1Database(adminSession);
    const response = await handleAdminRoute(new Request("https://api.partshub.test/api/admin/secret-export", {
      method: "GET", headers: { Cookie: "ph_admin_session=staff-session" },
    }), { DB: db });
    expect(response?.status).toBe(403);
    await expect(response?.json()).resolves.toMatchObject({ error: { code: "ADMIN_ROUTE_FORBIDDEN" } });
  });

  it("rejects weak replacement passwords before reading or changing the user", async () => {
    const { db, calls } = createMockD1Database(adminSession);
    const response = await handleAdminRoute(new Request("https://api.partshub.test/api/admin/users/user-1/password", {
      method: "POST",
      headers: { Cookie: "ph_admin_session=staff-session", "Content-Type": "application/json" },
      body: JSON.stringify({ password: "tiny" }),
    }), { DB: db });
    expect(response?.status).toBe(422);
    expect(calls.some(call => call.sql.includes("SELECT id,role FROM users"))).toBe(false);
  });
});
