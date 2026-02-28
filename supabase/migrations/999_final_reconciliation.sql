-- Comprehensive Schema Reconciliation & Backward Compatibility Fix
-- This script ensures all tables have standard column names while preserving data from old ones.

DO $$ 
BEGIN
    -- 1. INVENTORY TABLE
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'inventory') THEN
        -- Add new columns if they don't exist
        ALTER TABLE inventory ADD COLUMN IF NOT EXISTS name TEXT;
        ALTER TABLE inventory ADD COLUMN IF NOT EXISTS unit_price DECIMAL(10, 2);
        ALTER TABLE inventory ADD COLUMN IF NOT EXISTS min_level INTEGER DEFAULT 5;
        
        -- Backfill data using COALESCE to handle both directions
        UPDATE inventory SET 
            name = COALESCE(name, item_name),
            unit_price = COALESCE(unit_price, price),
            min_level = COALESCE(min_level, min_threshold, 5);
            
        -- Ensure old columns exist for backward compatibility (if they were renamed/dropped)
        ALTER TABLE inventory ADD COLUMN IF NOT EXISTS item_name TEXT;
        ALTER TABLE inventory ADD COLUMN IF NOT EXISTS price DECIMAL(10, 2);
        ALTER TABLE inventory ADD COLUMN IF NOT EXISTS min_threshold INTEGER;
        
        UPDATE inventory SET 
            item_name = COALESCE(item_name, name),
            price = COALESCE(price, unit_price),
            min_threshold = COALESCE(min_threshold, min_level);
    END IF;

    -- 2. PROFILES TABLE
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS code TEXT;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS employee_code TEXT;
        
        UPDATE profiles SET 
            code = COALESCE(code, employee_code),
            employee_code = COALESCE(employee_code, code);
    END IF;

    -- 3. FAULT_CATEGORIES TABLE
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'fault_categories') THEN
        ALTER TABLE fault_categories ADD COLUMN IF NOT EXISTS priority TEXT;
        ALTER TABLE fault_categories ADD COLUMN IF NOT EXISTS priority_level TEXT;
        
        UPDATE fault_categories SET 
            priority = COALESCE(priority, priority_level),
            priority_level = COALESCE(priority_level, priority);
    END IF;

    -- 4. BRANCHES TABLE
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'branches') THEN
        ALTER TABLE branches ADD COLUMN IF NOT EXISTS latitude DECIMAL(10, 8);
        ALTER TABLE branches ADD COLUMN IF NOT EXISTS longitude DECIMAL(11, 8);
        ALTER TABLE branches ADD COLUMN IF NOT EXISTS branch_lat DECIMAL(10, 8);
        ALTER TABLE branches ADD COLUMN IF NOT EXISTS branch_lng DECIMAL(11, 8);
        
        UPDATE branches SET 
            latitude = COALESCE(latitude, branch_lat),
            longitude = COALESCE(longitude, branch_lng),
            branch_lat = COALESCE(branch_lat, latitude),
            branch_lng = COALESCE(branch_lng, longitude);
    END IF;

    -- 5. MAINTENANCE_ASSETS TABLE
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'maintenance_assets') THEN
        ALTER TABLE maintenance_assets ADD COLUMN IF NOT EXISTS warranty_expiry DATE;
    END IF;

    -- 6. TICKETS TABLE
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tickets') THEN
        ALTER TABLE tickets ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium';
    END IF;

    -- 7. UPDATE DASHBOARD RPC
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
      
      -- My Tasks
      IF p_role = 'technician' THEN
        SELECT COUNT(*) INTO v_my_tasks FROM tickets WHERE assigned_to = p_user_id AND status NOT IN ('closed', 'resolved');
      ELSE
        v_my_tasks := 0;
      END IF;

      -- 2. Aggregations
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'name', CASE status WHEN 'open' THEN 'مفتوح' WHEN 'in_progress' THEN 'قيد التنفيذ' WHEN 'resolved' THEN 'تم الحل' WHEN 'closed' THEN 'مغلق' ELSE status END,
        'value', count,
        'color', CASE status WHEN 'open' THEN '#ef4444' WHEN 'in_progress' THEN '#f59e0b' WHEN 'resolved' THEN '#10b981' WHEN 'closed' THEN '#64748b' ELSE '#cbd5e1' END
      )), '[]'::jsonb) INTO v_tickets_by_status FROM (SELECT status, COUNT(*) as count FROM tickets GROUP BY status) t;

      -- Handle priority fallback in RPC
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'name', CASE p_val WHEN 'low' THEN 'منخفض' WHEN 'medium' THEN 'متوسط' WHEN 'high' THEN 'عالي' WHEN 'critical' THEN 'حرج' ELSE p_val END,
        'value', count
      )), '[]'::jsonb) INTO v_tickets_by_priority FROM (
        SELECT COALESCE(priority, priority_level) as p_val, COUNT(*) as count 
        FROM tickets 
        GROUP BY 1
      ) p;

      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'name', CASE status WHEN 'active' THEN 'نشط' WHEN 'maintenance' THEN 'صيانة' WHEN 'retired' THEN 'متقاعد' ELSE status END,
        'value', count,
        'color', CASE status WHEN 'active' THEN '#10b981' WHEN 'maintenance' THEN '#f59e0b' WHEN 'retired' THEN '#64748b' ELSE '#cbd5e1' END
      )), '[]'::jsonb) INTO v_assets_by_status FROM (SELECT status, COUNT(*) as count FROM maintenance_assets GROUP BY status) a;

      RETURN jsonb_build_object(
        'totalTickets', v_total_tickets, 'openTickets', v_open_tickets, 'inProgressTickets', v_in_progress_tickets,
        'closedTickets', v_closed_tickets, 'totalAssets', v_total_assets, 'totalBranches', v_total_branches,
        'myTasks', v_my_tasks, 'ticketsByStatus', v_tickets_by_status, 'ticketsByPriority', v_tickets_by_priority,
        'assetsByStatus', v_assets_by_status
      );
    END; $$;

END $$;
