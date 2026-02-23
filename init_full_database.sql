-- =================================================================
-- FULL SYSTEM INITIALIZATION (V10.0) - BUILD FROM SCRATCH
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

-- Brands
CREATE TABLE IF NOT EXISTS brands (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    country_of_origin TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Branches
CREATE TABLE IF NOT EXISTS branches (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT UNIQUE,
    area_id UUID REFERENCES areas(id),
    manager_id UUID, 
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Fault Categories
CREATE TABLE IF NOT EXISTS fault_categories (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    priority_level TEXT DEFAULT 'medium',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Maintenance Assets
CREATE TABLE IF NOT EXISTS maintenance_assets (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    serial_number TEXT,
    model TEXT,
    branch_id UUID REFERENCES branches(id),
    status TEXT DEFAULT 'active',
    purchase_date DATE,
    notes TEXT,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Profiles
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

-- Tickets
CREATE TABLE IF NOT EXISTS tickets (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    ticket_number SERIAL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'open',
    priority TEXT DEFAULT 'medium',
    branch_id UUID REFERENCES branches(id),
    asset_id UUID REFERENCES maintenance_assets(id),
    category_id UUID REFERENCES fault_categories(id),
    created_by UUID REFERENCES auth.users(id),
    assigned_to UUID REFERENCES auth.users(id),
    reported_lat DOUBLE PRECISION,
    reported_lng DOUBLE PRECISION,
    started_lat DOUBLE PRECISION,
    started_lng DOUBLE PRECISION,
    resolved_lat DOUBLE PRECISION,
    resolved_lng DOUBLE PRECISION,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    closed_at TIMESTAMP WITH TIME ZONE,
    image_before TEXT,
    image_after TEXT,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    rating_comment TEXT
);

-- Inventory
CREATE TABLE IF NOT EXISTS inventory (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    sku TEXT UNIQUE NOT NULL,
    quantity INTEGER DEFAULT 0,
    min_level INTEGER DEFAULT 5,
    unit_price DECIMAL(10, 2),
    category TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Inventory Transactions
CREATE TABLE IF NOT EXISTS inventory_transactions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    item_id UUID REFERENCES inventory(id),
    ticket_id UUID REFERENCES tickets(id),
    technician_id UUID REFERENCES auth.users(id),
    quantity INTEGER NOT NULL,
    transaction_type TEXT CHECK (transaction_type IN ('usage', 'restock', 'adjustment')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Create Views

DROP VIEW IF EXISTS ticket_evaluations_view;
CREATE OR REPLACE VIEW ticket_evaluations_view AS
SELECT 
    t.id,
    t.ticket_number,
    t.rating,
    t.rating_comment,
    t.closed_at,
    p.full_name as technician_name,
    b.name as branch_name
FROM tickets t
LEFT JOIN profiles p ON t.assigned_to = p.id
LEFT JOIN branches b ON t.branch_id = b.id
WHERE t.status = 'closed' AND t.rating IS NOT NULL;

-- 5. Seed UI Schemas (The Maps)

INSERT INTO ui_schemas (table_name, form_config, list_config) VALUES
(
    'sectors',
    '{"title": "إدارة القطاعات", "fields": [{"key": "name", "label": "اسم القطاع", "type": "text", "required": true}, {"key": "manager_name", "label": "مدير القطاع", "type": "text"}, {"key": "is_active", "label": "نشط", "type": "boolean"}]}',
    '{"title": "قائمة القطاعات", "columns": [{"key": "name", "label": "القطاع", "type": "text"}, {"key": "manager_name", "label": "المدير", "type": "text"}, {"key": "is_active", "label": "الحالة", "type": "boolean"}]}'
),
(
    'areas',
    '{"title": "إدارة المناطق", "fields": [{"key": "name", "label": "اسم المنطقة", "type": "text", "required": true}, {"key": "city", "label": "المدينة", "type": "text", "required": true}, {"key": "sector_id", "label": "القطاع التابع له", "type": "select", "dataSource": "sectors", "required": true}]}',
    '{"title": "قائمة المناطق", "columns": [{"key": "name", "label": "المنطقة", "type": "text"}, {"key": "city", "label": "المدينة", "type": "text"}]}'
),
(
    'brands',
    '{"title": "إدارة العلامات التجارية", "fields": [{"key": "name", "label": "اسم العلامة", "type": "text", "required": true}, {"key": "country_of_origin", "label": "بلد المنشأ", "type": "text"}]}',
    '{"title": "قائمة العلامات التجارية", "columns": [{"key": "name", "label": "الاسم", "type": "text"}, {"key": "country_of_origin", "label": "المنشأ", "type": "text"}]}'
),
(
    'branches',
    '{"title": "إدارة الفروع", "fields": [{"key": "name", "label": "اسم الفرع", "type": "text", "required": true}, {"key": "code", "label": "كود الفرع", "type": "text", "required": true}, {"key": "area_id", "label": "المنطقة", "type": "select", "dataSource": "areas", "required": true}, {"key": "latitude", "label": "دائرة العرض (Lat)", "type": "number", "required": true}, {"key": "longitude", "label": "خط الطول (Lng)", "type": "number", "required": true}, {"key": "is_active", "label": "نشط", "type": "boolean"}]}',
    '{"title": "قائمة الفروع", "columns": [{"key": "name", "label": "الفرع", "type": "text"}, {"key": "code", "label": "الكود", "type": "text"}, {"key": "is_active", "label": "الحالة", "type": "boolean"}]}'
),
(
    'fault_categories',
    '{"title": "تصنيفات الأعطال", "fields": [{"key": "name", "label": "اسم التصنيف", "type": "text", "required": true}, {"key": "priority_level", "label": "الأولوية", "type": "select", "options": ["low", "medium", "high", "critical"], "required": true}, {"key": "description", "label": "الوصف", "type": "textarea"}]}',
    '{"title": "قائمة التصنيفات", "columns": [{"key": "name", "label": "التصنيف", "type": "text"}, {"key": "priority_level", "label": "الأولوية", "type": "badge", "variant": "priority"}]}'
),
(
    'maintenance_assets',
    '{"title": "إدارة الأصول", "fields": [{"key": "name", "label": "اسم الأصل", "type": "text", "required": true}, {"key": "serial_number", "label": "الرقم التسلسلي", "type": "text", "required": true}, {"key": "branch_id", "label": "الفرع المالك", "type": "select", "dataSource": "branches", "required": true}, {"key": "status", "label": "الحالة", "type": "select", "options": ["active", "maintenance", "retired"], "required": true}, {"key": "model", "label": "الموديل", "type": "text"}, {"key": "purchase_date", "label": "تاريخ الشراء", "type": "date"}, {"key": "notes", "label": "ملاحظات", "type": "textarea"}]}',
    '{"title": "قائمة الأصول", "columns": [{"key": "name", "label": "الأصل", "type": "text"}, {"key": "serial_number", "label": "S/N", "type": "text"}, {"key": "status", "label": "الحالة", "type": "badge", "variant": "status"}, {"key": "purchase_date", "label": "تاريخ الشراء", "type": "date"}]}'
),
(
    'tickets',
    '{"title": "إدارة البلاغات", "fields": [{"key": "title", "label": "عنوان البلاغ", "type": "text", "required": true}, {"key": "branch_id", "label": "الفرع", "type": "select", "dataSource": "branches", "required": true}, {"key": "asset_id", "label": "الأصل المعطل", "type": "select", "dataSource": "maintenance_assets", "required": true}, {"key": "category_id", "label": "نوع العطل", "type": "select", "dataSource": "fault_categories", "required": true}, {"key": "priority", "label": "الأولوية", "type": "select", "options": ["low", "medium", "high", "critical"], "required": true}, {"key": "description", "label": "وصف المشكلة", "type": "textarea", "required": true}]}',
    '{"title": "قائمة البلاغات", "columns": [{"key": "ticket_number", "label": "رقم البلاغ", "type": "text"}, {"key": "title", "label": "العنوان", "type": "text"}, {"key": "status", "label": "الحالة", "type": "badge", "variant": "status"}, {"key": "priority", "label": "الأولوية", "type": "badge", "variant": "priority"}, {"key": "created_at", "label": "تاريخ الإبلاغ", "type": "date"}]}'
),
(
    'inventory',
    '{"title": "إدارة المخزون", "fields": [{"key": "name", "label": "اسم القطعة", "type": "text", "required": true}, {"key": "sku", "label": "كود الصنف (SKU)", "type": "text", "required": true}, {"key": "quantity", "label": "الكمية الحالية", "type": "number", "required": true}, {"key": "min_level", "label": "حد الطلب", "type": "number", "required": true}, {"key": "unit_price", "label": "سعر الوحدة", "type": "number", "required": true}, {"key": "category", "label": "التصنيف", "type": "text"}]}',
    '{"title": "المخزون المركزي", "columns": [{"key": "sku", "label": "SKU", "type": "text"}, {"key": "name", "label": "الصنف", "type": "text"}, {"key": "quantity", "label": "الرصيد", "type": "number"}, {"key": "unit_price", "label": "السعر", "type": "number"}]}'
),
(
    'profiles',
    '{"title": "إدارة الموظفين", "fields": [{"key": "full_name", "label": "الاسم الكامل", "type": "text", "required": true}, {"key": "employee_code", "label": "كود الموظف", "type": "text", "required": true}, {"key": "role", "label": "الدور الوظيفي", "type": "select", "options": ["admin", "manager", "technician"], "required": true}, {"key": "branch_id", "label": "الفرع (للمديرين)", "type": "select", "dataSource": "branches"}, {"key": "sector_id", "label": "القطاع (للفنيين)", "type": "select", "dataSource": "sectors"}]}',
    '{"title": "قائمة الموظفين", "columns": [{"key": "full_name", "label": "الاسم", "type": "text"}, {"key": "role", "label": "الدور", "type": "badge", "variant": "status"}, {"key": "employee_code", "label": "الكود", "type": "text"}]}'
),
(
    'ticket_evaluations_view',
    '{"title": "تقييمات الجودة", "fields": []}',
    '{"title": "سجل التقييمات", "columns": [{"key": "ticket_number", "label": "رقم البلاغ", "type": "text"}, {"key": "technician_name", "label": "الفني", "type": "text"}, {"key": "branch_name", "label": "الفرع", "type": "text"}, {"key": "rating", "label": "التقييم", "type": "badge", "variant": "priority"}, {"key": "rating_comment", "label": "ملاحظات المدير", "type": "text"}, {"key": "closed_at", "label": "تاريخ الإغلاق", "type": "date"}]}'
)
ON CONFLICT (table_name) 
DO UPDATE SET 
    form_config = EXCLUDED.form_config,
    list_config = EXCLUDED.list_config;

-- 6. Enable RLS and Grant Permissions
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

ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Tickets" ON tickets FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Inventory" ON inventory FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Transactions" ON inventory_transactions FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Profiles" ON profiles FOR ALL USING (auth.role() = 'authenticated');

GRANT SELECT ON ticket_evaluations_view TO anon;
GRANT SELECT ON ticket_evaluations_view TO authenticated;
GRANT SELECT ON ticket_evaluations_view TO service_role;
