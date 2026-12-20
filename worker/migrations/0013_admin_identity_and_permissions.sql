-- Dedicated administrator identities, separate from marketplace customers and merchants.
-- Apply this migration independently to Production and Preview; never copy account rows between them.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS admin_accounts (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('super_admin','admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','disabled')),
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_iterations INTEGER NOT NULL DEFAULT 310000,
  created_by TEXT REFERENCES admin_accounts(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  last_login_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_single_super_admin
  ON admin_accounts(role) WHERE role='super_admin';
CREATE INDEX IF NOT EXISTS idx_admin_accounts_status_role
  ON admin_accounts(status,role);

CREATE TABLE IF NOT EXISTS admin_account_permissions (
  admin_account_id TEXT NOT NULL REFERENCES admin_accounts(id) ON DELETE CASCADE,
  permission_key TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY(admin_account_id,permission_key)
);
CREATE INDEX IF NOT EXISTS idx_admin_permissions_key
  ON admin_account_permissions(permission_key);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  admin_account_id TEXT NOT NULL REFERENCES admin_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  last_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_account
  ON admin_sessions(admin_account_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expiry
  ON admin_sessions(expires_at);

CREATE TABLE IF NOT EXISTS admin_account_sequence (
  id INTEGER PRIMARY KEY CHECK(id=1),
  next_value INTEGER NOT NULL DEFAULT 1 CHECK(next_value>0)
);
INSERT OR IGNORE INTO admin_account_sequence(id,next_value) VALUES(1,1);
