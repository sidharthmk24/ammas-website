import fs from "fs";
import path from "path";
import {
  fsDeleteDoc,
  fsListCollection,
  fsSetDoc,
  isFirebaseConfigured,
} from "./firebase-admin";
import type {
  DbAuditLog,
  DbCoupon,
  DbLead,
  DbOrder,
  DbProduct,
  DbTestimonial,
  DbUser,
} from "./admin-types";
import { products as initialProducts, type PantryProduct } from "@/app/shop/data";

export const STEP_STATUS_LABELS: Record<number, string> = {
  1: "Order Placed",
  2: "Being Packed",
  3: "Dispatched",
  4: "Out for Delivery",
  5: "Delivered",
};

interface LocalCmsState {
  products: DbProduct[];
  orders: DbOrder[];
  leads: DbLead[];
  reviews: DbTestimonial[];
  coupons: DbCoupon[];
  users: DbUser[];
  auditLogs: DbAuditLog[];
}

function mapPantryToDb(p: PantryProduct): DbProduct {
  return {
    id: p.id,
    name: p.name,
    shortName: p.shortName,
    category: p.category,
    tagline: p.description,
    description: p.description,
    price: p.price,
    in_stock: true,
    image: p.image,
    secondaryImage: p.secondaryImage,
    badge: p.label,
    packSizes: p.packSizes,
    origin: p.origin,
    ingredients: p.ingredients,
    ammaTip: p.ammaTip,
    pairsWith: p.pairsWith,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

const INITIAL_ORDERS: DbOrder[] = [
  {
    id: "AM72819201",
    placed_at: new Date(Date.now() - 3600000 * 3).toISOString(),
    customer_name: "Ananya Pillai",
    phone: "9847123456",
    email: "ananya.pillai@example.com",
    address: "Flat 4B, Emerald Heights, MG Road",
    landmark: "Opposite Metro Pillar 321",
    city: "Kochi",
    state: "Kerala",
    pincode: "682016",
    delivery_slot: "Morning (8 AM - 12 PM)",
    payment_method: "UPI (Google Pay)",
    tracking_step: 2,
    tracking_status: "Being Packed",
    subtotal: 250,
    discount: 0,
    shipping: 40,
    total: 290,
    items: [
      { productId: "byadagi-chilli-powder", packSize: "500 g", quantity: 1, name: "Byadagi Chilli Powder", price: 125 },
      { productId: "garlic-chutney-powder", packSize: "500 g", quantity: 1, name: "Garlic Chutney Powder", price: 80 },
    ],
    notifications: { sms: true, email: true, whatsapp: true },
    created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
    updated_at: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: "AM89234112",
    placed_at: new Date(Date.now() - 3600000 * 18).toISOString(),
    customer_name: "Dr. Rajesh Varma",
    phone: "9746098765",
    email: "rajesh.varma@example.com",
    address: "No. 14, Kowdiar Gardens",
    landmark: "Near Raj Bhavan",
    city: "Thiruvananthapuram",
    state: "Kerala",
    pincode: "695003",
    delivery_slot: "Evening (4 PM - 8 PM)",
    payment_method: "UPI (PhonePe)",
    coupon_code: "AMMA10",
    tracking_step: 3,
    tracking_status: "Dispatched",
    subtotal: 500,
    discount: 50,
    shipping: 0,
    total: 450,
    items: [
      { productId: "roasted-coriander-powder", packSize: "1 kg", quantity: 1, name: "Roasted Coriander Powder", price: 300 },
      { productId: "grated-coconut", packSize: "1 kg", quantity: 1, name: "Grated Coconut", price: 200 },
    ],
    notifications: { sms: true, email: false, whatsapp: true },
    created_at: new Date(Date.now() - 3600000 * 18).toISOString(),
    updated_at: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
];

const INITIAL_LEADS: DbLead[] = [
  {
    id: "lead_101",
    name: "Lakshmi Menon",
    email: "lakshmi.m@example.com",
    phone: "9895112233",
    source: "Contact Page",
    message: "Do you supply bulk 5kg packs for family weddings in Kochi?",
    status: "New",
    created_at: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
];

const INITIAL_REVIEWS: DbTestimonial[] = [
  {
    id: "rev_101",
    author_name: "Priya Menon",
    location: "Kochi, Kerala",
    rating: 5,
    quote: "The Byadagi chilli powder gives our fish curry the exact deep red colour and mild warmth my grandmother used to make.",
    product_name: "Byadagi Chilli Powder",
    status: "approved",
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: "rev_102",
    author_name: "Arvind Bhat",
    location: "Bengaluru, Karnataka",
    rating: 5,
    quote: "Garlic chutney powder is now a permanent staple on our breakfast table with hot idlis and ghee.",
    product_name: "Garlic Chutney Powder",
    status: "pending",
    created_at: new Date(Date.now() - 3600000 * 14).toISOString(),
  },
];

const INITIAL_COUPONS: DbCoupon[] = [
  {
    id: "coupon_amma10",
    code: "AMMA10",
    type: "percent",
    value: 10,
    min_order: 200,
    active: true,
    usage_count: 14,
    description: "10% off on pantry orders above ₹200",
    created_at: new Date().toISOString(),
  },
  {
    id: "coupon_welcome50",
    code: "WELCOME50",
    type: "flat",
    value: 50,
    min_order: 399,
    active: true,
    usage_count: 8,
    description: "Flat ₹50 off on first order above ₹399",
    created_at: new Date().toISOString(),
  },
];

const INITIAL_USERS: DbUser[] = [
  {
    id: "usr_ananya",
    name: "Ananya Pillai",
    phone: "9847123456",
    email: "ananya.pillai@example.com",
    city: "Kochi",
    orders_count: 3,
    total_spent: 1120,
    last_active: new Date(Date.now() - 3600000 * 3).toISOString(),
    created_at: new Date(Date.now() - 86400000 * 15).toISOString(),
  },
  {
    id: "usr_rajesh",
    name: "Dr. Rajesh Varma",
    phone: "9746098765",
    email: "rajesh.varma@example.com",
    city: "Thiruvananthapuram",
    orders_count: 1,
    total_spent: 450,
    last_active: new Date(Date.now() - 3600000 * 18).toISOString(),
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
];

const INITIAL_AUDIT_LOGS: DbAuditLog[] = [
  {
    id: "log_init",
    action: "CMS Initialized",
    entity_type: "system",
    actor: "System",
    details: "Loaded initial pantry catalogue, orders, leads, and coupons.",
    created_at: new Date().toISOString(),
  },
];

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "cms-store.json");

function createDefaultState(): LocalCmsState {
  return {
    products: initialProducts.map(mapPantryToDb),
    orders: [...INITIAL_ORDERS],
    leads: [...INITIAL_LEADS],
    reviews: [...INITIAL_REVIEWS],
    coupons: [...INITIAL_COUPONS],
    users: [...INITIAL_USERS],
    auditLogs: [...INITIAL_AUDIT_LOGS],
  };
}

let memoryState: LocalCmsState | null = null;

function readLocalState(): LocalCmsState {
  if (memoryState) return memoryState;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as Partial<LocalCmsState>;
      const def = createDefaultState();
      memoryState = {
        products: parsed.products?.length ? parsed.products : def.products,
        orders: parsed.orders ?? def.orders,
        leads: parsed.leads ?? def.leads,
        reviews: parsed.reviews ?? def.reviews,
        coupons: parsed.coupons ?? def.coupons,
        users: parsed.users ?? def.users,
        auditLogs: parsed.auditLogs ?? def.auditLogs,
      };
      return memoryState;
    }
  } catch {
    // ignore read errors and seed fresh
  }
  memoryState = createDefaultState();
  writeLocalState(memoryState);
  return memoryState;
}

function writeLocalState(state: LocalCmsState): void {
  memoryState = state;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // ignore disk write issues in read-only environments
  }
}

function sortByDateDesc<T extends { created_at?: string; placed_at?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const da = new Date(a.placed_at || a.created_at || 0).getTime();
    const db = new Date(b.placed_at || b.created_at || 0).getTime();
    return db - da;
  });
}

