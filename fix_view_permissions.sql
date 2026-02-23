-- 1. التأكد من وجود الأعمدة المطلوبة في جدول التذاكر
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS ticket_number SERIAL;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS rating INTEGER;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS rating_comment TEXT;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS closed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'open';
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES auth.users(id);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id);

-- 2. إعادة إنشاء العرض (View)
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

-- 3. منح الصلاحيات (GRANT PERMISSIONS) - خطوة ضرورية جداً
GRANT SELECT ON ticket_evaluations_view TO anon;
GRANT SELECT ON ticket_evaluations_view TO authenticated;
GRANT SELECT ON ticket_evaluations_view TO service_role;
