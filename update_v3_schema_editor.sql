-- التأكد من أن جدول المخططات موجود وبه البيانات الصحيحة
CREATE TABLE IF NOT EXISTS ui_schemas (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  table_name TEXT UNIQUE NOT NULL,
  list_config JSONB NOT NULL,
  form_config JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- سياسة الأمان (للسماح للأدمن فقط بالتعديل)
-- ملاحظة: يجب تفعيل RLS أولاً
ALTER TABLE ui_schemas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow update for admins only" ON ui_schemas;
CREATE POLICY "Allow update for admins only" ON ui_schemas 
FOR UPDATE USING (
  auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
);

-- السماح بالقراءة للجميع (المصادق عليهم)
DROP POLICY IF EXISTS "Allow read access for authenticated users" ON ui_schemas;
CREATE POLICY "Allow read access for authenticated users" ON ui_schemas 
FOR SELECT USING (auth.role() = 'authenticated');
