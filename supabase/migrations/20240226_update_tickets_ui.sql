-- Ensure FKs exist
DO $$
BEGIN
    -- Check branch_id FK
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'tickets_branch_id_fkey') THEN
        ALTER TABLE tickets ADD CONSTRAINT tickets_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES branches(id);
    END IF;
    
    -- Check assigned_to FK
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'tickets_assigned_to_fkey') THEN
        ALTER TABLE tickets ADD CONSTRAINT tickets_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES profiles(id);
    END IF;
END $$;

-- Update UI Schema for tickets
UPDATE ui_schemas
SET form_config = '{
  "title": "تسجيل بلاغ جديد",
  "fields": [
    {"key": "title", "label": "عنوان البلاغ", "type": "text", "required": true, "placeholder": "مثال: تعطل في التكييف المركزي"},
    {"key": "description", "label": "وصف المشكلة", "type": "textarea", "required": true, "placeholder": "اشرح المشكلة بالتفصيل..."},
    {"key": "branch_id", "label": "الفرع", "type": "select", "dataSource": "branches", "dataLabel": "name", "required": true},
    {"key": "asset_id", "label": "الأصل (اختياري)", "type": "select", "dataSource": "maintenance_assets", "dataLabel": "name"},
    {"key": "category_id", "label": "تصنيف العطل", "type": "select", "dataSource": "fault_categories", "dataLabel": "name", "required": true},
    {"key": "priority", "label": "الأولوية", "type": "select", "options": ["low", "medium", "high", "critical"], "required": true},
    {"key": "assigned_to", "label": "إسناد إلى فني", "type": "select", "dataSource": "profiles", "dataLabel": "full_name"}
  ]
}'::jsonb
WHERE table_name = 'tickets';
