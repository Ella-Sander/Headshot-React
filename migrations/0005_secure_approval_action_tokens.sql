ALTER TABLE approval_audit_events ADD COLUMN approval_token_hash TEXT;

CREATE TABLE approval_action_tokens (
  token_hash TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('APPROVED', 'REJECTED')),
  expires_at INTEGER NOT NULL,
  used_at TEXT,
  decision_at TEXT,
  decision_result TEXT CHECK (decision_result IN ('APPROVED', 'REJECTED', 'DUPLICATE', 'EXPIRED') OR decision_result IS NULL),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_approval_action_tokens_submission
  ON approval_action_tokens(submission_id, action, expires_at);
