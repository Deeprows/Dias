PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS professional_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  profession TEXT NOT NULL,
  category_id TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  linkedin_url TEXT,
  avatar_url TEXT NOT NULL DEFAULT '',
  country_code TEXT NOT NULL DEFAULT 'NG',
  city TEXT NOT NULL DEFAULT '',
  years_experience TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review','approved','rejected')),
  admin_note TEXT,
  verified_at TEXT,
  verified_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_professional_profiles_public
  ON professional_profiles(status, category_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_professional_profiles_owner
  ON professional_profiles(user_id);

CREATE TABLE IF NOT EXISTS professional_portfolio_projects (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES professional_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_urls_json TEXT NOT NULL DEFAULT '[]',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_professional_projects_profile
  ON professional_portfolio_projects(profile_id, sort_order, created_at);
