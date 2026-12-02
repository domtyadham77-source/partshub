PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS vehicle_brands (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  logo_url TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS vehicle_models (
  id TEXT PRIMARY KEY,
  brand_id TEXT NOT NULL REFERENCES vehicle_brands(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug TEXT NOT NULL,
  year_from INTEGER,
  year_to INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(brand_id, slug),
  CHECK(year_from IS NULL OR year_from BETWEEN 1900 AND 2100),
  CHECK(year_to IS NULL OR year_to BETWEEN 1900 AND 2100),
  CHECK(year_from IS NULL OR year_to IS NULL OR year_to >= year_from)
);

CREATE TABLE IF NOT EXISTS vehicle_variants (
  id TEXT PRIMARY KEY,
  model_id TEXT NOT NULL REFERENCES vehicle_models(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL DEFAULT '',
  name_en TEXT NOT NULL DEFAULT '',
  engine_cc INTEGER NOT NULL CHECK(engine_cc BETWEEN 50 AND 20000),
  transmission TEXT NOT NULL CHECK(transmission IN ('manual','automatic','cvt','dual_clutch','other')),
  fuel_type TEXT NOT NULL DEFAULT 'petrol' CHECK(fuel_type IN ('petrol','diesel','hybrid','electric','other')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(model_id, engine_cc, transmission, fuel_type)
);

CREATE INDEX IF NOT EXISTS idx_vehicle_brands_active_sort ON vehicle_brands(is_active, sort_order, name_en);
CREATE INDEX IF NOT EXISTS idx_vehicle_models_brand_active ON vehicle_models(brand_id, is_active, sort_order, name_en);
CREATE INDEX IF NOT EXISTS idx_vehicle_variants_model_active ON vehicle_variants(model_id, is_active, sort_order, engine_cc);

INSERT OR IGNORE INTO vehicle_brands(id,name_ar,name_en,slug,sort_order) VALUES
('brand-chevrolet','شيفروليه','Chevrolet','chevrolet',10),
('brand-hyundai','هيونداي','Hyundai','hyundai',20),
('brand-mercedes','مرسيدس بنز','Mercedes-Benz','mercedes-benz',30),
('brand-toyota','تويوتا','Toyota','toyota',40),
('brand-honda','هوندا','Honda','honda',50),
('brand-kia','كيا','Kia','kia',60),
('brand-opel','أوبل','Opel','opel',70),
('brand-nissan','نيسان','Nissan','nissan',80),
('brand-renault','رينو','Renault','renault',90),
('brand-peugeot','بيجو','Peugeot','peugeot',100),
('brand-mitsubishi','ميتسوبيشي','Mitsubishi','mitsubishi',110),
('brand-suzuki','سوزوكي','Suzuki','suzuki',120),
('brand-skoda','سكودا','Skoda','skoda',130),
('brand-volkswagen','فولكس فاجن','Volkswagen','volkswagen',140),
('brand-fiat','فيات','Fiat','fiat',150);

ALTER TABLE products ADD COLUMN vehicle_variant_id TEXT REFERENCES vehicle_variants(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_products_vehicle_variant ON products(vehicle_variant_id,status);
