-- Parts Hub structured vehicle catalogue, product fitments and managed categories.
-- Additive migration: preserves legacy fitment and vehicle_variant_id during transition.

ALTER TABLE products ADD COLUMN oem_part_number TEXT NOT NULL DEFAULT '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_merchant_sku_unique
  ON products(merchant_id, sku)
  WHERE sku IS NOT NULL AND trim(sku) <> '';

ALTER TABLE vehicle_brands ADD COLUMN market_scope TEXT NOT NULL DEFAULT 'egypt';
ALTER TABLE vehicle_brands ADD COLUMN source_title TEXT NOT NULL DEFAULT '';
ALTER TABLE vehicle_brands ADD COLUMN source_url TEXT NOT NULL DEFAULT '';

ALTER TABLE vehicle_models ADD COLUMN generation_group TEXT NOT NULL DEFAULT '';
ALTER TABLE vehicle_models ADD COLUMN image_url TEXT NOT NULL DEFAULT '';
ALTER TABLE vehicle_models ADD COLUMN market_scope TEXT NOT NULL DEFAULT 'egypt';
ALTER TABLE vehicle_models ADD COLUMN source_title TEXT NOT NULL DEFAULT '';
ALTER TABLE vehicle_models ADD COLUMN source_url TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS vehicle_generations (
  id TEXT PRIMARY KEY,
  model_id TEXT NOT NULL REFERENCES vehicle_models(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug TEXT NOT NULL,
  year_from INTEGER NOT NULL CHECK(year_from BETWEEN 1900 AND 2100),
  year_to INTEGER NOT NULL CHECK(year_to BETWEEN 1900 AND 2100),
  image_url TEXT NOT NULL DEFAULT '',
  market_scope TEXT NOT NULL DEFAULT 'egypt',
  source_title TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(model_id, slug),
  CHECK(year_to >= year_from)
);
CREATE INDEX IF NOT EXISTS idx_vehicle_generations_model_active
  ON vehicle_generations(model_id, is_active, sort_order, year_from);

CREATE TABLE IF NOT EXISTS vehicle_engine_variants (
  id TEXT PRIMARY KEY,
  generation_id TEXT NOT NULL REFERENCES vehicle_generations(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL DEFAULT '',
  name_en TEXT NOT NULL,
  engine_cc INTEGER CHECK(engine_cc IS NULL OR engine_cc BETWEEN 50 AND 20000),
  engine_code TEXT NOT NULL DEFAULT '',
  fuel_type TEXT NOT NULL DEFAULT 'petrol' CHECK(fuel_type IN ('petrol','diesel','hybrid','electric','other')),
  transmission TEXT NOT NULL DEFAULT 'other' CHECK(transmission IN ('manual','automatic','cvt','dual_clutch','other')),
  year_from INTEGER,
  year_to INTEGER,
  source_title TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK(year_from IS NULL OR year_from BETWEEN 1900 AND 2100),
  CHECK(year_to IS NULL OR year_to BETWEEN 1900 AND 2100),
  CHECK(year_from IS NULL OR year_to IS NULL OR year_to >= year_from)
);
CREATE INDEX IF NOT EXISTS idx_vehicle_engines_generation_active
  ON vehicle_engine_variants(generation_id, is_active, sort_order, engine_cc);

CREATE TABLE IF NOT EXISTS product_fitments (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  generation_id TEXT NOT NULL REFERENCES vehicle_generations(id) ON DELETE RESTRICT,
  engine_variant_id TEXT REFERENCES vehicle_engine_variants(id) ON DELETE RESTRICT,
  year_from INTEGER,
  year_to INTEGER,
  trim TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK(verification_status IN ('confirmed','unverified','incompatible')),
  verification_source_title TEXT NOT NULL DEFAULT '',
  verification_source_url TEXT NOT NULL DEFAULT '',
  verification_notes TEXT NOT NULL DEFAULT '',
  verified_by TEXT,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK(year_from IS NULL OR year_from BETWEEN 1900 AND 2100),
  CHECK(year_to IS NULL OR year_to BETWEEN 1900 AND 2100),
  CHECK(year_from IS NULL OR year_to IS NULL OR year_to >= year_from)
);
CREATE INDEX IF NOT EXISTS idx_product_fitments_product_status
  ON product_fitments(product_id, verification_status);
CREATE INDEX IF NOT EXISTS idx_product_fitments_generation_status
  ON product_fitments(generation_id, verification_status);
CREATE INDEX IF NOT EXISTS idx_product_fitments_engine_status
  ON product_fitments(engine_variant_id, verification_status);

CREATE TABLE IF NOT EXISTS product_categories (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  description_ar TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  applies_to TEXT NOT NULL DEFAULT 'car_parts'
    CHECK(applies_to IN ('car_parts','motorcycle_parts','workshop','all')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_product_categories_active_sort
  ON product_categories(is_active, sort_order, name_en);

CREATE TABLE IF NOT EXISTS product_subcategories (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES product_categories(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug TEXT NOT NULL,
  description_ar TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(category_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_product_subcategories_category_active
  ON product_subcategories(category_id, is_active, sort_order, name_en);

ALTER TABLE products ADD COLUMN subcategory_id TEXT
  REFERENCES product_subcategories(id) ON DELETE SET NULL;

-- Main sections only; detailed subcategories remain admin-managed.
INSERT OR IGNORE INTO product_categories
  (id,name_ar,name_en,slug,applies_to,sort_order)
VALUES
  ('cat-engine','المحرك وملحقاته','Engine & Components','engine-components','car_parts',10),
  ('cat-brakes','الفرامل','Brakes','brakes','all',20),
  ('cat-suspension','العفشة والدركسيون','Suspension & Steering','suspension-steering','car_parts',30),
  ('cat-electrical','الكهرباء','Electrical','electrical','all',40),
  ('cat-cooling','التبريد والتكييف','Cooling & AC','cooling-ac','car_parts',50),
  ('cat-body','الهيكل والإضاءة','Body & Lighting','body-lighting','all',60),
  ('cat-oils','الزيوت والصيانة','Oils & Maintenance','oils-maintenance','all',70),
  ('cat-interior','الإكسسوارات والصالون','Accessories & Interior','accessories-interior','all',80);
