import { query } from "./db";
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
    lace_type: "13x4 HD Transparent Lace",
    image_url: "/images/wigs/nile-crown.jpg",
    quantity_available: 5,
    is_active: true,
    sort_order: 1,
  },
  {
    id: 2,
    slug: "cleopatra-espresso-bone-straight-22",
    name: "Cleopatra Espresso Straight",
    description:
      "Silky, flat-ironed bone straight strands in rich espresso brown with pre-plucked hairline and breathable glueless cap construction.",
    length: "22 inches",
    texture: "Bone Straight",
    color: "#2 Espresso Brown",
    lace_type: "13x6 HD Lace Frontal",
    image_url: "/images/wigs/cleopatra-velvet.svg",
    quantity_available: 5,
    is_active: true,
    sort_order: 2,
  },
  {
    id: 3,
    slug: "kemet-honey-gold-bone-straight-20",
    name: "Kemet Honey Gold Straight",
    description:
      "Radiant honey-blonde bone straight hair with natural dark roots for effortless warmth, shine, and editorial glamour.",
    length: "20 inches",
    texture: "Bone Straight",
    color: "#27 Honey Blonde / Dark Root",
    lace_type: "5x5 HD Closure Glueless",
    image_url: "/images/wigs/kemet-honey.svg",
    quantity_available: 4,
    is_active: true,
    sort_order: 3,
  },
  {
    id: 4,
    slug: "oasis-chestnut-bone-straight-bob-14",
    name: "Oasis Chestnut Straight Bob",
    description:
      "Precision blunt-cut bone straight bob in warm chestnut-auburn tones—lightweight, polished, and ready to wear out of the silk dust bag.",
    length: "14 inches",
    texture: "Bone Straight",
    color: "#4/30 Chestnut Auburn",
    lace_type: "13x4 HD Transparent Lace",
    image_url: "/images/wigs/oasis-bob.svg",
    quantity_available: 6,
    is_active: true,
    sort_order: 4,
  },
  {
    id: 5,
    slug: "sahara-obsidian-bone-straight-28",
    name: "Sahara Obsidian 28\" Straight",
    description:
      "Dramatic 28-inch bone straight luxury unit engineered for mirror-like shine, zero tangling, and effortless middle-part movement.",
    length: "28 inches",
    texture: "Bone Straight",
    color: "#1B Natural Black",
    lace_type: "13x6 HD Lace Frontal",
    image_url: "/images/wigs/sahara-deep.svg",
    quantity_available: 4,
    is_active: true,
    sort_order: 5,
  },
  {
    id: 6,
    slug: "gilded-emerald-balayage-straight-22",
    name: "Gilded Champagne Straight",
    description:
      "Our signature atelier edition: obsidian black bone straight strands hand-painted with champagne-gold balayage ribbons.",
    length: "22 inches",
    texture: "Bone Straight",
    color: "#1B/27 Obsidian & Champagne Gold",
    lace_type: "13x4 HD Transparent Lace",
    image_url: "/images/wigs/gilded-emerald.svg",
    quantity_available: 5,
    is_active: true,
    sort_order: 6,
  },
  {
    id: 7,
    slug: "royal-obsidian-bone-straight-30",
    name: "Royal 30\" Bone Straight",
    description:
      "Floor-grazing 30-inch double-drawn bone straight unit with full ends from root to tip and a seamless 13x6 HD lace frontal.",
    length: "30 inches",
    texture: "Bone Straight",
    color: "#1B Jet Black",
    lace_type: "13x6 HD Lace Frontal",
    image_url: "/images/wigs/nile-crown.jpg",
    quantity_available: 4,
    is_active: true,
    sort_order: 7,
  },
  {
    id: 8,
    slug: "pharaoh-mocha-bone-straight-18",
    name: "Pharaoh Mocha Straight",
    description:
      "Sleek 18-inch everyday luxury bone straight wig in velvety mocha brown with an undetectable 5x5 HD glueless closure.",
    length: "18 inches",
    texture: "Bone Straight",
    color: "#4 Mocha Brown",
    lace_type: "5x5 HD Closure Glueless",
    image_url: "/images/wigs/cleopatra-velvet.svg",
    quantity_available: 5,
    is_active: true,
    sort_order: 8,
  },
  {
    id: 9,
    slug: "solstice-caramel-bone-straight-26",
    name: "Solstice Caramel Straight",
    description:
      "Sunlit caramel highlights blended into silky 26-inch bone straight virgin hair for a luminous golden glow.",
    length: "26 inches",
    texture: "Bone Straight",
    color: "#4/27 Caramel Blend",
    lace_type: "13x4 HD Transparent Lace",
    image_url: "/images/wigs/kemet-honey.svg",
    quantity_available: 4,
    is_active: true,
    sort_order: 9,
  },
  {
    id: 10,
    slug: "velvet-noir-blunt-bob-12",
    name: "Velvet Noir 12\" Blunt Bob",
    description:
      "Razor-sharp 12-inch bone straight chin-length bob in deep jet black—chic, breathable, and event ready.",
    length: "12 inches",
    texture: "Bone Straight",
    color: "#1B Jet Black",
    lace_type: "13x4 HD Transparent Lace",
    image_url: "/images/wigs/oasis-bob.svg",
    quantity_available: 6,
    is_active: true,
    sort_order: 10,
  },
  {
    id: 11,
    slug: "luxor-cinnamon-bone-straight-20",
    name: "Luxor Cinnamon Straight",
    description:
      "Rich cinnamon-copper bone straight strands with pre-bleached knots and an adjustable elastic band for secure glueless wear.",
    length: "20 inches",
    texture: "Bone Straight",
    color: "#30/33 Cinnamon Copper",
    lace_type: "5x5 HD Closure Glueless",
    image_url: "/images/wigs/sahara-deep.svg",
    quantity_available: 5,
    is_active: true,
    sort_order: 11,
  },
  {
    id: 12,
    slug: "emerald-starlight-bone-straight-24",
    name: "Emerald Starlight Straight",
    description:
      "Limited-edition 24-inch bone straight unit in natural black kissed with soft golden-brown face-framing highlights.",
    length: "24 inches",
    texture: "Bone Straight",
    color: "#1B/30 Starlight Highlights",
    lace_type: "13x6 HD Lace Frontal",
    image_url: "/images/wigs/gilded-emerald.svg",
    quantity_available: 5,
    is_active: true,
    sort_order: 12,
  },
];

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
    const res = await query<Wig>(
      `
      SELECT
        w.id, w.slug, w.name, w.description, w.length, w.texture, w.color,
        w.lace_type, w.image_url, w.quantity_available, w.is_active, w.sort_order,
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