async function tryFirestore<T>(op: () => Promise<T>, fallback: () => T): Promise<T> {
  if (!isFirebaseConfigured()) return fallback();
  try {
    return await op();
  } catch (err) {
    console.warn("Firestore unavailable, falling back to local store:", err instanceof Error ? err.message : err);
    return fallback();
  }
}

// ============================================================================
// PRODUCTS
// ============================================================================
export async function getProducts(): Promise<DbProduct[]> {
  return tryFirestore(
    async () => {
      const docs = await fsListCollection<DbProduct>("products");
      if (docs.length > 0) return docs;
      const seeded = initialProducts.map(mapPantryToDb);
      await Promise.all(seeded.map((p) => fsSetDoc("products", p)));
      return seeded;
    },
    () => readLocalState().products
  );
}

export async function upsertProduct(product: DbProduct, actor = "Admin"): Promise<DbProduct> {
  const now = new Date().toISOString();
  const payload: DbProduct = {
    ...product,
    shortName: product.shortName || product.name.split(" ").slice(0, 2).join(" "),
    tagline: product.tagline || product.description,
    updated_at: now,
    created_at: product.created_at || now,
  };

  if (isFirebaseConfigured()) {
    await fsSetDoc("products", payload);
  } else {
    const state = readLocalState();
    const idx = state.products.findIndex((p) => p.id === payload.id);
    if (idx >= 0) state.products[idx] = payload;
    else state.products.unshift(payload);
    writeLocalState(state);
  }

  await addAuditLog({
    action: "Saved Product",
    entity_type: "product",
    entity_id: payload.id,
    actor,
    details: `${payload.name} (₹${payload.price})`,
  });
  return payload;
}

