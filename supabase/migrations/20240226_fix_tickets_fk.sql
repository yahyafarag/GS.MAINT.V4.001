-- Fix foreign key relationship for tickets.assigned_to -> profiles.id
-- We drop the constraint if it exists to ensure we have a known name
ALTER TABLE tickets DROP CONSTRAINT IF EXISTS tickets_assigned_to_fkey;

-- We also drop any other potential constraints on this column to avoid duplicates if possible, 
-- but we can't easily know their names without querying. 
-- So we just add the standard one.

ALTER TABLE tickets
ADD CONSTRAINT tickets_assigned_to_fkey
FOREIGN KEY (assigned_to)
REFERENCES profiles(id);
