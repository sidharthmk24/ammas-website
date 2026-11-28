import { createClient } from "@supabase/supabase-js";

// Supabase URL & Anon Key from environment
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export function isSupabaseConfigured(): boolean {
  return (
    typeof supabaseUrl === "string" &&
    supabaseUrl.trim().length > 0 &&
    !supabaseUrl.includes("your-project") &&
    typeof supabaseAnonKey === "string" &&
    supabaseAnonKey.trim().length > 0 &&
    !supabaseAnonKey.includes("your-anon")
  );
}

// Client-side Supabase client (using public anon key)
export const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Server-side Admin client (using service role key if available, else anon key)
export function getAdminSupabase() {
  if (!isSupabaseConfigured()) return null;
  const key = supabaseServiceKey && !supabaseServiceKey.includes("your-service")
    ? supabaseServiceKey
    : supabaseAnonKey;
  return createClient(supabaseUrl, key);
}

// ============================================================================
// Types
// ============================================================================
export type DbOrder = {
  id: string;
  placed_at: string;
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  delivery_slot: string;
  payment_method: string;
  tracking_step: number;
  tracking_status: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  items: any[];
  notifications: { sms: boolean; email: boolean; whatsapp: boolean };
  created_at?: string;
  updated_at?: string;
};

export type DbProduct = {
  id: string;
  name: string;
  slug?: string;
  category: string;
  tagline?: string;
  description: string;
  price: number;
  pack_sizes: { label: string; price: number }[];
  in_stock: boolean;
  image: string;
  rating?: number;
  reviews_count?: number;
  badge?: string;
  created_at?: string;
};

export type DbLead = {
  id: string;
  name: string;
  phone: string;
  email: string;
  source: string;
  message: string;
  status: "New" | "Contacted" | "Converted" | "Archived";
  notes?: string;
  created_at: string;
};

export type DbTestimonial = {
  id: string;
  author_name: string;
  rating: number;
  note: string;
  photo_name?: string;
  product_id?: string;
  order_id?: string;
  is_approved: boolean;
  created_at: string;
};

export type DbUser = {
  id: string;
  phone: string;
  email: string;
  name: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  orders_count: number;
  total_spent: number;
  created_at: string;
  last_active: string;
};

export type DbAuditLog = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
  performed_by: string;
  created_at: string;
};
