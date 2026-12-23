ALTER TABLE profile_submissions ADD COLUMN submission_id TEXT;
ALTER TABLE profile_submissions ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'PENDING'
  CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED'));
ALTER TABLE profile_submissions ADD COLUMN gmail_thread_id TEXT;
ALTER TABLE profile_submissions ADD COLUMN approved_at TEXT;
ALTER TABLE profile_submissions ADD COLUMN approval_email_message_id TEXT;
ALTER TABLE profile_submissions ADD COLUMN approval_notice_sent_at TEXT;
ALTER TABLE profile_submissions ADD COLUMN approval_notice_email_id TEXT;
ALTER TABLE profile_submissions ADD COLUMN publication_status TEXT NOT NULL DEFAULT 'NOT_PUBLISHED'
  CHECK (publication_status IN ('NOT_PUBLISHED', 'PUBLISHED', 'DUPLICATE'));
ALTER TABLE profile_submissions ADD COLUMN website_host TEXT;
ALTER TABLE profile_submissions ADD COLUMN slug TEXT;

UPDATE profile_submissions SET submission_id = 'HS-' || id WHERE submission_id IS NULL;

CREATE TRIGGER IF NOT EXISTS trg_profile_submission_assign_id
AFTER INSERT ON profile_submissions
WHEN NEW.submission_id IS NULL
BEGIN
  UPDATE profile_submissions SET submission_id = 'HS-' || NEW.id WHERE id = NEW.id;
END;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profile_submissions_submission_id
  ON profile_submissions(submission_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_profile_submissions_slug
  ON profile_submissions(slug) WHERE slug IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_profile_submissions_published_host
  ON profile_submissions(website_host)
  WHERE approval_status = 'APPROVED' AND publication_status = 'PUBLISHED' AND website_host IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_profile_submissions_approval
  ON profile_submissions(approval_status, created_at);

CREATE TABLE IF NOT EXISTS processed_gmail_messages (
  gmail_message_id TEXT PRIMARY KEY,
  submission_id TEXT,
  outcome TEXT NOT NULL,
  processed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS approval_audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_id TEXT,
  gmail_thread_id TEXT,
  gmail_message_id TEXT UNIQUE,
  actor_email TEXT,
  command TEXT,
  outcome TEXT NOT NULL,
  status_after TEXT,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gmail_sync_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  cursor_epoch INTEGER NOT NULL DEFAULT 0,
  last_started_at TEXT,
  last_success_at TEXT,
  last_error TEXT
);
INSERT OR IGNORE INTO gmail_sync_state (id, cursor_epoch) VALUES (1, 0);

CREATE TABLE IF NOT EXISTS approval_processing_errors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  stage TEXT NOT NULL,
  error_type TEXT,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
