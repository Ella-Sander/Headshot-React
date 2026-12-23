ALTER TABLE profile_submissions ADD COLUMN media_permission INTEGER NOT NULL DEFAULT 0
  CHECK (media_permission IN (0, 1));
