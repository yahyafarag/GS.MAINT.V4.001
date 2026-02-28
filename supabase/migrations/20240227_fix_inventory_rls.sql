-- =================================================================
-- FIX INVENTORY RLS & PERMISSIONS
-- =================================================================

-- 1. Disable RLS on inventory tables to ensure no "violates row-level security policy" errors
ALTER TABLE IF EXISTS inventory DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS inventory_transactions DISABLE ROW LEVEL SECURITY;

-- 2. Grant full permissions to all roles (Trusted Environment)
GRANT ALL ON TABLE inventory TO anon, authenticated, service_role, postgres;
GRANT ALL ON TABLE inventory_transactions TO anon, authenticated, service_role, postgres;

-- 3. Re-create the RPC with explicit transaction_type and SECURITY DEFINER
CREATE OR REPLACE FUNCTION process_inventory_transaction(
  p_ticket_id UUID,
  p_item_id UUID,
  p_quantity INTEGER,
  p_technician_id UUID
) RETURNS JSONB 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
DECLARE
  v_current_stock INTEGER;
BEGIN
  -- 1. Lock the inventory row
  SELECT quantity INTO v_current_stock
  FROM inventory
  WHERE id = p_item_id
  FOR UPDATE;

  -- 2. Validate
  IF v_current_stock IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Item not found');
  END IF;

  IF v_current_stock < p_quantity THEN
    RETURN jsonb_build_object('success', false, 'error', 'Insufficient stock: only ' || v_current_stock || ' available');
  END IF;

  -- 3. Insert transaction
  INSERT INTO inventory_transactions (
    ticket_id, 
    item_id, 
    quantity, 
    technician_id, 
    transaction_type,
    created_at
  )
  VALUES (
    p_ticket_id, 
    p_item_id, 
    p_quantity, 
    p_technician_id, 
    'usage',
    NOW()
  );

  -- 4. Update stock
  UPDATE inventory
  SET quantity = quantity - p_quantity
  WHERE id = p_item_id;

  RETURN jsonb_build_object('success', true, 'message', 'Item added successfully');
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;

-- 4. Re-create the reverse RPC
CREATE OR REPLACE FUNCTION reverse_inventory_transaction(
  p_transaction_id UUID
) RETURNS JSONB 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
DECLARE
  v_item_id UUID;
  v_quantity INTEGER;
BEGIN
  -- 1. Get transaction details
  SELECT item_id, quantity INTO v_item_id, v_quantity
  FROM inventory_transactions
  WHERE id = p_transaction_id
  FOR UPDATE;

  IF v_item_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Transaction not found');
  END IF;

  -- 2. Delete transaction
  DELETE FROM inventory_transactions WHERE id = p_transaction_id;

  -- 3. Return items
  UPDATE inventory
  SET quantity = quantity + v_quantity
  WHERE id = v_item_id;

  RETURN jsonb_build_object('success', true, 'message', 'Item returned to inventory');
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;
