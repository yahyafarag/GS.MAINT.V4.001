-- =================================================================
-- MASTER SCRIPT: SOVEREIGN ENGINE BOOTSTRAP (V10.0)
-- =================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create UI Schemas Table (The Brain)
CREATE TABLE IF NOT EXISTS ui_schemas (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    table_name TEXT UNIQUE NOT NULL,
    form_config JSONB NOT NULL,
    list_config JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create Core Tables (The Body)

-- Brands
CREATE TABLE IF NOT EXISTS brands (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    country_of_origin TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sectors
CREATE TABLE IF NOT EXISTS sectors (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    manager_name TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Areas
CREATE TABLE IF NOT EXISTS areas (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    city TEXT,
    sector_id UUID REFERENCES sectors(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Branches (Geo-Anchored)
CREATE TABLE IF NOT EXISTS branches (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT UNIQUE,
    area_id UUID REFERENCES areas(id),
    manager_id UUID, -- Links to profiles
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Fault Categories
CREATE TABLE IF NOT EXISTS fault_categories (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    priority_level TEXT DEFAULT 'medium', -- low, medium, high, critical
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Maintenance Assets (The Money)
CREATE TABLE IF NOT EXISTS maintenance_assets (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    serial_number TEXT,
    model TEXT,
    branch_id UUID REFERENCES branches(id),
    status TEXT DEFAULT 'active', -- active, maintenance, retired
    purchase_date DATE,
    notes TEXT,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Profiles (The Trust Model)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    full_name TEXT,
    role TEXT CHECK (role IN ('admin', 'manager', 'technician')),
    employee_code TEXT UNIQUE,
    sector_id UUID REFERENCES sectors(id),
    area_id UUID REFERENCES areas(id),
    branch_id UUID REFERENCES branches(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Seed UI Schemas (The Maps)

INSERT INTO ui_schemas (table_name, form_config, list_config) VALUES
(
    'sectors',
    '{
        "title": "إدارة القطاعات",
        "fields": [
            {"key": "name", "label": "اسم القطاع", "type": "text", "required": true},
            {"key": "manager_name", "label": "مدير القطاع", "type": "text"},
            {"key": "is_active", "label": "نشط", "type": "boolean"}
        ]
    }',
    '{
        "title": "قائمة القطاعات",
        "columns": [
            {"key": "name", "label": "القطاع", "type": "text"},
            {"key": "manager_name", "label": "المدير", "type": "text"},
            {"key": "is_active", "label": "الحالة", "type": "boolean"}
        ]
    }'
),
(
    'areas',
    '{
        "title": "إدارة المناطق",
        "fields": [
            {"key": "name", "label": "اسم المنطقة", "type": "text", "required": true},
            {"key": "city", "label": "المدينة", "type": "text", "required": true},
            {"key": "sector_id", "label": "القطاع التابع له", "type": "select", "dataSource": "sectors", "required": true}
        ]
    }',
    '{
        "title": "قائمة المناطق",
        "columns": [
            {"key": "name", "label": "المنطقة", "type": "text"},
            {"key": "city", "label": "المدينة", "type": "text"}
        ]
    }'
),
(
    'brands',
    '{
        "title": "إدارة العلامات التجارية",
        "fields": [
            {"key": "name", "label": "اسم العلامة", "type": "text", "required": true},
            {"key": "country_of_origin", "label": "بلد المنشأ", "type": "text"}
        ]
    }',
    '{
        "title": "قائمة العلامات التجارية",
        "columns": [
            {"key": "name", "label": "الاسم", "type": "text"},
            {"key": "country_of_origin", "label": "المنشأ", "type": "text"}
        ]
    }'
),
(
    'branches',
    '{
        "title": "إدارة الفروع",
        "fields": [
            {"key": "name", "label": "اسم الفرع", "type": "text", "required": true},
            {"key": "code", "label": "كود الفرع", "type": "text", "required": true},
            {"key": "area_id", "label": "المنطقة", "type": "select", "dataSource": "areas", "required": true},
            {"key": "latitude", "label": "دائرة العرض (Lat)", "type": "number", "required": true},
            {"key": "longitude", "label": "خط الطول (Lng)", "type": "number", "required": true},
            {"key": "is_active", "label": "نشط", "type": "boolean"}
        ]
    }',
    '{
        "title": "قائمة الفروع",
        "columns": [
            {"key": "name", "label": "الفرع", "type": "text"},
            {"key": "code", "label": "الكود", "type": "text"},
            {"key": "is_active", "label": "الحالة", "type": "boolean"}
        ]
    }'
),
(
    'fault_categories',
    '{
        "title": "تصنيفات الأعطال",
        "fields": [
            {"key": "name", "label": "اسم التصنيف", "type": "text", "required": true},
            {"key": "priority_level", "label": "الأولوية", "type": "select", "options": ["low", "medium", "high", "critical"], "required": true},
            {"key": "description", "label": "الوصف", "type": "textarea"}
        ]
    }',
    '{
        "title": "قائمة التصنيفات",
        "columns": [
            {"key": "name", "label": "التصنيف", "type": "text"},
            {"key": "priority_level", "label": "الأولوية", "type": "badge", "variant": "priority"}
        ]
    }'
),
(
    'maintenance_assets',
    '{
        "title": "إدارة الأصول",
        "fields": [
            {"key": "name", "label": "اسم الأصل", "type": "text", "required": true},
            {"key": "serial_number", "label": "الرقم التسلسلي", "type": "text", "required": true},
            {"key": "branch_id", "label": "الفرع المالك", "type": "select", "dataSource": "branches", "required": true},
            {"key": "status", "label": "الحالة", "type": "select", "options": ["active", "maintenance", "retired"], "required": true},
            {"key": "model", "label": "الموديل", "type": "text"},
            {"key": "purchase_date", "label": "تاريخ الشراء", "type": "date"},
            {"key": "notes", "label": "ملاحظات", "type": "textarea"}
        ]
    }',
    '{
        "title": "قائمة الأصول",
        "columns": [
            {"key": "name", "label": "الأصل", "type": "text"},
            {"key": "serial_number", "label": "S/N", "type": "text"},
            {"key": "status", "label": "الحالة", "type": "badge", "variant": "status"},
            {"key": "purchase_date", "label": "تاريخ الشراء", "type": "date"}
        ]
    }'
),
(
    'profiles',
    '{
        "title": "إدارة فريق العمل",
        "fields": [
            {"key": "full_name", "label": "الاسم الكامل", "type": "text", "required": true},
            {"key": "employee_code", "label": "كود الموظف", "type": "text", "required": true},
            {"key": "role", "label": "الدور الوظيفي", "type": "select", "options": ["admin", "manager", "technician"], "required": true},
            {"key": "sector_id", "label": "القطاع", "type": "select", "dataSource": "sectors"},
            {"key": "area_id", "label": "المنطقة", "type": "select", "dataSource": "areas"},
            {"key": "branch_id", "label": "الفرع", "type": "select", "dataSource": "branches"}
        ]
    }',
    '{
        "title": "قائمة فريق العمل",
        "columns": [
            {"key": "full_name", "label": "الاسم", "type": "text"},
            {"key": "employee_code", "label": "الكود", "type": "text"},
            {"key": "role", "label": "الدور", "type": "badge", "variant": "status"}
        ]
    }'
)
ON CONFLICT (table_name) 
DO UPDATE SET 
    form_config = EXCLUDED.form_config,
    list_config = EXCLUDED.list_config;

-- 5. Enable RLS (Security)
ALTER TABLE ui_schemas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Read UI Schemas" ON ui_schemas FOR SELECT USING (true);

ALTER TABLE sectors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Sectors" ON sectors FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE areas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Areas" ON areas FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Brands" ON brands FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Branches" ON branches FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE fault_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Categories" ON fault_categories FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE maintenance_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Assets" ON maintenance_assets FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Profiles" ON profiles FOR ALL USING (auth.role() = 'authenticated');
