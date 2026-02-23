-- =================================================================
-- HR & BI MODULE: PROFILES & EVALUATIONS (V10.0)
-- =================================================================

-- 1. Create a View for Evaluations (Read-Only Report)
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

-- 2. Seed UI Schemas for HR & BI

INSERT INTO ui_schemas (table_name, form_config, list_config) VALUES
(
    'profiles',
    '{
        "title": "إدارة الموظفين",
        "fields": [
            {"key": "full_name", "label": "الاسم الكامل", "type": "text", "required": true},
            {"key": "employee_code", "label": "كود الموظف", "type": "text", "required": true},
            {"key": "role", "label": "الدور الوظيفي", "type": "select", "options": ["admin", "manager", "technician"], "required": true},
            {"key": "branch_id", "label": "الفرع (للمديرين)", "type": "select", "dataSource": "branches"},
            {"key": "sector_id", "label": "القطاع (للفنيين)", "type": "select", "dataSource": "sectors"}
        ]
    }',
    '{
        "title": "قائمة الموظفين",
        "columns": [
            {"key": "full_name", "label": "الاسم", "type": "text"},
            {"key": "role", "label": "الدور", "type": "badge", "variant": "status"},
            {"key": "employee_code", "label": "الكود", "type": "text"}
        ]
    }'
),
(
    'ticket_evaluations_view',
    '{
        "title": "تقييمات الجودة",
        "fields": [] 
    }',
    '{
        "title": "سجل التقييمات",
        "columns": [
            {"key": "ticket_number", "label": "رقم البلاغ", "type": "text"},
            {"key": "technician_name", "label": "الفني", "type": "text"},
            {"key": "branch_name", "label": "الفرع", "type": "text"},
            {"key": "rating", "label": "التقييم", "type": "badge", "variant": "priority"},
            {"key": "rating_comment", "label": "ملاحظات المدير", "type": "text"},
            {"key": "closed_at", "label": "تاريخ الإغلاق", "type": "date"}
        ]
    }'
)
ON CONFLICT (table_name) 
DO UPDATE SET 
    form_config = EXCLUDED.form_config,
    list_config = EXCLUDED.list_config;

-- 3. Enable RLS for the View (Inherits from underlying tables usually, but good to be explicit if it was a table)
-- Views don't have RLS directly in the same way, security is handled by the underlying tables' policies.
