-- التأكد من وجود جدول الفروع
CREATE TABLE IF NOT EXISTS branches (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  branch_lat DOUBLE PRECISION DEFAULT 0,
  branch_lng DOUBLE PRECISION DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- فهرس لتسريع البحث بالاسم
CREATE INDEX IF NOT EXISTS idx_branches_name ON branches(name);

-- سياسة الأمان (للسماح للأدمن فقط بالتعديل)
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow full access for admins" ON branches;
CREATE POLICY "Allow full access for admins" ON branches 
FOR ALL USING (
  auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
);

-- السماح بالقراءة للجميع (المصادق عليهم)
DROP POLICY IF EXISTS "Allow read access for authenticated users" ON branches;
CREATE POLICY "Allow read access for authenticated users" ON branches 
FOR SELECT USING (auth.role() = 'authenticated');
