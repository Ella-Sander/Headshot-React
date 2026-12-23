CREATE TABLE website_previews (
  website_url TEXT PRIMARY KEY NOT NULL,
  image_url TEXT,
  checked_at INTEGER,
  retry_after INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0
);
