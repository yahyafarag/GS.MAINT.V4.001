DO $$
DECLARE
  cols text;
BEGIN
  SELECT string_agg(column_name, ', ') INTO cols
  FROM information_schema.columns
  WHERE table_name = 'tickets';
  RAISE EXCEPTION 'Columns in tickets: %', cols;
END $$;
