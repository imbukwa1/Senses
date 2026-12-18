BEGIN;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS system_role VARCHAR(64) NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_system_role_check'
      AND conrelid = 'users'::regclass
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT users_system_role_check
      CHECK (system_role IS NULL OR system_role = 'executive_management');
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS users_system_role_idx
  ON users(system_role)
  WHERE system_role IS NOT NULL;

COMMIT;

-- Rollback:
-- DROP INDEX IF EXISTS users_system_role_idx;
-- ALTER TABLE users DROP CONSTRAINT IF EXISTS users_system_role_check;
-- ALTER TABLE users DROP COLUMN IF EXISTS system_role;
