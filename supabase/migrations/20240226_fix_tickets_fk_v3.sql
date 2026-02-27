-- Ensure profiles table exists and has a primary key
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN
        RAISE EXCEPTION 'Table profiles does not exist';
    END IF;
END $$;

-- Drop existing constraint if any
ALTER TABLE tickets DROP CONSTRAINT IF EXISTS tickets_assigned_to_fkey;
ALTER TABLE tickets DROP CONSTRAINT IF EXISTS tickets_profile_id_fkey;

-- Add the constraint explicitly
ALTER TABLE tickets
ADD CONSTRAINT tickets_assigned_to_fkey
FOREIGN KEY (assigned_to)
REFERENCES profiles(id)
ON DELETE SET NULL;

-- Force schema cache reload (by notifying PostgREST if possible, or just by DDL)
NOTIFY pgrst, 'reload schema';
