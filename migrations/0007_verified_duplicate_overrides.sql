ALTER TABLE photographer_listing_updates ADD COLUMN identity_website TEXT;
ALTER TABLE photographer_listing_updates ADD COLUMN identity_email TEXT;
ALTER TABLE photographer_listing_updates ADD COLUMN name TEXT;
ALTER TABLE photographer_listing_updates ADD COLUMN area TEXT;
ALTER TABLE photographer_listing_updates ADD COLUMN price TEXT;
ALTER TABLE photographer_listing_updates ADD COLUMN specialty TEXT;
ALTER TABLE photographer_listing_updates ADD COLUMN exact_identity_verified INTEGER NOT NULL DEFAULT 0
  CHECK (exact_identity_verified IN (0, 1));

UPDATE photographer_listing_updates
SET identity_website = (
      SELECT website FROM profile_submissions
      WHERE website_host = photographer_listing_updates.website_host
        AND approval_status = 'APPROVED' AND publication_status IN ('PUBLISHED', 'DUPLICATE')
      ORDER BY approved_at DESC LIMIT 1
    ),
    identity_email = (
      SELECT email FROM profile_submissions
      WHERE website_host = photographer_listing_updates.website_host
        AND approval_status = 'APPROVED' AND publication_status IN ('PUBLISHED', 'DUPLICATE')
      ORDER BY approved_at DESC LIMIT 1
    )
WHERE identity_website IS NULL AND identity_email IS NULL;
