import { query } from "./db";
import { ensureDatabaseReady } from "./bootstrap";
import type { CampaignSettings, Wig } from "./types";

export const DEFAULT_WIGS: Wig[] = [
  {
    id: 1,
    slug: "nile-crown-bone-straight-24",
    name: "Nile Crown Bone Straight",
    description:
      "Ultra-sleek 100% virgin Brazilian bone straight hair with an invisible 13x4 HD lace hairline that melts effortlessly for a glass-hair finish.",
    length: "24 inches",
    texture: "Bone Straight",
    color: "#1B Jet Black",
    price_worth: "$500",
    lace_type: "13x4 HD Transparent Lace",
    image_url: "/images/wigs/nile-crown.jpg",
    quantity_available: 10,
    is_active: true,
    sort_order: 1,
  },
  {
    id: 2,
    slug: "cleopatra-espresso-bone-straight-22",
    name: "Nile Fringe Bone Straight",
    description:
      "Silky, flat-ironed bone straight strands with full fringe and breathable glueless cap construction.",
    length: "18 inches",
    texture: "Bone Straight",
    color: "#1B Natural Black",
    price_worth: "$500",
    lace_type: "5x5 HD Closure Glueless",
    image_url: "/images/wigs/cleopatra-velvet.svg",
    quantity_available: 5,
    is_active: true,
    sort_order: 2,
  },
  {
    id: 3,
    slug: "kemet-honey-gold-bone-straight-20",
    name: "Nile Fringe Body Wave",
    description:
      "Soft, voluminous body wave layers with a tailored fringe for effortless movement and natural shine.",
    length: "20 inches",
    texture: "Body Wave",
    color: "#1 Jet Black",
    price_worth: "$500",
    lace_type: "5x5 HD Closure Glueless",
    image_url: "/images/wigs/kemet-honey.svg",
    quantity_available: 4,
    is_active: true,
    sort_order: 3,
  },
];

export const DEFAULT_MYSTERY_WIG = {
  name: "Mystery $50 Wig (Need Unboxing to See)",
  shortName: "Mystery $50 Unboxing Wig",
  description:
    "Automatically included as the 3rd wig in every creator seeding box. Sealed surprise style — need unboxing on camera to see!",
  length: "Surprise Length",
  texture: "Need Unboxing to See",
  color: "Surprise Shade",
  price_worth: "$50",
  image_url: "/images/wigs/mystery-unbox.svg",
} as const;

export const DEFAULT_CAMPAIGN: CampaignSettings = {
  id: 1,
  title: "Creator Collaboration & Wig Seeding Campaign",
  banner_text: "Nile & Quill Beauty · Creator Collaboration & Wig Seeding",
  open_at: "2026-12-01T00:00:00.000Z",
  close_at: "2026-12-31T23:59:59.000Z",
  is_paused: false,
  updated_at: "2026-12-01T00:00:00.000Z",
};

export async function getPublicWigs(): Promise<Wig[]> {
  try {
    await ensureDatabaseReady();
    const res = await query<Wig>(
      `
      SELECT
        w.id, w.slug, w.name, w.description, w.length, w.texture, w.color,
        w.price_worth, w.lace_type, w.image_url, w.quantity_available, w.is_active, w.sort_order,
        COALESCE(SUM(CASE WHEN e.status IN ('approved', 'shipped', 'delivered') THEN 1 ELSE 0 END), 0)::int AS approved_count
      FROM wigs w
      LEFT JOIN entry_wigs ew ON ew.wig_id = w.id
      LEFT JOIN entries e ON e.id = ew.entry_id
      WHERE w.is_active = TRUE
      GROUP BY w.id
      ORDER BY w.sort_order ASC, w.id ASC
      `
    );
    if (res.rows.length > 0) return res.rows;
    return DEFAULT_WIGS;
  } catch {
    return DEFAULT_WIGS;
  }
}

export async function getCampaignSettings(): Promise<CampaignSettings> {
  try {
    await ensureDatabaseReady();
    const res = await query<CampaignSettings>(
      "SELECT id, title, banner_text, open_at, close_at, is_paused, updated_at FROM campaign_settings WHERE id = 1 LIMIT 1"
    );
    if (res.rows[0]) {
      return {
        ...res.rows[0],
        open_at: new Date(res.rows[0].open_at).toISOString(),
        close_at: new Date(res.rows[0].close_at).toISOString(),
        updated_at: new Date(res.rows[0].updated_at).toISOString(),
      };
    }
    return DEFAULT_CAMPAIGN;
  } catch {
    return DEFAULT_CAMPAIGN;
  }
}

export function getCampaignStatus(campaign: CampaignSettings, now = new Date()): {
  isOpen: boolean;
  reason: "open" | "paused" | "not_started" | "closed";
} {
  if (campaign.is_paused) {
    return { isOpen: false, reason: "paused" };
  }
  const openAt = new Date(campaign.open_at);
  const closeAt = new Date(campaign.close_at);
  if (now < openAt) {
    return { isOpen: false, reason: "not_started" };
  }
  if (now > closeAt) {
    return { isOpen: false, reason: "closed" };
  }
  return { isOpen: true, reason: "open" };
}
