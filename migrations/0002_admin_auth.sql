-- Admin sign-in with a password (replaces Cloudflare Access).

-- Signed-in sessions. Only a SHA-256 hash of each session token is stored, so
-- a leaked database can't be used to sign in.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

-- Failed password attempts, for lockouts (per IP address and overall).
CREATE TABLE IF NOT EXISTS login_failures (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS login_failures_ip_at ON login_failures (ip, at);
CREATE INDEX IF NOT EXISTS login_failures_at ON login_failures (at);
