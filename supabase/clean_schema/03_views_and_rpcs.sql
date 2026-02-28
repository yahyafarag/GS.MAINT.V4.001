-- =================================================================
-- 03_views_and_rpcs.sql
-- =================================================================
-- This file contains all Views and Remote Procedure Calls (RPCs)
-- used for analytics, reporting, and complex data retrieval.

-- ==========================================
-- 1. VIEWS
-- ==========================================

-- View: Ticket Evaluations
-- Used to display closed tickets with their ratings and technician details
DROP VIEW IF EXISTS ticket_evaluations_view;
CREATE OR REPLACE VIEW ticket_evaluations_view AS
SELECT 
    t.id,
    t.ticket_number,
    t.title,
    t.rating,
    t.rating_comment,
    t.closed_at,
    p.full_name as technician_name,
    b.name as branch_name
FROM tickets t
LEFT JOIN profiles p ON t.assigned_to = p.id
LEFT JOIN branches b ON t.branch_id = b.id
WHERE t.status IN ('closed', 'resolved') AND t.rating IS NOT NULL;

-- ==========================================
-- 2. REMOTE PROCEDURE CALLS (RPCs)
-- ==========================================

-- RPC: get_analytics_summary
-- Provides comprehensive analytics for the dashboard
CREATE OR REPLACE FUNCTION get_analytics_summary()
RETURNS JSONB AS $$
DECLARE
  v_tickets_by_month JSONB;
  v_tickets_by_branch JSONB;
  v_performance_by_tech JSONB;
  v_category_distribution JSONB;
  v_tickets_by_brand JSONB;
  v_tickets_by_sector JSONB;
  v_tickets_by_gov JSONB;
BEGIN
  -- 1. Tickets by Month (Last 6 months)
  WITH months AS (
    SELECT generate_series(
      date_trunc('month', CURRENT_DATE) - INTERVAL '5 months',
      date_trunc('month', CURRENT_DATE),
      '1 month'::interval
    ) AS month_start
  ),
  monthly_stats AS (
    SELECT
      date_trunc('month', created_at) AS month_start,
      COUNT(*) AS total_count,
      COUNT(*) FILTER (WHERE status IN ('closed', 'resolved')) AS resolved_count
    FROM tickets
    WHERE created_at >= (date_trunc('month', CURRENT_DATE) - INTERVAL '5 months')
    GROUP BY 1
  )
  SELECT jsonb_agg(
    jsonb_build_object(
      'month', to_char(m.month_start, 'Mon YYYY'),
      'count', COALESCE(s.total_count, 0),
      'resolved', COALESCE(s.resolved_count, 0),
      'rawDate', m.month_start
    ) ORDER BY m.month_start
  ) INTO v_tickets_by_month
  FROM months m
  LEFT JOIN monthly_stats s ON m.month_start = s.month_start;

  -- 2. Tickets by Branch (Top 10)
  SELECT jsonb_agg(t) INTO v_tickets_by_branch
  FROM (
    SELECT
      b.name,
      COUNT(t.id) AS value
    FROM tickets t
    JOIN branches b ON t.branch_id = b.id
    GROUP BY b.name
    ORDER BY value DESC
    LIMIT 10
  ) t;

  -- 3. Performance by Technician
  SELECT jsonb_agg(t) INTO v_performance_by_tech
  FROM (
    SELECT
      p.full_name AS name,
      COUNT(t.id) AS total,
      ROUND(AVG(EXTRACT(EPOCH FROM (t.resolved_at - t.started_at))/3600)::numeric, 1) AS "avgTime"
    FROM tickets t
    JOIN profiles p ON t.assigned_to = p.id
    WHERE p.role = 'technician'
    GROUP BY p.full_name
    ORDER BY total DESC
    LIMIT 10
  ) t;

  -- 4. Category Distribution
  SELECT jsonb_agg(t) INTO v_category_distribution
  FROM (
    SELECT
      fc.name,
      COUNT(t.id) AS value
    FROM tickets t
    JOIN fault_categories fc ON t.category_id = fc.id
    GROUP BY fc.name
  ) t;

  -- 5. Tickets by Brand
  SELECT jsonb_agg(t) INTO v_tickets_by_brand
  FROM (
    SELECT
      b.brand AS name,
      COUNT(t.id) AS value
    FROM tickets t
    JOIN branches b ON t.branch_id = b.id
    WHERE b.brand IS NOT NULL
    GROUP BY b.brand
    ORDER BY value DESC
  ) t;

  -- 6. Tickets by Sector
  SELECT jsonb_agg(t) INTO v_tickets_by_sector
  FROM (
    SELECT
      b.sector AS name,
      COUNT(t.id) AS value
    FROM tickets t
    JOIN branches b ON t.branch_id = b.id
    WHERE b.sector IS NOT NULL
    GROUP BY b.sector
    ORDER BY value DESC
  ) t;

  -- 7. Tickets by Governorate
  SELECT jsonb_agg(t) INTO v_tickets_by_gov
  FROM (
    SELECT
      b.governorate AS name,
      COUNT(t.id) AS value
    FROM tickets t
    JOIN branches b ON t.branch_id = b.id
    WHERE b.governorate IS NOT NULL
    GROUP BY b.governorate
    ORDER BY value DESC
  ) t;

  RETURN jsonb_build_object(
    'ticketsByMonth', COALESCE(v_tickets_by_month, '[]'::jsonb),
    'ticketsByBranch', COALESCE(v_tickets_by_branch, '[]'::jsonb),
    'performanceByTech', COALESCE(v_performance_by_tech, '[]'::jsonb),
    'categoryDistribution', COALESCE(v_category_distribution, '[]'::jsonb),
    'ticketsByBrand', COALESCE(v_tickets_by_brand, '[]'::jsonb),
    'ticketsBySector', COALESCE(v_tickets_by_sector, '[]'::jsonb),
    'ticketsByGov', COALESCE(v_tickets_by_gov, '[]'::jsonb)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC: bulk_import_data
-- Used for importing data from Excel/CSV files
CREATE OR REPLACE FUNCTION bulk_import_data(
  p_table_name TEXT,
  p_data JSONB
)
RETURNS JSONB AS $$
DECLARE
  v_role TEXT;
BEGIN
  -- Security check: Ensure the user is an admin or manager
  SELECT role INTO v_role FROM profiles WHERE id = auth.uid();
  IF v_role NOT IN ('admin', 'manager') THEN
    RAISE EXCEPTION 'Unauthorized: Only admins and managers can perform bulk imports';
  END IF;

  -- Perform the insert
  EXECUTE format('
    INSERT INTO %I 
    SELECT * FROM jsonb_populate_recordset(null::%I, $1)
  ', p_table_name, p_table_name)
  USING p_data;
  
  RETURN jsonb_build_object('success', true, 'message', 'Data imported successfully');
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
