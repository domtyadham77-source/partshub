import { describe, expect, it } from "vitest";
import { hashPassword, PBKDF2_ITERATIONS, validateAdminPassword, validateMarketplacePassword } from "../src/lib/passwords";

describe("shared password policy", () => {
  it("keeps marketplace passwords within the supported 10–128 character range", () => {
    expect(validateMarketplacePassword("long-pass-123")).toBe(true);
    expect(validateMarketplacePassword("short")).toBe(false);
    expect(validateMarketplacePassword("x".repeat(129))).toBe(false);
    expect(validateMarketplacePassword(null)).toBe(false);
    expect(validateMarketplacePassword(["not", "a", "password"])).toBe(false);
  });

  it("requires a stronger configured administrator password", () => {
    expect(validateAdminPassword("StrongAdminPass123!")).toBe(true);
    expect(validateAdminPassword("long-password-123")).toBe(false);
    expect(validateAdminPassword("Short1!")).toBe(false);
  });

  it("uses the shared PBKDF2 iteration count and deterministic salt-based hashes", async () => {
    expect(PBKDF2_ITERATIONS).toBe(310000);
    const first = await hashPassword("LongPassword123!", "0123456789abcdef0123456789abcdef");
    const second = await hashPassword("LongPassword123!", "0123456789abcdef0123456789abcdef");
    const otherSalt = await hashPassword("LongPassword123!", "abcdef0123456789abcdef0123456789");
    expect(first).toBe(second);
    expect(first).not.toBe(otherSalt);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
  });
});
