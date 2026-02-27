-- Enhance schema to support real-world enterprise data
-- This script safely adds columns if they don't exist

-- 1. Branches: Add address and phone for location details
ALTER TABLE branches ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE branches ADD COLUMN IF NOT EXISTS phone TEXT;

-- 2. Fault Categories: Add description for better context
ALTER TABLE fault_categories ADD COLUMN IF NOT EXISTS description TEXT;

-- 3. Inventory: Add technical details for spare parts
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS part_number TEXT;
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS unit TEXT DEFAULT 'piece';
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS min_quantity INTEGER DEFAULT 0;

-- Ensure unique constraints for upserts
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_part_number_key') THEN
        ALTER TABLE inventory ADD CONSTRAINT inventory_part_number_key UNIQUE (part_number);
    END IF;
END $$;
