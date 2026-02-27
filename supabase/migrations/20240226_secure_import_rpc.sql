-- Function to handle bulk import securely
CREATE OR REPLACE FUNCTION bulk_import_data(
  p_table_name TEXT,
  p_data JSONB
) RETURNS JSONB AS $$
DECLARE
  v_role TEXT;
BEGIN
  -- Get current user role
  SELECT role INTO v_role FROM profiles WHERE id = auth.uid();

  -- Security Checks
  -- 1. Prevent importing into system tables or sensitive tables by non-admins
  IF p_table_name = 'profiles' AND v_role != 'admin' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Access Denied: Only admins can import profiles');
  END IF;

  -- 2. Prevent importing into inventory_transactions directly (should use process_inventory_transaction)
  IF p_table_name = 'inventory_transactions' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Direct import not allowed for transactions');
  END IF;

  -- Perform the insert
  -- Note: This assumes the JSON keys match the table columns. 
  -- jsonb_populate_recordset(null::target_table, jsonb_data) is safer but requires dynamic SQL for dynamic tables.
  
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
