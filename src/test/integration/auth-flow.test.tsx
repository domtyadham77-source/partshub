import { describe, expect, it, vi } from "vitest";
const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock("../../services/api", () => ({ apiRequest }));
import { authService } from "../../services/auth";

describe("authentication workflow service", () => {
  it("sends customer email/password to marketplace login", async () => {
    apiRequest.mockResolvedValue({ user: { id: "customer-1" } });
    await authService.login("buyer@example.test","correct-password");
    expect(apiRequest).toHaveBeenCalledWith("/auth/login", { method: "POST", body: { email: "buyer@example.test", password: "correct-password" } });
  });
  it("sends staff username/password to a separate admin login endpoint", async () => {
    apiRequest.mockResolvedValue({ user: { id: "admin-1" } });
    await authService.adminLogin("admin-user","correct-password");
    expect(apiRequest).toHaveBeenCalledWith("/admin-auth/login", { method: "POST", body: { username: "admin-user", password: "correct-password" } });
  });
});
