-- 1. إنشاء جدول الأصول والمعدات إذا لم يكن موجوداً
CREATE TABLE IF NOT EXISTS maintenance_assets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  name TEXT NOT NULL,
  serial_number TEXT,
  model TEXT,
  purchase_date DATE,
  status TEXT DEFAULT 'active', -- active, maintenance, retired
  location TEXT,
  notes TEXT,
  image_url TEXT
);

-- 2. تفعيل RLS (اختياري ولكن جيد للمستقبل)
ALTER TABLE maintenance_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable all access for authenticated users" ON maintenance_assets FOR ALL USING (auth.role() = 'authenticated');

-- 3. تعريف واجهة المستخدم (UI Schema) لهذا الجدول
INSERT INTO ui_schemas (table_name, form_config, list_config)
VALUES (
  'maintenance_assets',
  '{
    "title": "إدارة الأصول والمعدات",
    "fields": [
      {"key": "name", "label": "اسم المعدة / الأصل", "type": "text", "required": true, "placeholder": "مثال: مولد كهرباء 500kva"},
      {"key": "serial_number", "label": "الرقم التسلسلي", "type": "text", "required": true},
      {"key": "model", "label": "الموديل / الطراز", "type": "text", "required": false},
      {"key": "status", "label": "الحالة التشغيلية", "type": "select", "required": true, "options": ["active", "maintenance", "retired"]},
      {"key": "location", "label": "الموقع / الفرع", "type": "text", "required": true},
      {"key": "purchase_date", "label": "تاريخ الشراء", "type": "date", "required": false},
      {"key": "notes", "label": "ملاحظات إضافية", "type": "textarea", "required": false}
    ]
  }'::jsonb,
  '{
    "title": "قائمة الأصول",
    "columns": [
      {"key": "name", "label": "اسم الأصل", "type": "text"},
      {"key": "serial_number", "label": "S/N", "type": "text"},
      {"key": "status", "label": "الحالة", "type": "badge", "variant": "status"},
      {"key": "location", "label": "الموقع", "type": "text"},
      {"key": "purchase_date", "label": "تاريخ الشراء", "type": "date"}
    ]
  }'::jsonb
)
ON CONFLICT (table_name) 
DO UPDATE SET 
  form_config = EXCLUDED.form_config,
  list_config = EXCLUDED.list_config;
