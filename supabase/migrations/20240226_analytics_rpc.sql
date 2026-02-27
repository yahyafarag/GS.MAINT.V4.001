-- Function to get analytics summary efficiently
CREATE OR REPLACE FUNCTION get_analytics_summary()
RETURNS JSONB AS $$
DECLARE
  v_tickets_by_month JSONB;
  v_tickets_by_branch JSONB;
  v_performance_by_tech JSONB;
  v_category_distribution JSONB;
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

  RETURN jsonb_build_object(
    'ticketsByMonth', COALESCE(v_tickets_by_month, '[]'::jsonb),
    'ticketsByBranch', COALESCE(v_tickets_by_branch, '[]'::jsonb),
    'performanceByTech', COALESCE(v_performance_by_tech, '[]'::jsonb),
    'categoryDistribution', COALESCE(v_category_distribution, '[]'::jsonb)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
