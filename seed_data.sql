-- 1. إدخال مخططات الواجهات (المحرك) - ضروري جداً لعمل النظام
INSERT INTO ui_schemas (table_name, list_config, form_config) VALUES
(
  'tickets',
  '{
    "title": "بلاغات الصيانة",
    "columns": [
      {"key": "ticket_number", label: "رقم البلاغ", "type": "text"},
      {"key": "title", label: "العنوان", "type": "text"},
      {"key": "status", label: "الحالة", "type": "badge", "variant": "status"},
      {"key": "priority", label: "الأولوية", "type": "badge", "variant": "priority"},
      {"key": "created_at", label: "تاريخ البلاغ", "type": "date"}
    ]
  }'::jsonb,
  '{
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
      {"key": "item_name", "label": "اسم القطعة", "type": "text"},
      {"key": "quantity", "label": "الكمية المتوفرة", "type": "number"},
      {"key": "price", "label": "سعر الوحدة", "type": "number"},
      {"key": "min_threshold", "label": "الحد الأدنى", "type": "number"}
    ]
  }'::jsonb,
  '{
    "fields": [
      {"key": "item_name", "label": "اسم القطعة", "type": "text", "required": true},
      {"key": "quantity", "label": "الكمية الأولية", "type": "number", "required": true},
      {"key": "price", "label": "السعر", "type": "number", "required": true},
      {"key": "min_threshold", "label": "الحد الأدنى للتنبيه", "type": "number", "required": true}
    ]
  }'::jsonb
) ON CONFLICT (table_name) DO NOTHING;

-- 2. إدخال فروع تجريبية
INSERT INTO branches (name, branch_lat, branch_lng) VALUES
('الفرع الرئيسي - الرياض', 24.7136, 46.6753),
('فرع جدة - التحلية', 21.5433, 39.1728);

-- 3. إدخال مخزون تجريبي
INSERT INTO inventory (item_name, quantity, price, min_threshold) VALUES
('فلتر زيت أصلي', 50, 25.00, 10),
('سير محرك V8', 20, 150.00, 5),
('حساس حرارة', 15, 80.00, 3),
('زيت محرك 5W30', 100, 45.00, 20);

-- 4. ربط المستخدم الأدمن (هام جداً)
-- سيقوم هذا الكود بالبحث عن المستخدم 123@fsc.local الذي أنشأته
-- ويقوم بإضافته كمدير في جدول profiles
DO $$
DECLARE
  target_user_id UUID;
BEGIN
  -- البحث عن المستخدم
  SELECT id INTO target_user_id FROM auth.users WHERE email = '123@fsc.local';

  IF target_user_id IS NOT NULL THEN
    INSERT INTO profiles (id, employee_code, full_name, role)
    VALUES (target_user_id, '123', 'المدير العام (SQL)', 'admin')
    ON CONFLICT (id) DO NOTHING;
  ELSE
    RAISE NOTICE 'لم يتم العثور على المستخدم 123@fsc.local - يرجى إنشاؤه من قائمة Authentication أولاً';
  END IF;
END $$;
