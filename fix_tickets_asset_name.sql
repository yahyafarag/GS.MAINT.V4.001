-- Fix for Submission Error: null value in column "asset_name"
-- This script aligns the tickets table with the UI schema and makes asset_name optional.

-- 1. Ensure title column exists and is NOT NULL (with a default if needed)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tickets' AND column_name = 'title') THEN
        ALTER TABLE tickets ADD COLUMN title TEXT;
        -- Update existing rows to have a default title if asset_name exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tickets' AND column_name = 'asset_name') THEN
            UPDATE tickets SET title = asset_name WHERE title IS NULL;
        ELSE
            UPDATE tickets SET title = 'بلاغ صيانة' WHERE title IS NULL;
        END IF;
        ALTER TABLE tickets ALTER COLUMN title SET NOT NULL;
    END IF;
END $$;

-- 2. Ensure asset_id column exists
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS asset_id UUID REFERENCES maintenance_assets(id);

-- 3. Ensure category_id column exists
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES fault_categories(id);

-- 4. Make asset_name nullable to avoid the constraint error
ALTER TABLE tickets ALTER COLUMN asset_name DROP NOT NULL;

-- 5. Ensure status and priority have correct defaults
ALTER TABLE tickets ALTER COLUMN status SET DEFAULT 'open';
ALTER TABLE tickets ALTER COLUMN priority SET DEFAULT 'medium';

-- 6. Update UI Schema for tickets to ensure it matches the fields we want
-- We will use the one from init_full_database.sql as it is more complete
INSERT INTO ui_schemas (table_name, form_config, list_config) VALUES
(
    'tickets',
    '{"title": "إدارة البلاغات", "fields": [{"key": "title", "label": "عنوان البلاغ", "type": "text", "required": true}, {"key": "branch_id", "label": "الفرع", "type": "select", "dataSource": "branches", "required": true}, {"key": "asset_id", "label": "الأصل المعطل", "type": "select", "dataSource": "maintenance_assets", "required": true}, {"key": "category_id", "label": "نوع العطل", "type": "select", "dataSource": "fault_categories", "required": true}, {"key": "priority", "label": "الأولوية", "type": "select", "options": ["low", "medium", "high", "critical"], "required": true}, {"key": "description", "label": "وصف المشكلة", "type": "textarea", "required": true}]}',
    '{"title": "قائمة البلاغات", "columns": [{"key": "ticket_number", "label": "رقم البلاغ", "type": "text"}, {"key": "title", "label": "العنوان", "type": "text"}, {"key": "status", "label": "الحالة", "type": "badge", "variant": "status"}, {"key": "priority", "label": "الأولوية", "type": "badge", "variant": "priority"}, {"key": "created_at", "label": "تاريخ الإبلاغ", "type": "date"}]}'
)
ON CONFLICT (table_name) 
DO UPDATE SET 
    form_config = EXCLUDED.form_config,
    list_config = EXCLUDED.list_config;
