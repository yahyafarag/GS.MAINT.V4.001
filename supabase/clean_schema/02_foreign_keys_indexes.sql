-- =================================================================
-- 02_foreign_keys_indexes.sql
-- =================================================================
-- This file contains all foreign keys and indexes to ensure data integrity
-- and optimize query performance.

-- ==========================================
-- 1. FOREIGN KEYS
-- ==========================================

-- Areas
ALTER TABLE areas ADD CONSTRAINT fk_areas_sector FOREIGN KEY (sector_id) REFERENCES sectors(id) ON DELETE SET NULL;

-- Branches
ALTER TABLE branches ADD CONSTRAINT fk_branches_area FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE SET NULL;
ALTER TABLE branches ADD CONSTRAINT fk_branches_manager FOREIGN KEY (manager_id) REFERENCES profiles(id) ON DELETE SET NULL;

-- Maintenance Assets
ALTER TABLE maintenance_assets ADD CONSTRAINT fk_assets_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE;

-- Profiles (Users)
-- Note: profiles.id references auth.users(id) which is managed by Supabase Auth
ALTER TABLE profiles ADD CONSTRAINT fk_profiles_sector FOREIGN KEY (sector_id) REFERENCES sectors(id) ON DELETE SET NULL;
ALTER TABLE profiles ADD CONSTRAINT fk_profiles_area FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE SET NULL;
ALTER TABLE profiles ADD CONSTRAINT fk_profiles_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;

-- Tickets
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_asset FOREIGN KEY (asset_id) REFERENCES maintenance_assets(id) ON DELETE SET NULL;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_category FOREIGN KEY (category_id) REFERENCES fault_categories(id) ON DELETE SET NULL;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_created_by FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_assigned_to FOREIGN KEY (assigned_to) REFERENCES profiles(id) ON DELETE SET NULL;

-- Inventory Transactions
ALTER TABLE inventory_transactions ADD CONSTRAINT fk_inv_trans_item FOREIGN KEY (item_id) REFERENCES inventory(id) ON DELETE CASCADE;
ALTER TABLE inventory_transactions ADD CONSTRAINT fk_inv_trans_ticket FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE SET NULL;
ALTER TABLE inventory_transactions ADD CONSTRAINT fk_inv_trans_tech FOREIGN KEY (technician_id) REFERENCES profiles(id) ON DELETE SET NULL;

-- ==========================================
-- 2. INDEXES (For Performance)
-- ==========================================

-- Tickets Indexes
CREATE INDEX IF NOT EXISTS idx_tickets_status_priority ON tickets(status, priority);
CREATE INDEX IF NOT EXISTS idx_tickets_assigned_created ON tickets(assigned_to, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tickets_branch_id ON tickets(branch_id);
CREATE INDEX IF NOT EXISTS idx_tickets_asset_id ON tickets(asset_id);
CREATE INDEX IF NOT EXISTS idx_tickets_created_at_status ON tickets(created_at, status);

-- Branches Indexes
CREATE INDEX IF NOT EXISTS idx_branches_name ON branches(name);
CREATE INDEX IF NOT EXISTS idx_branches_brand_sector_gov ON branches(brand, sector, governorate);

-- Assets Indexes
CREATE INDEX IF NOT EXISTS idx_assets_branch_id ON maintenance_assets(branch_id);
CREATE INDEX IF NOT EXISTS idx_assets_status ON maintenance_assets(status);

-- Inventory Indexes
CREATE INDEX IF NOT EXISTS idx_inventory_sku ON inventory(sku);
CREATE INDEX IF NOT EXISTS idx_inventory_part_number ON inventory(part_number);
