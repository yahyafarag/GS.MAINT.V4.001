-- 1. تحديثات جدول البلاغات (Tickets Lifecycle)
-- نضمن وجود الأعمدة التي استخدمناها في صفحة التفاصيل
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS started_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS started_lat DOUBLE PRECISION;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS started_lng DOUBLE PRECISION;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS resolved_lat DOUBLE PRECISION;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS resolved_lng DOUBLE PRECISION;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS rating_score INTEGER CHECK (rating_score BETWEEN 1 AND 5);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS rating_comment TEXT;

-- 2. تحسين الأداء (Indexes) - ضروري جداً لسرعة استجابة صفحة التفاصيل
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_technician ON tickets(technician_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_ticket ON inventory_transactions(ticket_id);

-- 3. التأكد من جدول حركات المخزون (Inventory Consumption)
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  ticket_id UUID REFERENCES tickets(id) NOT NULL,
  item_id UUID REFERENCES inventory(id) NOT NULL,
  quantity INTEGER NOT NULL,
  technician_id UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. (اختياري) دالة لحماية المخزون من القيم السالبة
ALTER TABLE inventory DROP CONSTRAINT IF EXISTS quantity_non_negative;
ALTER TABLE inventory ADD CONSTRAINT quantity_non_negative CHECK (quantity >= 0);
