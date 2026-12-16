-- Nile & Quill Beauty — Creator Collaboration & Wig Seeding Database Schema
-- Compatible with Neon Postgres / Vercel Postgres / PostgreSQL 15+

CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wigs (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  length TEXT NOT NULL,
  texture TEXT NOT NULL,
  color TEXT NOT NULL,
  price_worth TEXT DEFAULT '$350',
  lace_type TEXT NOT NULL DEFAULT '13x4 HD Transparent Lace',
  image_url TEXT NOT NULL,
  quantity_available INTEGER NOT NULL DEFAULT 5 CHECK (quantity_available >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campaign_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  title TEXT NOT NULL DEFAULT 'Creator Collaboration & Wig Seeding Campaign',
  banner_text TEXT NOT NULL DEFAULT 'Nile & Quill Beauty · Creator Seeding & Luxury Virgin Hair',
  open_at TIMESTAMPTZ NOT NULL,
  close_at TIMESTAMPTZ NOT NULL,
  is_paused BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reference_codes (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  creator_name TEXT,
  creator_email TEXT,
  max_uses INTEGER NOT NULL DEFAULT 1 CHECK (max_uses >= 1),
  times_used INTEGER NOT NULL DEFAULT 0 CHECK (times_used >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_email TEXT,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reference_codes_code ON reference_codes(code);
CREATE INDEX IF NOT EXISTS idx_reference_codes_created_at ON reference_codes(created_at DESC);

CREATE TABLE IF NOT EXISTS entries (
  id SERIAL PRIMARY KEY,
  tracking_code TEXT UNIQUE NOT NULL,
  reference_code TEXT,
  wig_id INTEGER NOT NULL REFERENCES wigs(id) ON DELETE RESTRICT,
  full_name TEXT NOT NULL,
  creator_name TEXT,
  email TEXT NOT NULL,
  email_normalized TEXT UNIQUE NOT NULL,
  phone TEXT NOT NULL,
  phone_normalized TEXT UNIQUE NOT NULL,
  primary_social TEXT,
  secondary_social TEXT,
  address_line TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Nigeria',
  nearest_landmark TEXT,
  dispatch_phone TEXT,
  delivery_window TEXT,
  wig_preferences TEXT,
  compensation_option TEXT,
  payment_details TEXT,
  can_deliver_5_days TEXT,
  earliest_submission_date TEXT,
  content_usage_rights TEXT,
  agreed_3_wig_deliverable BOOLEAN NOT NULL DEFAULT TRUE,
  agreed_zero_cost_pickup BOOLEAN NOT NULL DEFAULT TRUE,
  agreed_wig_care BOOLEAN NOT NULL DEFAULT TRUE,
  agreed_pickup_readiness BOOLEAN NOT NULL DEFAULT TRUE,
  agreed_payout_release BOOLEAN NOT NULL DEFAULT TRUE,
  social_handle TEXT,
  social_platform TEXT,
  follower_range TEXT,
  video_turnaround_days TEXT,
  content_plan TEXT,
  consent_accepted BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'received'
    CHECK (status IN ('received', 'under_review', 'approved', 'not_approved', 'shipped', 'delivered')),
  admin_note TEXT,
  logistics_company TEXT,
  tracking_number TEXT,
  tracking_url TEXT,
  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe migrations for existing databases
ALTER TABLE entries ADD COLUMN IF NOT EXISTS reference_code TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS creator_name TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS primary_social TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS secondary_social TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS nearest_landmark TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS dispatch_phone TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS delivery_window TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS wig_preferences TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS compensation_option TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS payment_details TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS can_deliver_5_days TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS earliest_submission_date TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS content_usage_rights TEXT;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS agreed_3_wig_deliverable BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS agreed_zero_cost_pickup BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS agreed_wig_care BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS agreed_pickup_readiness BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE entries ADD COLUMN IF NOT EXISTS agreed_payout_release BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_entries_status ON entries(status);
CREATE INDEX IF NOT EXISTS idx_entries_wig_id ON entries(wig_id);
CREATE INDEX IF NOT EXISTS idx_entries_reference_code ON entries(reference_code);
CREATE INDEX IF NOT EXISTS idx_entries_created_at ON entries(created_at DESC);

CREATE TABLE IF NOT EXISTS entry_wigs (
  id SERIAL PRIMARY KEY,
  entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  wig_id INTEGER NOT NULL REFERENCES wigs(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (entry_id, wig_id)
);

CREATE INDEX IF NOT EXISTS idx_entry_wigs_entry_id ON entry_wigs(entry_id);
CREATE INDEX IF NOT EXISTS idx_entry_wigs_wig_id ON entry_wigs(wig_id);

CREATE TABLE IF NOT EXISTS entry_status_history (
  id SERIAL PRIMARY KEY,
  entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT,
  changed_by_admin_id INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_entry_status_history_entry_id ON entry_status_history(entry_id);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id SERIAL PRIMARY KEY,
  admin_id INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  admin_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at ON admin_audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  reset_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