export async function deleteProduct(productId: string, actor = "Admin"): Promise<void> {
  if (isFirebaseConfigured()) {
    await fsDeleteDoc("products", productId);
  } else {
    const state = readLocalState();
    state.products = state.products.filter((p) => p.id !== productId);
    writeLocalState(state);
  }
  await addAuditLog({
    action: "Deleted Product",
    entity_type: "product",
    entity_id: productId,
    actor,
  });
}

// ============================================================================
// ORDERS
// ============================================================================
export async function getOrders(): Promise<DbOrder[]> {
  return tryFirestore(
    async () => sortByDateDesc(await fsListCollection<DbOrder>("orders")),
    () => sortByDateDesc(readLocalState().orders)
  );
}

export async function upsertOrder(order: DbOrder): Promise<DbOrder> {
  const now = new Date().toISOString();
  const payload: DbOrder = {
    ...order,
    tracking_status: order.tracking_status || STEP_STATUS_LABELS[order.tracking_step] || "Order Placed",
    created_at: order.created_at || now,
    updated_at: now,
  };

  if (isFirebaseConfigured()) {
    await fsSetDoc("orders", payload);
  } else {
    const state = readLocalState();
    const idx = state.orders.findIndex((o) => o.id === payload.id);
    if (idx >= 0) state.orders[idx] = payload;
    else state.orders.unshift(payload);
    writeLocalState(state);
  }

  // Upsert customer in directory
  await upsertCustomerFromOrder(payload);

  if (payload.coupon_code) {
    await incrementCouponUsage(payload.coupon_code);
  }

  return payload;
}

export async function updateOrderStatus(orderId: string, step: number, actor = "Admin"): Promise<DbOrder | null> {
  const orders = await getOrders();
  const existing = orders.find((o) => o.id === orderId);
  if (!existing) return null;

  const statusLabel = STEP_STATUS_LABELS[step] || "Order Placed";
  const updated: DbOrder = {
    ...existing,
    tracking_step: step,
    tracking_status: statusLabel,
    updated_at: new Date().toISOString(),
  };

  if (isFirebaseConfigured()) {
    await fsSetDoc("orders", updated);
  } else {
    const state = readLocalState();
    const idx = state.orders.findIndex((o) => o.id === orderId);
    if (idx >= 0) state.orders[idx] = updated;
    writeLocalState(state);
  }

  await addAuditLog({
    action: `Order ${statusLabel}`,
    entity_type: "order",
    entity_id: orderId,
    actor,
    details: `Moved to Step ${step} (${statusLabel})`,
  });
  return updated;
}

// ============================================================================
// LEADS (Contact Us)
// ============================================================================
export async function getLeads(): Promise<DbLead[]> {
  return tryFirestore(
    async () => sortByDateDesc(await fsListCollection<DbLead>("leads")),
    () => sortByDateDesc(readLocalState().leads)
  );
}

export async function createLead(lead: Omit<DbLead, "created_at">): Promise<DbLead> {
  const payload: DbLead = {
    ...lead,
    id: lead.id || `lead_${Date.now()}`,
    status: lead.status || "New",
    created_at: new Date().toISOString(),
  };

  if (isFirebaseConfigured()) {
    await fsSetDoc("leads", payload);
  } else {
    const state = readLocalState();
    state.leads.unshift(payload);
    writeLocalState(state);
  }

  await addAuditLog({
    action: "New Contact Lead",
    entity_type: "lead",
    entity_id: payload.id,
    actor: payload.name,
    details: payload.source,
  });
  return payload;
}

