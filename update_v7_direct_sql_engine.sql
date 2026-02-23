-- 1. إنشاء دالة تنفيذ SQL المباشر (Direct SQL Execution)
-- هذه الدالة تسمح بتنفيذ أوامر DDL (مثل ALTER TABLE) من خلال واجهة التطبيق
CREATE OR REPLACE FUNCTION exec_sql(sql_query text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER -- تنفيذ الصلاحيات كمسؤول نظام
AS $$
BEGIN
  EXECUTE sql_query;
END;
$$;

-- 2. منح صلاحية التنفيذ للمستخدمين المصادق عليهم (Authenticated)
GRANT EXECUTE ON FUNCTION exec_sql(text) TO authenticated;

-- 3. تأمين إضافي: التحقق من أن المستخدم هو أدمن قبل التنفيذ (اختياري ولكن مستحسن)
-- يمكنك إضافة شرط داخل الدالة للتحقق من دور المستخدم في جدول profiles
