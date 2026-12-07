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

-- Small verified starter sample carried forward from the previous Preview catalogue.
-- The Mercedes entry is explicitly marked as an import-market reference, not a
-- claim that this exact variant was an official Egyptian-market specification.
INSERT OR IGNORE INTO catalog_models(id,make_id,name_ar,name_en,slug,market_scope,source_title,source_url,sort_order) VALUES
 ('model-chevrolet-aveo','make-chevrolet','أفيو','Aveo','aveo','egypt','Chevrolet Egypt / Middle East 2019 Aveo brochure','https://www.chevroletarabia.com/content/dam/chevrolet/middle-east/egypt/english/index/cars/2019-aveo/mov/02-pdfs/aveo.pdf',10),
 ('model-hyundai-elantra-ad','make-hyundai','إلنترا AD','Elantra AD','elantra-ad','egypt','Hyundai Egypt Elantra AD brochure','https://hyundai-egypt.net/wp-content/uploads/2024/08/Elantra-AD-Brochure_updated.pdf',10),
 ('model-mercedes-c-class-w205','make-mercedes-benz','الفئة C W205','C-Class W205','c-class-w205','import','Mercedes-Benz C-Class technical environmental certificate; import-market variant needs confirmation','https://group.mercedes-benz.com/documents/sustainability/product/daimler-environmental-certificate-mb-c-class.pdf',10);

INSERT OR IGNORE INTO catalog_generations(id,model_id,name_ar,name_en,slug,year_from,year_to,market_scope,source_title,source_url,sort_order) VALUES
 ('generation-chevrolet-aveo-2018-2020','model-chevrolet-aveo','أفيو 2018–2020','Aveo 2018–2020','2018-2020',2018,2020,'egypt','Chevrolet Egypt / Middle East 2019 Aveo brochure','https://www.chevroletarabia.com/content/dam/chevrolet/middle-east/egypt/english/index/cars/2019-aveo/mov/02-pdfs/aveo.pdf',10),
 ('generation-hyundai-elantra-ad-2024-2026','model-hyundai-elantra-ad','إلنترا AD 2024–2026','Elantra AD 2024–2026','2024-2026',2024,2026,'egypt','Hyundai Egypt Elantra AD brochure','https://hyundai-egypt.net/wp-content/uploads/2024/08/Elantra-AD-Brochure_updated.pdf',10),
 ('generation-mercedes-c180-w205-2015','model-mercedes-c-class-w205','C180 W205 2015','C180 W205 2015','2015',2015,2015,'import','Mercedes-Benz C-Class technical environmental certificate; confirm exact import variant','https://group.mercedes-benz.com/documents/sustainability/product/daimler-environmental-certificate-mb-c-class.pdf',10);

INSERT OR IGNORE INTO catalog_engine_variants(id,generation_id,name_ar,name_en,engine_cc,engine_code,fuel_type,transmission,year_from,year_to,market_scope,source_title,source_url,sort_order) VALUES
 ('engine-aveo-1498-manual','generation-chevrolet-aveo-2018-2020','1.5 لتر بنزين · مانيوال','1.5L Petrol · Manual',1498,'','petrol','manual',2018,2020,'egypt','Chevrolet Egypt / Middle East 2019 Aveo brochure','https://www.chevroletarabia.com/content/dam/chevrolet/middle-east/egypt/english/index/cars/2019-aveo/mov/02-pdfs/aveo.pdf',10),
 ('engine-aveo-1498-automatic','generation-chevrolet-aveo-2018-2020','1.5 لتر بنزين · أوتوماتيك','1.5L Petrol · Automatic',1498,'','petrol','automatic',2018,2020,'egypt','Chevrolet Egypt / Middle East 2019 Aveo brochure','https://www.chevroletarabia.com/content/dam/chevrolet/middle-east/egypt/english/index/cars/2019-aveo/mov/02-pdfs/aveo.pdf',20),
 ('engine-elantra-ad-1600','generation-hyundai-elantra-ad-2024-2026','1.6 MPI بنزين','1.6 MPI Petrol',1600,'','petrol','automatic',2024,2026,'egypt','Hyundai Egypt Elantra AD brochure; confirm exact model-year availability','https://hyundai-egypt.net/wp-content/uploads/2024/08/Elantra-AD-Brochure_updated.pdf',10),
 ('engine-mercedes-c180-1595','generation-mercedes-c180-w205-2015','1.595 لتر بنزين · C180','1.595L Petrol · C180',1595,'','petrol','other',2015,2015,'import','Mercedes-Benz C-Class technical environmental certificate; confirm exact import-market variant','https://group.mercedes-benz.com/documents/sustainability/product/daimler-environmental-certificate-mb-c-class.pdf',10);

INSERT OR IGNORE INTO product_categories
  (id,name_ar,name_en,slug,applies_to,sort_order)
VALUES
  ('cat-workshop-supplies','معدات ومستلزمات الورش','Workshop Equipment & Supplies','workshop-supplies','workshop',90);

-- Normalize product image storage across environments. This safely handles both
-- the legacy one-image table and the already-upgraded ordered gallery schema.
ALTER TABLE product_images RENAME TO product_images_legacy;
CREATE TABLE product_images (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL CHECK(content_type IN ('image/jpeg','image/png','image/webp')),
  byte_size INTEGER NOT NULL CHECK(byte_size>0 AND byte_size<=1000000),
  image_data BLOB NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT INTO product_images(id,product_id,content_type,byte_size,image_data,sort_order,created_at)
 SELECT id,product_id,content_type,byte_size,image_data,0,created_at FROM product_images_legacy;
DROP TABLE product_images_legacy;
CREATE INDEX IF NOT EXISTS idx_product_images_product_order
  ON product_images(product_id,sort_order,id);
