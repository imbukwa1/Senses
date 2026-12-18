BEGIN;

ALTER TABLE calendar_events
  ADD COLUMN IF NOT EXISTS project_id UUID NULL REFERENCES projects(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS calendar_events_project_id_idx
ON calendar_events(project_id);

COMMIT;

-- Rollback:
-- DROP INDEX IF EXISTS calendar_events_project_id_idx;
-- ALTER TABLE calendar_events DROP COLUMN IF EXISTS project_id;
