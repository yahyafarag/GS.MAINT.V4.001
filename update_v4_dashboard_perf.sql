-- تحسين أداء لوحة القيادة
-- فهرس لتسريع عد البلاغات حسب الحالة والأولوية
CREATE INDEX IF NOT EXISTS idx_tickets_dashboard_stats ON tickets(status, priority);

-- فهرس لتسريع جلب آخر النشاطات (ترتيب زمني)
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at DESC);

-- فهرس لتسريع البحث عن المخزون المنخفض
CREATE INDEX IF NOT EXISTS idx_inventory_quantity ON inventory(quantity) WHERE quantity < 10;
