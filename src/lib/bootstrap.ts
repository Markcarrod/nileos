import { query } from "./db";
import { DEFAULT_WIGS } from "./data";
import { hashPassword } from "./security";

declare global {
  var __nqDbBootstrappedV4: boolean | undefined;
  var __nqDbBootstrapPromiseV4: Promise<void> | undefined;
}

const RETIRED_PLACEHOLDER_SLUGS = [
  "oasis-chestnut-bone-straight-bob-14",
  "sahara-obsidian-bone-straight-28",
  "gilded-emerald-balayage-straight-22",
  "royal-obsidian-bone-straight-30",
  "pharaoh-mocha-bone-straight-18",
  "solstice-caramel-bone-straight-26",
  "velvet-noir-blunt-bob-12",
  "luxor-cinnamon-bone-straight-20",
  "emerald-starlight-bone-straight-24",
  "oasis-chestnut-silk-bob",
  "sahara-deep-wave",
  "gilded-emerald-highlight",
];

const BOOTSTRAP_SQL = `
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
  price_worth TEXT,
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
ALTER TABLE wigs ADD COLUMN IF NOT EXISTS price_worth TEXT;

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

CREATE TABLE IF NOT EXISTS entry_status_history (
  id SERIAL PRIMARY KEY,
  entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT,
  changed_by_admin_id INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
`;

export function hasDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);
}

export async function ensureDatabaseReady(): Promise<void> {
  if (!hasDatabaseConfigured()) return;
  if (globalThis.__nqDbBootstrappedV4) return;

  if (!globalThis.__nqDbBootstrapPromiseV4) {
    globalThis.__nqDbBootstrapPromiseV4 = (async () => {
      await query(BOOTSTRAP_SQL);

      await query(
        `INSERT INTO campaign_settings (id, title, banner_text, open_at, close_at, is_paused)
         VALUES (
           1,
           'Creator Collaboration & Wig Seeding Campaign',
           'Nile & Quill Beauty · Creator Collaboration & Wig Seeding',
           NOW() - INTERVAL '1 day',
           NOW() + INTERVAL '90 days',
           FALSE
         )
         ON CONFLICT (id) DO NOTHING`
      );

      // Remove retired placeholder wigs 4–12 (while preserving wigs 1–3 and any custom wigs added later)
      await query(
        `DELETE FROM wigs w
         WHERE w.slug = ANY($1::text[])
           AND NOT EXISTS (SELECT 1 FROM entries e WHERE e.wig_id = w.id)
           AND NOT EXISTS (SELECT 1 FROM entry_wigs ew WHERE ew.wig_id = w.id)`,
        [RETIRED_PLACEHOLDER_SLUGS]
      );
      await query(
        `UPDATE wigs SET is_active = FALSE WHERE slug = ANY($1::text[])`,
        [RETIRED_PLACEHOLDER_SLUGS]
      );

      // Seed the initial 3 wigs only if the wigs table is empty
      const existingCountRes = await query<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM wigs WHERE is_active = TRUE"
      );
      if ((existingCountRes.rows[0]?.cnt || 0) === 0) {
        for (const wig of DEFAULT_WIGS) {
          await query(
            `INSERT INTO wigs (
               slug, name, description, length, texture, color, price_worth, lace_type,
               image_url, quantity_available, is_active, sort_order
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
             ON CONFLICT (slug) DO NOTHING`,
            [
              wig.slug,
              wig.name,
              wig.description,
              wig.length,
              wig.texture,
              wig.color,
              wig.price_worth || "$350",
              wig.lace_type,
              wig.image_url,
              wig.quantity_available,
              wig.is_active,
              wig.sort_order,
            ]
          );
        }
      }

      // Populate initial luxury price_worth on the 3 catalog wigs where NULL (or migrate initial $50 default on sort_order=3)
      await query(`UPDATE wigs SET price_worth = '$380' WHERE sort_order = 1 AND price_worth IS NULL`);
      await query(`UPDATE wigs SET price_worth = '$340' WHERE sort_order = 2 AND price_worth IS NULL`);
      await query(`UPDATE wigs SET price_worth = '$360' WHERE sort_order = 3 AND (price_worth IS NULL OR price_worth = '$50')`);
      await query(`UPDATE wigs SET price_worth = '$350' WHERE price_worth IS NULL`);

      const seedEmail = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
      const seedPassword = process.env.ADMIN_SEED_PASSWORD;
      const seedName =
        process.env.ADMIN_SEED_NAME?.trim() || "Nile & Quill Admin";

      if (seedEmail && seedPassword && seedPassword.length >= 8) {
        await query(
          `INSERT INTO admin_users (email, name, password_hash, role, is_active)
           VALUES ($1, $2, $3, 'superadmin', TRUE)
           ON CONFLICT (email) DO NOTHING`,
          [seedEmail, seedName, hashPassword(seedPassword)]
        );
      }

      globalThis.__nqDbBootstrappedV4 = true;
    })().catch((err) => {
      globalThis.__nqDbBootstrapPromiseV4 = undefined;
      throw err;
    });
  }

  await globalThis.__nqDbBootstrapPromiseV4;
}
