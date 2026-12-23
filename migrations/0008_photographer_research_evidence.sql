CREATE TABLE IF NOT EXISTS photographer_research_evidence (
  website_host TEXT NOT NULL,
  research_kind TEXT NOT NULL CHECK (research_kind IN ('pricing', 'popularity')),
  entity_key TEXT NOT NULL,
  metric_key TEXT NOT NULL,
  metric_value TEXT,
  source_url TEXT,
  verified_at TEXT NOT NULL CHECK (verified_at GLOB '????-??-??'),
  status TEXT NOT NULL CHECK (status IN ('verified', 'ambiguous', 'contact_required', 'unavailable', 'unverified')),
  note TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (website_host, research_kind, entity_key, metric_key)
);

CREATE INDEX IF NOT EXISTS idx_photographer_research_kind_host
  ON photographer_research_evidence(research_kind, website_host);
