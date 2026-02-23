-- إصلاح جدول التذاكر (Tickets) لإضافة الأعمدة الناقصة
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES auth.users(id);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS asset_id UUID REFERENCES maintenance_assets(id);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES fault_categories(id);

-- إعادة إنشاء العرض (View) بعد إصلاح الجدول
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
