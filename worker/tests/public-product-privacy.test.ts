import { describe, expect, it } from "vitest";
import { handleProductsRoute } from "../src/routes/products";
import { handleSearchRoute } from "../src/routes/search";
import { createMockD1Database } from "./helpers/mockBindings";

const publicRow = {
  id: "product-1", name: "Brake pads", category: "car_parts", fitment: "Chevrolet Aveo",
  sku: "PH-INTERNAL-123", oem_part_number: "GM-12345", description: "Front brake pads",
  price_piasters: 125000, stock_quantity: 3, status: "active", store_name: "Private seller",
  image_id: null, image_urls: null, offer_count: 1
};

describe("public product privacy", () => {
  it("does not expose the merchant's internal SKU from the product API", async () => {
    const { db } = createMockD1Database([{ rows: [publicRow] }]);
    const response = await handleProductsRoute(new Request("https://parts-hub.test/api/products"), { DB: db });
    const body = await response?.json() as any;
    expect(body.data.items[0].oemPartNumber).toBe("GM-12345");
    expect(body.data.items[0]).not.toHaveProperty("sku");
    expect(JSON.stringify(body)).not.toContain("PH-INTERNAL-123");
  });

  it("does not expose the merchant's internal SKU from public search", async () => {
    const { db } = createMockD1Database([{ rows: [publicRow] }]);
    const response = await handleSearchRoute(new Request("https://parts-hub.test/api/search?q=brake"), { DB: db });
    const body = await response?.json() as any;
    expect(body.data.items[0].oemPartNumber).toBe("GM-12345");
    expect(body.data.items[0]).not.toHaveProperty("sku");
    expect(JSON.stringify(body)).not.toContain("PH-INTERNAL-123");
  });
});
