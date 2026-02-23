-- 1. إضافة عمود رقم البلاغ (Serial Number)
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS ticket_number SERIAL;

-- 2. إضافة أعمدة التقييم والإغلاق إذا كانت ناقصة
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS rating INTEGER CHECK (rating >= 1 AND rating <= 5);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS rating_comment TEXT;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS closed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'open';

-- 3. إعادة إنشاء العرض (View) الآن بعد التأكد من وجود الأعمدة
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
