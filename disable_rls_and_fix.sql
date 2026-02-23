-- =================================================================
-- SYSTEM LIBERATION SCRIPT (DISABLE RLS & FIX SCHEMA)
-- =================================================================

-- 1. Disable RLS on ALL Tables (Open Access)
ALTER TABLE IF EXISTS sectors DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS areas DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS brands DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS branches DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS fault_categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS maintenance_assets DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS tickets DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS inventory DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS inventory_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS ui_schemas DISABLE ROW LEVEL SECURITY;

-- 2. Grant ALL Permissions to Everyone (Trusted Environment)
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- 3. Fix Missing Columns in Tickets Table (The Root Cause of Error)
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES auth.users(id);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS asset_id UUID REFERENCES maintenance_assets(id);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES fault_categories(id);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS ticket_number SERIAL;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS rating INTEGER;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS rating_comment TEXT;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS closed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'open';

-- 4. Re-create the View (Now that columns are guaranteed to exist)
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

-- 5. Grant Permissions on the View
GRANT ALL ON ticket_evaluations_view TO anon;
GRANT ALL ON ticket_evaluations_view TO authenticated;
GRANT ALL ON ticket_evaluations_view TO service_role;
