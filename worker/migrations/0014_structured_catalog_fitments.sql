-- Canonical structured vehicle catalogue, product fitments and managed categories.
-- New names deliberately avoid collisions with legacy vehicle_* and product_fitments
-- schemas that differ between Preview and Production. All legacy data remains intact.

ALTER TABLE products ADD COLUMN oem_part_number TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN fitment_type TEXT NOT NULL DEFAULT 'vehicle_specific'
  CHECK(fitment_type IN ('vehicle_specific','universal','not_applicable'));
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_merchant_sku_unique
  ON products(merchant_id, sku)
  WHERE sku IS NOT NULL AND trim(sku) <> '';

CREATE TABLE IF NOT EXISTS catalog_makes (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  logo_url TEXT NOT NULL DEFAULT '',
  market_scope TEXT NOT NULL DEFAULT 'egypt',
  source_title TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_catalog_makes_active_sort
  ON catalog_makes(is_active, sort_order, name_en);

CREATE TABLE IF NOT EXISTS catalog_models (
  id TEXT PRIMARY KEY,
  make_id TEXT NOT NULL REFERENCES catalog_makes(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  market_scope TEXT NOT NULL DEFAULT 'egypt',
  source_title TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(make_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_catalog_models_make_active
  ON catalog_models(make_id, is_active, sort_order, name_en);

CREATE TABLE IF NOT EXISTS catalog_generations (
  id TEXT PRIMARY KEY,
  model_id TEXT NOT NULL REFERENCES catalog_models(id) ON DELETE CASCADE,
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
CREATE INDEX IF NOT EXISTS idx_catalog_generations_model_active
  ON catalog_generations(model_id, is_active, sort_order, year_from);

CREATE TABLE IF NOT EXISTS catalog_engine_variants (
  id TEXT PRIMARY KEY,
  generation_id TEXT NOT NULL REFERENCES catalog_generations(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL DEFAULT '',
  name_en TEXT NOT NULL,
  engine_cc INTEGER CHECK(engine_cc IS NULL OR engine_cc BETWEEN 50 AND 20000),
  engine_code TEXT NOT NULL DEFAULT '',
  fuel_type TEXT NOT NULL DEFAULT 'petrol'
    CHECK(fuel_type IN ('petrol','diesel','hybrid','electric','other')),
  transmission TEXT NOT NULL DEFAULT 'other'
    CHECK(transmission IN ('manual','automatic','cvt','dual_clutch','other')),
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
CREATE INDEX IF NOT EXISTS idx_catalog_engines_generation_active
  ON catalog_engine_variants(generation_id, is_active, sort_order, engine_cc);

CREATE TABLE IF NOT EXISTS product_vehicle_fitments (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  generation_id TEXT NOT NULL REFERENCES catalog_generations(id) ON DELETE RESTRICT,
  engine_variant_id TEXT REFERENCES catalog_engine_variants(id) ON DELETE RESTRICT,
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
CREATE INDEX IF NOT EXISTS idx_product_vehicle_fitments_product_status
  ON product_vehicle_fitments(product_id, verification_status);
CREATE INDEX IF NOT EXISTS idx_product_vehicle_fitments_generation_status
  ON product_vehicle_fitments(generation_id, verification_status);
CREATE INDEX IF NOT EXISTS idx_product_vehicle_fitments_engine_status
  ON product_vehicle_fitments(engine_variant_id, verification_status);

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

ALTER TABLE products ADD COLUMN category_id TEXT
  REFERENCES product_categories(id) ON DELETE SET NULL;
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

-- Initial Egyptian-market manufacturer directory. Models and generations are
-- intentionally added only after their market/year specifications are checked.
INSERT OR IGNORE INTO catalog_makes(id,name_ar,name_en,slug,market_scope,source_title,sort_order) VALUES
 ('make-chevrolet','شيفروليه','Chevrolet','chevrolet','egypt','Initial Egyptian-market manufacturer directory',10),
 ('make-hyundai','هيونداي','Hyundai','hyundai','egypt','Initial Egyptian-market manufacturer directory',20),
 ('make-mercedes-benz','مرسيدس بنز','Mercedes-Benz','mercedes-benz','egypt','Initial Egyptian-market manufacturer directory',30),
 ('make-toyota','تويوتا','Toyota','toyota','egypt','Initial Egyptian-market manufacturer directory',40),
 ('make-honda','هوندا','Honda','honda','egypt','Initial Egyptian-market manufacturer directory',50),
 ('make-kia','كيا','Kia','kia','egypt','Initial Egyptian-market manufacturer directory',60),
 ('make-opel','أوبل','Opel','opel','egypt','Initial Egyptian-market manufacturer directory',70),
 ('make-nissan','نيسان','Nissan','nissan','egypt','Initial Egyptian-market manufacturer directory',80),
 ('make-renault','رينو','Renault','renault','egypt','Initial Egyptian-market manufacturer directory',90),
 ('make-peugeot','بيجو','Peugeot','peugeot','egypt','Initial Egyptian-market manufacturer directory',100),
 ('make-mitsubishi','ميتسوبيشي','Mitsubishi','mitsubishi','egypt','Initial Egyptian-market manufacturer directory',110),
 ('make-suzuki','سوزوكي','Suzuki','suzuki','egypt','Initial Egyptian-market manufacturer directory',120),
 ('make-skoda','سكودا','Skoda','skoda','egypt','Initial Egyptian-market manufacturer directory',130),
 ('make-volkswagen','فولكس فاجن','Volkswagen','volkswagen','egypt','Initial Egyptian-market manufacturer directory',140),
 ('make-fiat','فيات','Fiat','fiat','egypt','Initial Egyptian-market manufacturer directory',150);
