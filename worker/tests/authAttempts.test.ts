import { describe, expect, it } from "vitest";
import { isRateLimited, recordFailedAttempt } from "../src/services/authAttempts";
import { createMockD1Database } from "./helpers/mockBindings";

describe("failed authentication attempt tracking", () => {
  it("checks the rolling failure count without recording a successful attempt", async () => {
    const { db, calls } = createMockD1Database([{ first: { total: 2 } }, {}]);
    await expect(isRateLimited(new Request("https://api.partshub.test"), { DB: db }, "admin-login", 8)).resolves.toBe(false);
    expect(calls).toHaveLength(2);
    expect(calls[0].sql).toContain("SELECT COUNT(*)");
    expect(calls[1].sql).toContain("DELETE FROM auth_attempts");
    expect(calls.some(call => call.sql.includes("INSERT INTO auth_attempts"))).toBe(false);
  });

  it("records only when the caller confirms authentication failed", async () => {
    const { db, calls } = createMockD1Database([{}]);
    await recordFailedAttempt(new Request("https://api.partshub.test"), { DB: db }, "admin-login");
    expect(calls).toHaveLength(1);
    expect(calls[0].sql).toContain("INSERT INTO auth_attempts");
    expect(calls[0].values[1]).toMatch(/^[a-f0-9]{64}$/);
  });

  it("reports a reached failure limit", async () => {
    const { db } = createMockD1Database([{ first: { total: 8 } }, {}]);
    await expect(isRateLimited(new Request("https://api.partshub.test"), { DB: db }, "admin-login", 8)).resolves.toBe(true);
  });
});
