export type EntryStatus =
  | "received"
  | "under_review"
  | "approved"
  | "not_approved"
  | "shipped"
  | "delivered";

export const ENTRY_STATUS_LABELS: Record<EntryStatus, string> = {
  received: "Received",
  under_review: "Under Review",
  approved: "Approved",
  not_approved: "Not Approved",
  shipped: "Shipped",
  delivered: "Delivered",
};

export interface Wig {
  id: number;
  slug: string;
  name: string;
  description: string;
  length: string;
  texture: string;
  color: string;
  price_worth?: string | null;
  lace_type: string;
  image_url: string;
  quantity_available: number;
  is_active: boolean;
  sort_order: number;
  approved_count?: number;
  entry_count?: number;
}

export interface CampaignSettings {
  id: number;
  title: string;
  banner_text: string;
  open_at: string;
  close_at: string;
  is_paused: boolean;
  updated_at: string;
}

export interface ReferenceCode {
  id: number;
  code: string;
  creator_name: string | null;
  creator_email: string | null;
  max_uses: number;
  times_used: number;
  is_active: boolean;
  created_by_email: string | null;
  last_used_at: string | null;
  created_at: string;
}

export interface EntryWigSummary {
  id: number;
  name: string;
  image_url: string;
  length: string;
  texture: string;
  color: string;
  price_worth?: string | null;
}

export interface GiveawayEntry {
  id: number;
  tracking_code: string;
  reference_code?: string | null;
  wig_id: number;
  wig_name?: string;
  wig_image_url?: string;
  wig_length?: string;
  wig_texture?: string;
  wig_color?: string;
  wigs?: EntryWigSummary[];
  full_name: string;
  creator_name?: string | null;
  email: string;
  phone: string;
  primary_social?: string | null;
  secondary_social?: string | null;
  address_line: string;
  city: string;
  state: string;
  country: string;
  nearest_landmark?: string | null;
  dispatch_phone?: string | null;
  delivery_window?: string | null;
  wig_preferences?: string | null;
  compensation_option?: string | null;
  payment_details?: string | null;
  can_deliver_5_days?: string | null;
  earliest_submission_date?: string | null;
  content_usage_rights?: string | null;
  social_handle: string | null;
  social_platform?: string | null;
  follower_range?: string | null;
  video_turnaround_days?: string | null;
  content_plan?: string | null;
  consent_accepted: boolean;
  status: EntryStatus;
  admin_note: string | null;
  logistics_company: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EntryStatusHistoryItem {
  id: number;
  status: EntryStatus;
  note: string | null;
  created_at: string;
}

export interface AdminAuditLog {
  id: number;
  admin_id: number | null;
  admin_email: string;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown>;
  created_at: string;
}
