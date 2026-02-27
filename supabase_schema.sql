-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Profiles Table (Employees)
-- Note: No email column visible to users. Linked to auth.users via ID.
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  employee_code TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'technician')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Branches Table
CREATE TABLE branches (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  branch_lat DOUBLE PRECISION NOT NULL,
  branch_lng DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Inventory Table
CREATE TABLE inventory (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  item_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  min_threshold INTEGER DEFAULT 5,
  price DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Tickets Table (The Core)
CREATE TABLE tickets (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  ticket_number SERIAL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT CHECK (status IN ('open', 'assigned', 'in_progress', 'resolved', 'closed')) DEFAULT 'open',
  priority TEXT CHECK (priority IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium',
  
  branch_id UUID REFERENCES branches(id) NOT NULL,
  asset_id UUID REFERENCES maintenance_assets(id),
  category_id UUID REFERENCES fault_categories(id),
  
  -- Roles
  created_by UUID REFERENCES profiles(id), -- The Manager
  assigned_to UUID REFERENCES profiles(id), -- The Technician
  
  -- Geo-Tracking Columns
  reported_lat DOUBLE PRECISION, -- Manager location at creation
  reported_lng DOUBLE PRECISION,
  
  started_lat DOUBLE PRECISION, -- Tech location at start
  started_lng DOUBLE PRECISION,
  started_at TIMESTAMP WITH TIME ZONE,
  
  resolved_lat DOUBLE PRECISION, -- Tech location at finish
  resolved_lng DOUBLE PRECISION,
  resolved_at TIMESTAMP WITH TIME ZONE,
  
  -- Evaluation
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  rating_comment TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  closed_at TIMESTAMP WITH TIME ZONE
);

-- 5. Inventory Transactions (Consumption)
CREATE TABLE inventory_transactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  ticket_id UUID REFERENCES tickets(id) NOT NULL,
  item_id UUID REFERENCES inventory(id) NOT NULL,
  quantity INTEGER NOT NULL,
  technician_id UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. UI Schemas (The Sovereign Engine Metadata)
-- This table drives the UI generation.
CREATE TABLE ui_schemas (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  table_name TEXT UNIQUE NOT NULL, -- e.g., 'tickets', 'inventory'
  list_config JSONB NOT NULL, -- Defines columns for the table view
  form_config JSONB NOT NULL, -- Defines fields for the add/edit modal
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS Policies (Simplified for initial setup)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ui_schemas ENABLE ROW LEVEL SECURITY;

-- Allow read access to authenticated users for now
CREATE POLICY "Allow read access for authenticated users" ON profiles FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Allow read access for authenticated users" ON branches FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Allow read access for authenticated users" ON inventory FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Allow read access for authenticated users" ON tickets FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Allow read access for authenticated users" ON ui_schemas FOR SELECT USING (auth.role() = 'authenticated');

-- Insert Initial Metadata for 'tickets' (Example)
INSERT INTO ui_schemas (table_name, list_config, form_config) VALUES (
  'tickets',
  '{
    "title": "بلاغات الصيانة",
    "columns": [
      {"key": "ticket_number", "label": "رقم البلاغ", "type": "text"},
      {"key": "title", "label": "العنوان", "type": "text"},
      {"key": "priority", "label": "الأولوية", "type": "badge", "variant": "priority"},
      {"key": "status", "label": "الحالة", "type": "badge", "variant": "status"},
      {"key": "created_at", "label": "تاريخ البلاغ", "type": "date"}
    ]
  }'::jsonb,
  '{
    "fields": [
      {"key": "title", "label": "عنوان البلاغ", "type": "text", "required": true},
      {"key": "branch_id", "label": "الفرع", "type": "select", "dataSource": "branches", "required": true},
      {"key": "asset_id", "label": "الأصل المعطل", "type": "select", "dataSource": "maintenance_assets", "required": true},
      {"key": "category_id", "label": "نوع العطل", "type": "select", "dataSource": "fault_categories", "required": true},
      {"key": "priority", "label": "الأولوية", "type": "select", "options": ["low", "medium", "high", "critical"], "required": true},
      {"key": "description", "label": "وصف العطل", "type": "textarea", "required": true}
    ]
  }'::jsonb
) ON CONFLICT (table_name) DO UPDATE SET 
    form_config = EXCLUDED.form_config,
    list_config = EXCLUDED.list_config;