export async function updateLeadStatus(
  leadId: string,
  status: DbLead["status"],
  notes?: string,
  actor = "Admin"
): Promise<DbLead | null> {
  const leads = await getLeads();
  const existing = leads.find((l) => l.id === leadId);
  if (!existing) return null;

  const updated: DbLead = {
    ...existing,
    status,
    ...(notes !== undefined ? { notes } : {}),
  };

  if (isFirebaseConfigured()) {
    await fsSetDoc("leads", updated);
  } else {
    const state = readLocalState();
    const idx = state.leads.findIndex((l) => l.id === leadId);
    if (idx >= 0) state.leads[idx] = updated;
    writeLocalState(state);
  }

  await addAuditLog({
    action: `Lead marked ${status}`,
    entity_type: "lead",
    entity_id: leadId,
    actor,
  });
  return updated;
}

export async function deleteLead(leadId: string, actor = "Admin"): Promise<void> {
  if (isFirebaseConfigured()) {
    await fsDeleteDoc("leads", leadId);
  } else {
    const state = readLocalState();
    state.leads = state.leads.filter((l) => l.id !== leadId);
    writeLocalState(state);
  }
  await addAuditLog({
    action: "Deleted Lead",
    entity_type: "lead",
    entity_id: leadId,
    actor,
  });
}

// ============================================================================
// COUPONS
// ============================================================================
export async function getCoupons(): Promise<DbCoupon[]> {
  return tryFirestore(
    async () => {
      const docs = await fsListCollection<DbCoupon>("coupons");
      if (docs.length > 0) return sortByDateDesc(docs);
      await Promise.all(INITIAL_COUPONS.map((c) => fsSetDoc("coupons", c)));
      return INITIAL_COUPONS;
    },
    () => sortByDateDesc(readLocalState().coupons)
  );
}

export async function upsertCoupon(coupon: DbCoupon, actor = "Admin"): Promise<DbCoupon> {
  const payload: DbCoupon = {
    ...coupon,
    id: coupon.id || `coupon_${coupon.code.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
    code: coupon.code.trim().toUpperCase(),
    created_at: coupon.created_at || new Date().toISOString(),
  };

  if (isFirebaseConfigured()) {
    await fsSetDoc("coupons", payload);
  } else {
    const state = readLocalState();
    const idx = state.coupons.findIndex((c) => c.id === payload.id || c.code === payload.code);
    if (idx >= 0) state.coupons[idx] = payload;
    else state.coupons.unshift(payload);
    writeLocalState(state);
  }

  await addAuditLog({
    action: "Saved Coupon",
    entity_type: "coupon",
    entity_id: payload.code,
    actor,
    details: `${payload.type === "percent" ? `${payload.value}%` : `₹${payload.value}`} off (min ₹${payload.min_order})`,
  });
  return payload;
}

export async function deleteCoupon(couponId: string, actor = "Admin"): Promise<void> {
  if (isFirebaseConfigured()) {
    await fsDeleteDoc("coupons", couponId);
  } else {
    const state = readLocalState();
    state.coupons = state.coupons.filter((c) => c.id !== couponId);
    writeLocalState(state);
  }
  await addAuditLog({
    action: "Deleted Coupon",
    entity_type: "coupon",
    entity_id: couponId,
    actor,
  });
}

export async function validateCoupon(code: string, subtotal: number): Promise<{
  valid: boolean;
  discount: number;
  coupon?: DbCoupon;
  message: string;
}> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { valid: false, discount: 0, message: "Enter a promo code." };
  const coupons = await getCoupons();
  const match = coupons.find((c) => c.code === normalized);
  if (!match || !match.active) {
    return { valid: false, discount: 0, message: "That promo code is not active." };
  }
  if (subtotal < match.min_order) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of ₹${match.min_order} required for ${match.code}.`,
    };
  }
  const discount =
    match.type === "percent"
      ? Math.round((subtotal * match.value) / 100)
      : Math.min(subtotal, match.value);
  return {
    valid: true,
    discount,
    coupon: match,
    message: `${match.code} applied — you saved ₹${discount}!`,
  };
}

async function incrementCouponUsage(code: string): Promise<void> {
  const normalized = code.trim().toUpperCase();
  const coupons = await getCoupons();
  const match = coupons.find((c) => c.code === normalized);
  if (!match) return;
  const updated: DbCoupon = { ...match, usage_count: (match.usage_count || 0) + 1 };
  if (isFirebaseConfigured()) {
    await fsSetDoc("coupons", updated);
  } else {
    const state = readLocalState();
    const idx = state.coupons.findIndex((c) => c.id === updated.id);
    if (idx >= 0) state.coupons[idx] = updated;
    writeLocalState(state);
  }
}

