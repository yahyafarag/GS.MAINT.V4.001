-- =================================================================
-- 05_ui_schemas_and_seed.sql
-- =================================================================
-- This file contains the final, correct JSON configurations for the UI Schemas
-- and any initial seed data required for the application to function.

-- ==========================================
-- 1. SEED UI SCHEMAS
-- ==========================================

INSERT INTO ui_schemas (table_name, list_config, form_config) VALUES
(
  'branches',
  '{
    "title": "قائمة الفروع",
    "columns": [
      {"key": "name", "label": "اسم الفرع", "type": "text"},
      {"key": "brand", "label": "العلامة التجارية", "type": "text"},
      {"key": "sector", "label": "القطاع", "type": "text"},
      {"key": "city", "label": "المدينة", "type": "text"},
      {"key": "governorate", "label": "المحافظة", "type": "text"},
      {"key": "phone", "label": "رقم الهاتف", "type": "text"},
      {"key": "created_at", "label": "تاريخ الإضافة", "type": "date"}
    ]
  }'::jsonb,
  '{
    "title": "بيانات الفرع",
    "fields": [
      {"key": "name", "label": "اسم الفرع", "type": "text", "required": true},
      {"key": "brand", "label": "العلامة التجارية", "type": "text"},
      {"key": "sector", "label": "القطاع", "type": "text"},
      {"key": "city", "label": "المدينة", "type": "text"},
      {"key": "governorate", "label": "المحافظة", "type": "text"},
      {"key": "address", "label": "العنوان", "type": "textarea"},
      {"key": "phone", "label": "رقم الهاتف", "type": "text"},
      {"key": "latitude", "label": "دائرة العرض (Lat)", "type": "number"},
      {"key": "longitude", "label": "خط الطول (Lng)", "type": "number"}
    ]
  }'::jsonb
),
(
  'profiles',
  '{
    "title": "قائمة الموظفين",
    "columns": [
      {"key": "full_name", "label": "الاسم الكامل", "type": "text"},
      {"key": "employee_code", "label": "الرقم الوظيفي", "type": "text"},
      {"key": "role", "label": "الدور الوظيفي", "type": "badge", "variant": "status"},
      {"key": "branches.name", "label": "الفرع", "type": "text"},
      {"key": "created_at", "label": "تاريخ الانضمام", "type": "date"}
    ]
  }'::jsonb,
  '{
    "title": "بيانات الموظف",
    "fields": [
      {"key": "full_name", "label": "الاسم الكامل", "type": "text", "required": true},
      {"key": "employee_code", "label": "الرقم الوظيفي", "type": "text", "required": true},
      {"key": "role", "label": "الدور الوظيفي", "type": "select", "options": ["admin", "manager", "technician"], "required": true},
      {"key": "branch_id", "label": "الفرع", "type": "select", "dataSource": "branches", "dataLabel": "name"}
    ]
  }'::jsonb
),
(
  'tickets',
  '{
    "title": "بلاغات الصيانة",
    "columns": [
      {"key": "ticket_number", "label": "رقم البلاغ", "type": "text"},
      {"key": "title", "label": "العنوان", "type": "text"},
      {"key": "status", "label": "الحالة", "type": "badge", "variant": "status"},
      {"key": "priority", "label": "الأولوية", "type": "badge", "variant": "priority"},
      {"key": "created_at", "label": "تاريخ البلاغ", "type": "date"}
    ]
  }'::jsonb,
  '{
    "title": "تفاصيل البلاغ",
    "requires_location": true,
    "fields": [
      {"key": "title", "label": "عنوان البلاغ", "type": "text", "required": true},
      {"key": "branch_id", "label": "الفرع", "type": "select", "dataSource": "branches", "required": true},
      {"key": "asset_id", "label": "الأصل المعطل", "type": "select", "dataSource": "maintenance_assets", "required": true},
      {"key": "category_id", "label": "نوع العطل", "type": "select", "dataSource": "fault_categories", "required": true},
      {"key": "priority", "label": "الأولوية", "type": "select", "options": ["low", "medium", "high", "critical"], "required": true},
      {"key": "description", "label": "وصف العطل", "type": "textarea", "required": true}
    ]
  }'::jsonb
),
(
  'inventory',
  '{
    "title": "المخزون وقطع الغيار",
    "columns": [
      {"key": "name", "label": "اسم القطعة", "type": "text"},
      {"key": "sku", "label": "رمز القطعة (SKU)", "type": "text"},
      {"key": "quantity", "label": "الكمية المتوفرة", "type": "number"},
      {"key": "unit_price", "label": "سعر الوحدة", "type": "number"},
      {"key": "min_level", "label": "الحد الأدنى", "type": "number"}
    ]
  }'::jsonb,
  '{
    "title": "بيانات القطعة",
    "fields": [
      {"key": "name", "label": "اسم القطعة", "type": "text", "required": true},
      {"key": "sku", "label": "رمز القطعة (SKU)", "type": "text", "required": true},
      {"key": "part_number", "label": "رقم القطعة المصنعي", "type": "text"},
      {"key": "quantity", "label": "الكمية الأولية", "type": "number", "required": true},
      {"key": "unit_price", "label": "السعر", "type": "number", "required": true},
      {"key": "min_level", "label": "الحد الأدنى للتنبيه", "type": "number", "required": true}
    ]
  }'::jsonb
)
ON CONFLICT (table_name) DO UPDATE SET list_config = EXCLUDED.list_config, form_config = EXCLUDED.form_config;

-- ==========================================
-- 2. SEED INITIAL DATA (Optional)
-- ==========================================
-- Add default fault categories if none exist
INSERT INTO fault_categories (name, priority_level, description)
SELECT 'أعطال كهربائية', 'high', 'مشاكل في التوصيلات أو الأجهزة الكهربائية'
WHERE NOT EXISTS (SELECT 1 FROM fault_categories WHERE name = 'أعطال كهربائية');

INSERT INTO fault_categories (name, priority_level, description)
SELECT 'أعطال سباكة', 'medium', 'تسريبات أو مشاكل في شبكة المياه'
WHERE NOT EXISTS (SELECT 1 FROM fault_categories WHERE name = 'أعطال سباكة');

INSERT INTO fault_categories (name, priority_level, description)
SELECT 'أعطال تكييف', 'high', 'مشاكل في وحدات التبريد والتكييف'
WHERE NOT EXISTS (SELECT 1 FROM fault_categories WHERE name = 'أعطال تكييف');
