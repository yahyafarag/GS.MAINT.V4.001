-- =================================================================
-- OPERATIONS MODULE: TICKETS & INVENTORY (V10.0)
-- =================================================================

-- 1. Tickets Table (The Core Transaction)
CREATE TABLE IF NOT EXISTS tickets (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    ticket_number SERIAL, -- Auto-incrementing readable ID
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'open', -- open, assigned, in_progress, resolved, closed
    priority TEXT DEFAULT 'medium',
    
    -- Relationships
    branch_id UUID REFERENCES branches(id),
    asset_id UUID REFERENCES maintenance_assets(id),
    category_id UUID REFERENCES fault_categories(id),
    
    -- People
    created_by UUID REFERENCES auth.users(id), -- Branch Manager
    assigned_to UUID REFERENCES auth.users(id), -- Technician
    
    -- Geo-Sovereignty (The Radar)
    reported_lat DOUBLE PRECISION,
    reported_lng DOUBLE PRECISION,
    started_lat DOUBLE PRECISION,
    started_lng DOUBLE PRECISION,
    resolved_lat DOUBLE PRECISION,
    resolved_lng DOUBLE PRECISION,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    closed_at TIMESTAMP WITH TIME ZONE,
    
    -- Evidence
    image_before TEXT,
    image_after TEXT,
    
    -- Rating (The Judge)
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    rating_comment TEXT
);

-- 2. Inventory Table (The Warehouse)
CREATE TABLE IF NOT EXISTS inventory (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    sku TEXT UNIQUE NOT NULL,
    quantity INTEGER DEFAULT 0,
    min_level INTEGER DEFAULT 5, -- Reorder point
    unit_price DECIMAL(10, 2),
    category TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Inventory Transactions (The Ledger)
CREATE TABLE IF NOT EXISTS inventory_transactions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    item_id UUID REFERENCES inventory(id),
    ticket_id UUID REFERENCES tickets(id),
    technician_id UUID REFERENCES auth.users(id),
    quantity INTEGER NOT NULL, -- Negative for usage, Positive for restock
    transaction_type TEXT CHECK (transaction_type IN ('usage', 'restock', 'adjustment')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Seed UI Schemas for Operations

INSERT INTO ui_schemas (table_name, form_config, list_config) VALUES
(
    'tickets',
    '{
        "title": "إدارة البلاغات",
        "fields": [
            {"key": "title", "label": "عنوان البلاغ", "type": "text", "required": true, "placeholder": "مثال: عطل في تكييف الصالة"},
            {"key": "branch_id", "label": "الفرع", "type": "select", "dataSource": "branches", "required": true},
            {"key": "asset_id", "label": "الأصل المعطل", "type": "select", "dataSource": "maintenance_assets", "required": true},
            {"key": "category_id", "label": "نوع العطل", "type": "select", "dataSource": "fault_categories", "required": true},
            {"key": "priority", "label": "الأولوية", "type": "select", "options": ["low", "medium", "high", "critical"], "required": true},
            {"key": "description", "label": "وصف المشكلة", "type": "textarea", "required": true}
        ]
    }',
    '{
        "title": "قائمة البلاغات",
        "columns": [
            {"key": "ticket_number", "label": "رقم البلاغ", "type": "text"},
            {"key": "title", "label": "العنوان", "type": "text"},
            {"key": "status", "label": "الحالة", "type": "badge", "variant": "status"},
            {"key": "priority", "label": "الأولوية", "type": "badge", "variant": "priority"},
            {"key": "created_at", "label": "تاريخ الإبلاغ", "type": "date"}
        ]
    }'
),
(
    'inventory',
    '{
        "title": "إدارة المخزون",
        "fields": [
            {"key": "name", "label": "اسم القطعة", "type": "text", "required": true},
            {"key": "sku", "label": "كود الصنف (SKU)", "type": "text", "required": true},
            {"key": "quantity", "label": "الكمية الحالية", "type": "number", "required": true},
            {"key": "min_level", "label": "حد الطلب", "type": "number", "required": true},
            {"key": "unit_price", "label": "سعر الوحدة", "type": "number", "required": true},
            {"key": "category", "label": "التصنيف", "type": "text"}
        ]
    }',
    '{
        "title": "المخزون المركزي",
        "columns": [
            {"key": "sku", "label": "SKU", "type": "text"},
            {"key": "name", "label": "الصنف", "type": "text"},
            {"key": "quantity", "label": "الرصيد", "type": "number"},
            {"key": "unit_price", "label": "السعر", "type": "number"}
        ]
    }'
)
ON CONFLICT (table_name) 
DO UPDATE SET 
    form_config = EXCLUDED.form_config,
    list_config = EXCLUDED.list_config;

-- 5. Enable RLS
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Tickets" ON tickets FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Inventory" ON inventory FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated Access Transactions" ON inventory_transactions FOR ALL USING (auth.role() = 'authenticated');
