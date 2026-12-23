ALTER TABLE profile_submissions ADD COLUMN photographer_confirmation_status TEXT NOT NULL DEFAULT 'not_applicable'
  CHECK (photographer_confirmation_status IN ('not_applicable', 'pending', 'sent', 'failed'));
ALTER TABLE profile_submissions ADD COLUMN photographer_confirmation_email_id TEXT;
ALTER TABLE profile_submissions ADD COLUMN photographer_confirmation_attempted_at TEXT;
