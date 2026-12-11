import { describe, expect, it, vi } from "vitest";
const { apiRequest, apiUpload } = vi.hoisted(() => ({ apiRequest: vi.fn(), apiUpload: vi.fn() }));
vi.mock("../../services/api", () => ({ apiRequest, apiUpload }));
import { merchantService } from "../../services/merchants";

describe("merchant workflow service", () => {
  it("creates a product listing with the submitted inventory fields", async () => {
    apiRequest.mockResolvedValue({ id: "p1", status: "draft" });
    const input = { name: "Brake pads", category: "car_parts" as const, categoryId: "cat-brakes", fitment: "Sedan", oemPartNumber: "GM-12345", weightGrams: 1200, lengthMm: 180, widthMm: 120, heightMm: 40, fitmentType: "vehicle_specific" as const, generationId: "generation-1", description: "Front axle", pricePiasters: 120000, stockQuantity: 4 };
    await merchantService.createProduct(input);
    expect(apiRequest).toHaveBeenCalledWith("/merchant/products", { method: "POST", body: input });
  });
});
