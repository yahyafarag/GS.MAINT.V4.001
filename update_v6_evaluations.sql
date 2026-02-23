-- تحسين أداء صفحة التقييمات
-- فهرس للبحث عن التذاكر المغلقة ذات التقييم، مرتبة حسب تاريخ الحل
CREATE INDEX IF NOT EXISTS idx_tickets_evaluations 
ON tickets(status, rating_score, resolved_at DESC) 
WHERE status = 'closed' AND rating_score > 0;
