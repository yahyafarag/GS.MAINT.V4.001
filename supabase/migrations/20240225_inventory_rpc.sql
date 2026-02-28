-- Function to handle inventory transactions atomically
CREATE OR REPLACE FUNCTION process_inventory_transaction(
  p_ticket_id UUID,
  p_item_id UUID,
  p_quantity INTEGER,
  p_technician_id UUID
) RETURNS JSONB AS $$
DECLARE
  v_current_stock INTEGER;
  v_item_name TEXT;
BEGIN
  -- 1. Lock the inventory row for update to prevent race conditions
  SELECT quantity, item_name INTO v_current_stock, v_item_name
  FROM inventory
  WHERE id = p_item_id
  FOR UPDATE;

  -- 2. Validate stock
  IF v_current_stock IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Item not found');
  END IF;

  IF v_current_stock < p_quantity THEN
    RETURN jsonb_build_object('success', false, 'error', 'Insufficient stock: only ' || v_current_stock || ' available');
  END IF;

  -- 3. Insert transaction record
  INSERT INTO inventory_transactions (ticket_id, item_id, quantity, technician_id, transaction_type)
  VALUES (p_ticket_id, p_item_id, p_quantity, p_technician_id, 'usage');

  -- 4. Update inventory stock
  UPDATE inventory
  SET quantity = quantity - p_quantity
  WHERE id = p_item_id;

  RETURN jsonb_build_object('success', true, 'message', 'Item added successfully', 'new_stock', v_current_stock - p_quantity);
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to reverse inventory transaction (delete/return item)
CREATE OR REPLACE FUNCTION reverse_inventory_transaction(
  p_transaction_id UUID
) RETURNS JSONB AS $$
DECLARE
  v_item_id UUID;
  v_quantity INTEGER;
BEGIN
  -- 1. Get transaction details and lock row
  SELECT item_id, quantity INTO v_item_id, v_quantity
  FROM inventory_transactions
  WHERE id = p_transaction_id
  FOR UPDATE;

  IF v_item_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Transaction not found');
  END IF;

  -- 2. Delete transaction
  DELETE FROM inventory_transactions WHERE id = p_transaction_id;

  -- 3. Return items to inventory
  UPDATE inventory
  SET quantity = quantity + v_quantity
  WHERE id = v_item_id;

  RETURN jsonb_build_object('success', true, 'message', 'Item returned to inventory');
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
