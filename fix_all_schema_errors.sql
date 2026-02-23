-- =================================================================
-- RESCUE SCRIPT: FIX MISSING COLUMNS & VIEWS
-- =================================================================

-- 1. Fix Missing 'created_at' Columns
ALTER TABLE sectors ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE areas ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE brands ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE fault_categories ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE branches ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE maintenance_assets ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- 2. Fix Tickets Table Columns (Ensure all exist)
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS ticket_number SERIAL;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS rating INTEGER;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS rating_comment TEXT;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS closed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'open';
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES auth.users(id);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id);

-- 3. Re-create the View (Force Replacement)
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

-- 4. Grant Permissions (Crucial for "Could not find table" error)
GRANT SELECT ON ticket_evaluations_view TO anon;
GRANT SELECT ON ticket_evaluations_view TO authenticated;
GRANT SELECT ON ticket_evaluations_view TO service_role;

-- 5. Ensure RLS is enabled (Security Best Practice)
ALTER TABLE sectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE fault_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 6. Create Basic Policies if they don't exist (Safe to run multiple times)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sectors' AND policyname = 'Public Read Sectors') THEN
        CREATE POLICY "Public Read Sectors" ON sectors FOR SELECT USING (true);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'areas' AND policyname = 'Public Read Areas') THEN
        CREATE POLICY "Public Read Areas" ON areas FOR SELECT USING (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'brands' AND policyname = 'Public Read Brands') THEN
        CREATE POLICY "Public Read Brands" ON brands FOR SELECT USING (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'fault_categories' AND policyname = 'Public Read Categories') THEN
        CREATE POLICY "Public Read Categories" ON fault_categories FOR SELECT USING (true);
    END IF;
END $$;
