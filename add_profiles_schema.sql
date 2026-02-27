-- Add UI Schema for Profiles (Team Members)
INSERT INTO ui_schemas (table_name, form_config, list_config) VALUES
(
    'profiles',
    '{
        "title": "إدارة فريق العمل",
        "fields": [
            {"key": "full_name", "label": "الاسم الكامل", "type": "text", "required": true},
            {"key": "employee_code", "label": "كود الموظف", "type": "text", "required": true},
            {"key": "role", "label": "الدور الوظيفي", "type": "select", "options": ["admin", "manager", "technician"], "required": true},
            {"key": "sector_id", "label": "القطاع", "type": "select", "dataSource": "sectors"},
            {"key": "area_id", "label": "المنطقة", "type": "select", "dataSource": "areas"},
            {"key": "branch_id", "label": "الفرع", "type": "select", "dataSource": "branches"}
        ]
    }',
    '{
        "title": "قائمة فريق العمل",
        "columns": [
            {"key": "full_name", "label": "الاسم", "type": "text"},
            {"key": "employee_code", "label": "الكود", "type": "text"},
            {"key": "role", "label": "الدور", "type": "badge", "variant": "status"}
        ]
    }'
)
ON CONFLICT (table_name) 
DO UPDATE SET 
    form_config = EXCLUDED.form_config,
    list_config = EXCLUDED.list_config;