// ============================================================================
// REVIEWS / TESTIMONIALS
// ============================================================================
export async function getReviews(): Promise<DbTestimonial[]> {
  return tryFirestore(
    async () => sortByDateDesc(await fsListCollection<DbTestimonial>("reviews")),
    () => sortByDateDesc(readLocalState().reviews)
  );
}

export async function createReview(review: Omit<DbTestimonial, "created_at">): Promise<DbTestimonial> {
  const payload: DbTestimonial = {
    ...review,
    id: review.id || `rev_${Date.now()}`,
    status: review.status || "pending",
    created_at: new Date().toISOString(),
  };

  if (isFirebaseConfigured()) {
    await fsSetDoc("reviews", payload);
  } else {
    const state = readLocalState();
    state.reviews.unshift(payload);
    writeLocalState(state);
  }
  return payload;
}

export async function moderateReview(
  reviewId: string,
  status: DbTestimonial["status"],
  actor = "Admin"
): Promise<DbTestimonial | null> {
  const reviews = await getReviews();
  const existing = reviews.find((r) => r.id === reviewId);
  if (!existing) return null;
  const updated: DbTestimonial = { ...existing, status };

  if (isFirebaseConfigured()) {
    await fsSetDoc("reviews", updated);
  } else {
    const state = readLocalState();
    const idx = state.reviews.findIndex((r) => r.id === reviewId);
    if (idx >= 0) state.reviews[idx] = updated;
    writeLocalState(state);
  }

  await addAuditLog({
    action: `Review ${status}`,
    entity_type: "review",
    entity_id: reviewId,
    actor,
  });
  return updated;
}

export async function deleteReview(reviewId: string, actor = "Admin"): Promise<void> {
  if (isFirebaseConfigured()) {
    await fsDeleteDoc("reviews", reviewId);
  } else {
    const state = readLocalState();
    state.reviews = state.reviews.filter((r) => r.id !== reviewId);
    writeLocalState(state);
  }
  await addAuditLog({
    action: "Deleted Review",
    entity_type: "review",
    entity_id: reviewId,
    actor,
  });
}

// ============================================================================
// CUSTOMERS / USERS
// ============================================================================
export async function getUsers(): Promise<DbUser[]> {
  return tryFirestore(
    async () => sortByDateDesc(await fsListCollection<DbUser>("users")),
    () => sortByDateDesc(readLocalState().users)
  );
}

async function upsertCustomerFromOrder(order: DbOrder): Promise<void> {
  const users = await getUsers();
  const cleanPhone = order.phone.replace(/\D/g, "") || order.email || order.customer_name;
  const existing = users.find((u) => u.phone === order.phone || (order.email && u.email === order.email));
  const now = new Date().toISOString();

  const payload: DbUser = existing
    ? {
        ...existing,
        name: order.customer_name || existing.name,
        email: order.email || existing.email,
        city: order.city || existing.city,
        orders_count: (existing.orders_count || 0) + 1,
        total_spent: (existing.total_spent || 0) + (order.total || 0),
        last_active: now,
      }
    : {
        id: `usr_${cleanPhone}`,
        name: order.customer_name,
        phone: order.phone,
        email: order.email,
        city: order.city,
        orders_count: 1,
        total_spent: order.total || 0,
        last_active: now,
        created_at: now,
      };

  if (isFirebaseConfigured()) {
    await fsSetDoc("users", payload);
  } else {
    const state = readLocalState();
    const idx = state.users.findIndex((u) => u.id === payload.id);
    if (idx >= 0) state.users[idx] = payload;
    else state.users.unshift(payload);
    writeLocalState(state);
  }
}

// ============================================================================
// AUDIT LOGS
// ============================================================================
export async function getAuditLogs(): Promise<DbAuditLog[]> {
  return tryFirestore(
    async () => sortByDateDesc(await fsListCollection<DbAuditLog>("audit_logs")).slice(0, 100),
    () => sortByDateDesc(readLocalState().auditLogs).slice(0, 100)
  );
}

export async function addAuditLog(log: Omit<DbAuditLog, "id" | "created_at">): Promise<void> {
  const payload: DbAuditLog = {
    ...log,
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    created_at: new Date().toISOString(),
  };

  if (isFirebaseConfigured()) {
    try {
      await fsSetDoc("audit_logs", payload);
    } catch {
      // non-blocking
    }
  } else {
    const state = readLocalState();
    state.auditLogs.unshift(payload);
    state.auditLogs = state.auditLogs.slice(0, 100);
    writeLocalState(state);
  }
}
