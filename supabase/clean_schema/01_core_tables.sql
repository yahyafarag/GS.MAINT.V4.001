-- =================================================================
-- 01_core_tables.sql
-- =================================================================
-- This file contains ONLY the table definitions and columns.
-- No foreign keys or indexes are created here to avoid ordering issues.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. UI Schemas (The Brain)
CREATE TABLE IF NOT EXISTS ui_schemas (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    table_name TEXT UNIQUE NOT NULL,
    form_config JSONB NOT NULL,
    list_config JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Sectors
CREATE TABLE IF NOT EXISTS sectors (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    manager_name TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Areas
CREATE TABLE IF NOT EXISTS areas (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    city TEXT,
    sector_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Brands
CREATE TABLE IF NOT EXISTS brands (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    country_of_origin TEXT,
    supplier_contact TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Branches
CREATE TABLE IF NOT EXISTS branches (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    brand TEXT,
    sector TEXT,
    city TEXT,
    governorate TEXT,
    address TEXT,
    phone TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    is_active BOOLEAN DEFAULT true,
    area_id UUID,
    manager_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Fault Categories
CREATE TABLE IF NOT EXISTS fault_categories (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    priority_level TEXT DEFAULT 'medium',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Maintenance Assets
CREATE TABLE IF NOT EXISTS maintenance_assets (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    serial_number TEXT,
    model TEXT,
    status TEXT DEFAULT 'active',
    purchase_date DATE,
    warranty_expiry DATE,
    notes TEXT,
    image_url TEXT,
    category TEXT,
    manufacturer TEXT,
    location TEXT,
    branch_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Profiles (Users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY, -- References auth.users(id)
    full_name TEXT,
    role TEXT CHECK (role IN ('admin', 'manager', 'technician')),
    employee_code TEXT UNIQUE,
    code TEXT UNIQUE, -- Alias for employee_code
    sector_id UUID,
    area_id UUID,
    branch_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Tickets
CREATE TABLE IF NOT EXISTS tickets (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    ticket_number SERIAL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'open',
    priority TEXT DEFAULT 'medium',
    reported_lat DOUBLE PRECISION,
    reported_lng DOUBLE PRECISION,
    started_lat DOUBLE PRECISION,
    started_lng DOUBLE PRECISION,
    resolved_lat DOUBLE PRECISION,
    resolved_lng DOUBLE PRECISION,
    image_before TEXT,
    image_after TEXT,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    rating_comment TEXT,
    branch_id UUID,
    asset_id UUID,
    category_id UUID,
    created_by UUID,
    assigned_to UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    closed_at TIMESTAMP WITH TIME ZONE
);

-- 10. Inventory
CREATE TABLE IF NOT EXISTS inventory (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    sku TEXT UNIQUE NOT NULL,
    part_number TEXT UNIQUE,
    quantity INTEGER DEFAULT 0,
    min_level INTEGER DEFAULT 5,
    min_quantity INTEGER DEFAULT 0,
    unit_price DECIMAL(10, 2),
    category TEXT,
    unit TEXT DEFAULT 'piece',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Inventory Transactions
CREATE TABLE IF NOT EXISTS inventory_transactions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    quantity INTEGER NOT NULL,
    transaction_type TEXT CHECK (transaction_type IN ('usage', 'restock', 'adjustment')),
    item_id UUID,
    ticket_id UUID,
    technician_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
