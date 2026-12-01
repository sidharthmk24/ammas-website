export interface DbPackSize {
  label: string;
  grams: number;
  price: number;
}

export interface DbProduct {
  id: string;
  name: string;
  shortName: string;
  category: string;
  tagline: string;
  description: string;
  price: number;
  in_stock: boolean;
  image: string;
  secondaryImage?: string;
  images?: string[];
  badge: string;
  packSizes: DbPackSize[];
  origin?: string;
  ingredients?: string;
  ammaTip?: string;
  pairsWith?: string[];
  created_at?: string;
  updated_at?: string;
}

export interface DbOrderItem {
  productId: string;
  packSize: string;
  quantity: number;
  name?: string;
  price?: number;
}

export interface DbOrder {
  id: string;
  placed_at: string;
  customer_name: string;
  phone: string;
  email?: string;
  address: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  delivery_slot: string;
  payment_method: string;
  coupon_code?: string;
  tracking_step: number;
  tracking_status: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  items: DbOrderItem[];
  notifications: {
    sms: boolean;
    email: boolean;
    whatsapp: boolean;
  };
  created_at?: string;
  updated_at?: string;
}

export interface DbLead {
  id: string;
  name: string;
  email: string;
  phone?: string;
  source: string;
  message: string;
  status: "New" | "Replied" | "Resolved";
  notes?: string;
  created_at?: string;
}

export interface DbTestimonial {
  id: string;
  author_name: string;
  location: string;
  rating: number;
  quote: string;
  product_name?: string;
  status: "pending" | "approved" | "rejected";
  created_at?: string;
}

export interface DbCoupon {
  id: string;
  code: string;
  type: "percent" | "flat";
  value: number;
  min_order: number;
  active: boolean;
  usage_count: number;
  description?: string;
  created_at?: string;
}

export interface DbAuditLog {
  id: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  actor: string;
  details?: string;
  created_at?: string;
}

export interface DbUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
  city?: string;
  orders_count: number;
  total_spent?: number;
  last_active?: string;
  created_at?: string;
}
