-- =================================================================
-- 04_rls_policies.sql
-- =================================================================
-- This file contains all Row Level Security (RLS) policies to ensure
-- data privacy and secure access control.

-- ==========================================
-- 1. ENABLE RLS
-- ==========================================
ALTER TABLE ui_schemas ENABLE ROW LEVEL SECURITY;
ALTER TABLE sectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE fault_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. CREATE POLICIES
-- ==========================================

-- UI Schemas
-- Everyone can read UI schemas (needed for dynamic rendering)
CREATE POLICY "Public Read UI Schemas" ON ui_schemas FOR SELECT USING (true);
-- Only admins can update UI schemas
CREATE POLICY "Allow update for admins only" ON ui_schemas FOR ALL USING (
  auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
);

-- Sectors
CREATE POLICY "Enable all access for authenticated users" ON sectors FOR ALL USING (auth.role() = 'authenticated');

-- Areas
CREATE POLICY "Enable all access for authenticated users" ON areas FOR ALL USING (auth.role() = 'authenticated');

-- Brands
CREATE POLICY "Enable all access for authenticated users" ON brands FOR ALL USING (auth.role() = 'authenticated');

-- Branches
-- Allow read access for everyone authenticated
CREATE POLICY "Allow read access for authenticated users" ON branches FOR SELECT USING (auth.role() = 'authenticated');
-- Allow full access for admins
CREATE POLICY "Allow full access for admins" ON branches FOR ALL USING (
  auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
);

-- Fault Categories
CREATE POLICY "Enable all access for authenticated users" ON fault_categories FOR ALL USING (auth.role() = 'authenticated');

-- Maintenance Assets
CREATE POLICY "Enable all access for authenticated users" ON maintenance_assets FOR ALL USING (auth.role() = 'authenticated');

-- Profiles
-- Users can read all profiles (needed for assignments)
CREATE POLICY "Allow read access for authenticated users" ON profiles FOR SELECT USING (auth.role() = 'authenticated');
-- Users can update their own profile
CREATE POLICY "Allow update for own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
-- Admins can manage all profiles
CREATE POLICY "Allow full access for admins" ON profiles FOR ALL USING (
  auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
);

-- Tickets
-- Everyone can read tickets (can be restricted later based on branch/role)
CREATE POLICY "Allow read access for authenticated users" ON tickets FOR SELECT USING (auth.role() = 'authenticated');
-- Users can create tickets
CREATE POLICY "Allow insert for authenticated users" ON tickets FOR INSERT WITH CHECK (auth.role() = 'authenticated');
-- Users can update tickets they created or are assigned to, Admins can update all
CREATE POLICY "Allow update for relevant users" ON tickets FOR UPDATE USING (
  auth.uid() = created_by OR 
  auth.uid() = assigned_to OR 
  auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
);
-- Only admins can delete tickets
CREATE POLICY "Allow delete for admins" ON tickets FOR DELETE USING (
  auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
);

-- Inventory
CREATE POLICY "Enable all access for authenticated users" ON inventory FOR ALL USING (auth.role() = 'authenticated');

-- Inventory Transactions
CREATE POLICY "Enable all access for authenticated users" ON inventory_transactions FOR ALL USING (auth.role() = 'authenticated');
