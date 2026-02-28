-- =================================================================
-- 06_dashboard_rpc.sql
-- =================================================================
-- This file creates a server-side aggregation function for the dashboard
-- to prevent downloading large amounts of data to the client.

CREATE OR REPLACE FUNCTION get_dashboard_stats(p_user_id UUID, p_role TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_total_tickets INT;
  v_open_tickets INT;
  v_in_progress_tickets INT;
  v_closed_tickets INT;
  v_total_assets INT;
  v_total_branches INT;
  v_my_tasks INT;
  v_tickets_by_status JSONB;
  v_tickets_by_priority JSONB;
  v_assets_by_status JSONB;
BEGIN
  -- 1. Basic Counts
  SELECT COUNT(*) INTO v_total_tickets FROM tickets;
  SELECT COUNT(*) INTO v_open_tickets FROM tickets WHERE status = 'open';
  SELECT COUNT(*) INTO v_in_progress_tickets FROM tickets WHERE status = 'in_progress';
  SELECT COUNT(*) INTO v_closed_tickets FROM tickets WHERE status IN ('closed', 'resolved');
  
  SELECT COUNT(*) INTO v_total_assets FROM maintenance_assets;
  SELECT COUNT(*) INTO v_total_branches FROM branches;
  
  -- My Tasks (only relevant for technicians)
  IF p_role = 'technician' THEN
    SELECT COUNT(*) INTO v_my_tasks FROM tickets WHERE assigned_to = p_user_id AND status NOT IN ('closed', 'resolved');
  ELSE
    v_my_tasks := 0;
  END IF;

  -- 2. Aggregations for Charts
  -- Tickets by Status
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'name', 
    CASE status 
      WHEN 'open' THEN 'مفتوح' 
      WHEN 'in_progress' THEN 'قيد التنفيذ' 
      WHEN 'resolved' THEN 'تم الحل'
      WHEN 'closed' THEN 'مغلق'
      ELSE status 
    END,
    'value', count,
    'color', 
    CASE status 
      WHEN 'open' THEN '#ef4444' 
      WHEN 'in_progress' THEN '#f59e0b' 
      WHEN 'resolved' THEN '#10b981'
      WHEN 'closed' THEN '#64748b'
      ELSE '#cbd5e1' 
    END
  )), '[]'::jsonb)
  INTO v_tickets_by_status
  FROM (
    SELECT status, COUNT(*) as count FROM tickets GROUP BY status
  ) t;

  -- Tickets by Priority
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'name', 
    CASE priority 
      WHEN 'low' THEN 'منخفض' 
      WHEN 'medium' THEN 'متوسط' 
      WHEN 'high' THEN 'عالي'
      WHEN 'critical' THEN 'حرج'
      ELSE priority 
    END,
    'value', count
  )), '[]'::jsonb)
  INTO v_tickets_by_priority
  FROM (
    SELECT priority, COUNT(*) as count FROM tickets GROUP BY priority
  ) p;

  -- Assets by Status
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'name', 
    CASE status 
      WHEN 'active' THEN 'نشط' 
      WHEN 'maintenance' THEN 'صيانة' 
      WHEN 'retired' THEN 'متقاعد'
      ELSE status 
    END,
    'value', count,
    'color', 
    CASE status 
      WHEN 'active' THEN '#10b981' 
      WHEN 'maintenance' THEN '#f59e0b' 
      WHEN 'retired' THEN '#64748b'
      ELSE '#cbd5e1' 
    END
  )), '[]'::jsonb)
  INTO v_assets_by_status
  FROM (
    SELECT status, COUNT(*) as count FROM maintenance_assets GROUP BY status
  ) a;

  -- 3. Return combined JSON
  RETURN jsonb_build_object(
    'totalTickets', v_total_tickets,
    'openTickets', v_open_tickets,
    'inProgressTickets', v_in_progress_tickets,
    'closedTickets', v_closed_tickets,
    'totalAssets', v_total_assets,
    'totalBranches', v_total_branches,
    'myTasks', v_my_tasks,
    'ticketsByStatus', v_tickets_by_status,
    'ticketsByPriority', v_tickets_by_priority,
    'assetsByStatus', v_assets_by_status
  );
END;
$$;
