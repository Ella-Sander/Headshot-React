ALTER TABLE profile_submissions ADD COLUMN instagram_url TEXT;
ALTER TABLE profile_submissions ADD COLUMN session_setting TEXT;
ALTER TABLE profile_submissions ADD COLUMN package_type TEXT;
ALTER TABLE profile_submissions ADD COLUMN includes_retouched INTEGER CHECK (includes_retouched IN (0, 1) OR includes_retouched IS NULL);

CREATE TABLE submission_portfolio_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_id TEXT NOT NULL REFERENCES profile_submissions(submission_id) ON DELETE CASCADE,
  website_host TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('image/png', 'image/jpeg', 'image/webp')),
  image_data BLOB NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_submission_portfolio_photos_submission
  ON submission_portfolio_photos(submission_id, position);
CREATE INDEX idx_submission_portfolio_photos_host
  ON submission_portfolio_photos(website_host);

CREATE TABLE photographer_listing_updates (
  website_host TEXT PRIMARY KEY,
  instagram_url TEXT,
  session_setting TEXT,
  package_type TEXT,
  includes_retouched INTEGER CHECK (includes_retouched IN (0, 1) OR includes_retouched IS NULL),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
