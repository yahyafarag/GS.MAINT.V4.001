-- =================================================================
-- FINAL SYSTEM LIBERATION (RLS DISABLE & PERMISSIONS FIX)
-- =================================================================

-- 1. Disable RLS on ALL Tables
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
        EXECUTE 'ALTER TABLE IF EXISTS ' || quote_ident(r.tablename) || ' DISABLE ROW LEVEL SECURITY';
    END LOOP;
END $$;

-- 2. Grant ALL Permissions to Everyone
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- 3. Fix Inventory RPCs (Explicitly setting transaction_type and search_path)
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
