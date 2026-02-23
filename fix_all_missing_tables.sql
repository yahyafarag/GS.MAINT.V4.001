-- ==========================================
-- 1. إصلاح جدول القطاعات (Sectors)
-- ==========================================
CREATE TABLE IF NOT EXISTS sectors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  name TEXT NOT NULL,
  manager_name TEXT,
  is_active BOOLEAN DEFAULT true
);

ALTER TABLE sectors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable all access for authenticated users" ON sectors FOR ALL USING (auth.role() = 'authenticated');

INSERT INTO ui_schemas (table_name, form_config, list_config)
VALUES (
  'sectors',
  '{
    "title": "إدارة القطاعات",
    "fields": [
      {"key": "name", "label": "اسم القطاع", "type": "text", "required": true},
      {"key": "manager_name", "label": "مدير القطاع", "type": "text", "required": false},
      {"key": "is_active", "label": "نشط", "type": "boolean", "required": false}
    ]
  }'::jsonb,
  '{
    "title": "قائمة القطاعات",
    "columns": [
      {"key": "name", "label": "القطاع", "type": "text"},
      {"key": "manager_name", "label": "المدير المسؤول", "type": "text"},
      {"key": "is_active", "label": "الحالة", "type": "boolean"}
    ]
  }'::jsonb
) ON CONFLICT (table_name) DO UPDATE SET form_config = EXCLUDED.form_config, list_config = EXCLUDED.list_config;


-- ==========================================
-- 2. إصلاح جدول المناطق (Areas)
-- ==========================================
CREATE TABLE IF NOT EXISTS areas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  name TEXT NOT NULL,
  sector_id UUID REFERENCES sectors(id),
  city TEXT
);

ALTER TABLE areas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable all access for authenticated users" ON areas FOR ALL USING (auth.role() = 'authenticated');

INSERT INTO ui_schemas (table_name, form_config, list_config)
VALUES (
  'areas',
  '{
    "title": "إدارة المناطق",
    "fields": [
      {"key": "name", "label": "اسم المنطقة", "type": "text", "required": true},
      {"key": "city", "label": "المدينة", "type": "text", "required": true},
      {"key": "sector_id", "label": "القطاع التابع له", "type": "select", "dataSource": "sectors", "required": true}
    ]
  }'::jsonb,
  '{
    "title": "قائمة المناطق",
    "columns": [
      {"key": "name", "label": "المنطقة", "type": "text"},
      {"key": "city", "label": "المدينة", "type": "text"}
    ]
  }'::jsonb
) ON CONFLICT (table_name) DO UPDATE SET form_config = EXCLUDED.form_config, list_config = EXCLUDED.list_config;


-- ==========================================
-- 3. إصلاح جدول العلامات التجارية (Brands)
-- ==========================================
CREATE TABLE IF NOT EXISTS brands (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  name TEXT NOT NULL,
  country_of_origin TEXT,
  supplier_contact TEXT
);

ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable all access for authenticated users" ON brands FOR ALL USING (auth.role() = 'authenticated');

INSERT INTO ui_schemas (table_name, form_config, list_config)
VALUES (
  'brands',
  '{
    "title": "إدارة العلامات التجارية",
    "fields": [
      {"key": "name", "label": "اسم العلامة التجارية", "type": "text", "required": true},
      {"key": "country_of_origin", "label": "بلد المنشأ", "type": "text", "required": false},
      {"key": "supplier_contact", "label": "بيانات المورد", "type": "text", "required": false}
    ]
  }'::jsonb,
  '{
    "title": "قائمة العلامات التجارية",
    "columns": [
      {"key": "name", "label": "الاسم", "type": "text"},
      {"key": "country_of_origin", "label": "المنشأ", "type": "text"}
    ]
  }'::jsonb
) ON CONFLICT (table_name) DO UPDATE SET form_config = EXCLUDED.form_config, list_config = EXCLUDED.list_config;


-- ==========================================
-- 4. إصلاح جدول تصنيفات الأعطال (Fault Categories)
-- ==========================================
CREATE TABLE IF NOT EXISTS fault_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  name TEXT NOT NULL,
  description TEXT,
  priority_level TEXT DEFAULT 'medium'
);

ALTER TABLE fault_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable all access for authenticated users" ON fault_categories FOR ALL USING (auth.role() = 'authenticated');

INSERT INTO ui_schemas (table_name, form_config, list_config)
VALUES (
  'fault_categories',
  '{
    "title": "تصنيفات الأعطال",
    "fields": [
      {"key": "name", "label": "اسم التصنيف", "type": "text", "required": true},
      {"key": "priority_level", "label": "مستوى الأولوية الافتراضي", "type": "select", "options": ["low", "medium", "high", "critical"], "required": true},
      {"key": "description", "label": "وصف المشكلة", "type": "textarea", "required": false}
    ]
  }'::jsonb,
  '{
    "title": "قائمة تصنيفات الأعطال",
    "columns": [
      {"key": "name", "label": "التصنيف", "type": "text"},
      {"key": "priority_level", "label": "الأولوية", "type": "badge", "variant": "priority"}
    ]
  }'::jsonb
) ON CONFLICT (table_name) DO UPDATE SET form_config = EXCLUDED.form_config, list_config = EXCLUDED.list_config;


-- ==========================================
-- 5. إصلاح جدول الأصول (Maintenance Assets)
-- ==========================================
CREATE TABLE IF NOT EXISTS maintenance_assets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  name TEXT NOT NULL,
  serial_number TEXT,
  model TEXT,
  purchase_date DATE,
  status TEXT DEFAULT 'active',
  location TEXT,
  notes TEXT,
  image_url TEXT
);

ALTER TABLE maintenance_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable all access for authenticated users" ON maintenance_assets FOR ALL USING (auth.role() = 'authenticated');

INSERT INTO ui_schemas (table_name, form_config, list_config)
VALUES (
  'maintenance_assets',
  '{
    "title": "إدارة الأصول والمعدات",
    "fields": [
      {"key": "name", "label": "اسم المعدة / الأصل", "type": "text", "required": true},
      {"key": "serial_number", "label": "الرقم التسلسلي", "type": "text", "required": true},
      {"key": "model", "label": "الموديل / الطراز", "type": "text", "required": false},
      {"key": "status", "label": "الحالة التشغيلية", "type": "select", "required": true, "options": ["active", "maintenance", "retired"]},
      {"key": "location", "label": "الموقع / الفرع", "type": "text", "required": true},
      {"key": "purchase_date", "label": "تاريخ الشراء", "type": "date", "required": false},
      {"key": "notes", "label": "ملاحظات إضافية", "type": "textarea", "required": false}
    ]
  }'::jsonb,
  '{
    "title": "قائمة الأصول",
    "columns": [
      {"key": "name", "label": "اسم الأصل", "type": "text"},
      {"key": "serial_number", "label": "S/N", "type": "text"},
      {"key": "status", "label": "الحالة", "type": "badge", "variant": "status"},
      {"key": "location", "label": "الموقع", "type": "text"},
      {"key": "purchase_date", "label": "تاريخ الشراء", "type": "date"}
    ]
  }'::jsonb
) ON CONFLICT (table_name) DO UPDATE SET form_config = EXCLUDED.form_config, list_config = EXCLUDED.list_config;
