import { describe, expect, it } from "vitest";
import { handleMerchantRoute } from "../src/routes/merchants";
import { createMockD1Database } from "./helpers/mockBindings";

const user = { id: "user-1", full_name: "Test Merchant", email: "merchant@example.test", phone: null, role: "merchant", status: "active", created_at: "2026-12-11T00:00:00.000Z" };
const merchant = { id: "merchant-1", user_id: "user-1", store_name: "Test Parts", description: "", contact_phone: null, status: "active", business_type: "parts_store", city: "", area: "", address_line: "" };
const validProduct = {
  name: "Brake pads", category: "car_parts", categoryId: "cat-brakes", fitment: "Chevrolet Aveo 2019",
  oemPartNumber: "GM-12345", fitmentType: "vehicle_specific", generationId: "generation-1", pricePiasters: 150000, stockQuantity: 4,
  weightGrams: 1200, lengthMm: 180, widthMm: 120, heightMm: 40,
  description: "Test listing"
};
function request(body: unknown) {
  return new Request("https://parts-hub.test/api/merchant/products", {
    method: "POST",
    headers: { Cookie: "ph_session=test-session", "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

describe("merchant listing server-side policy", () => {
  it("rejects prices above EGP 20,000 before inserting a product", async () => {
    const { db, calls } = createMockD1Database([{ first: user }, { first: merchant }]);
    const response = await handleMerchantRoute(request({ ...validProduct, pricePiasters: 2000001 }), { DB: db });
    expect(response?.status).toBe(422);
    await expect(response?.json()).resolves.toMatchObject({ error: { code: "PRICE_LIMIT_EXCEEDED" } });
    expect(calls).toHaveLength(2);
    expect(calls.some(call => call.sql.includes("INSERT INTO products"))).toBe(false);
  });

  it("requires OEM number, weight, and all product dimensions", async () => {
    const { db } = createMockD1Database([{ first: user }, { first: merchant }]);
    const response = await handleMerchantRoute(request({ ...validProduct, oemPartNumber: "", heightMm: 0 }), { DB: db });
    expect(response?.status).toBe(422);
    await expect(response?.json()).resolves.toMatchObject({ error: { code: "INVALID_PRODUCT" } });
  });

  it("rejects complete engines and gearboxes that require workshop-level shipping", async () => {
    const { db, calls } = createMockD1Database([{ first: user }, { first: merchant }]);
    const response = await handleMerchantRoute(request({ ...validProduct, name: "Complete engine assembly" }), { DB: db });
    expect(response?.status).toBe(422);
    await expect(response?.json()).resolves.toMatchObject({ error: { code: "RESTRICTED_PRODUCT_TYPE" } });
    expect(calls.some(call => call.sql.includes("INSERT INTO products"))).toBe(false);
  });

  it("generates an internal merchant SKU and persists required product specifications", async () => {
    const { db, calls } = createMockD1Database([{ first: user }, { first: merchant }, { first: { id: "cat-brakes", applies_to: "all" } }, { first: { id: "generation-1" } }, { changes: 1 }, { changes: 1 }]);
    const response = await handleMerchantRoute(request(validProduct), { DB: db });
    expect(response?.status).toBe(201);
    const insert = calls.find(call => call.sql.includes("INSERT INTO products"));
    expect(insert).toBeDefined();
    expect(insert?.sql).toContain("oem_part_number");
    expect(insert?.sql).toContain("weight_grams");
    expect(insert?.values[7]).toMatch(/^PH-[A-F0-9]{12}$/);
    expect(insert?.values).toContain("GM-12345");
    expect(insert?.values).toContain(1200);
    expect(calls.some(call => call.sql.includes("INSERT INTO product_vehicle_fitments") && call.values.includes("generation-1"))).toBe(true);
  });
});
