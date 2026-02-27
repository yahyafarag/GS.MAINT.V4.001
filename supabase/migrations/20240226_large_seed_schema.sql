-- Enhance schema for large scale realistic data
-- 1. Add Brand and Sector to Branches for better categorization
ALTER TABLE branches ADD COLUMN IF NOT EXISTS brand TEXT;
ALTER TABLE branches ADD COLUMN IF NOT EXISTS sector TEXT;
ALTER TABLE branches ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE branches ADD COLUMN IF NOT EXISTS governorate TEXT;

-- 2. Link Assets to Branches properly
ALTER TABLE maintenance_assets ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id);
ALTER TABLE maintenance_assets ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE maintenance_assets ADD COLUMN IF NOT EXISTS manufacturer TEXT;

-- 3. Ensure latitude/longitude columns exist on branches (standardization)
ALTER TABLE branches ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE branches ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- 4. Add indexes for performance on large datasets
CREATE INDEX IF NOT EXISTS idx_tickets_branch_id ON tickets(branch_id);
CREATE INDEX IF NOT EXISTS idx_tickets_asset_id ON tickets(asset_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at);
CREATE INDEX IF NOT EXISTS idx_assets_branch_id ON maintenance_assets(branch_id);
