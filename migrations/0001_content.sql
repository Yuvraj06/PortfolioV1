-- All site content (projects, live projects, bio, links) is one JSON document:
-- small, always edited together, and saved atomically.
CREATE TABLE IF NOT EXISTS content (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Every save keeps the previous version, so a bad edit can be undone.
CREATE TABLE IF NOT EXISTS revisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
