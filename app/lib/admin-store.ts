import { getAdminSupabase, isSupabaseConfigured, DbOrder, DbProduct, DbLead, DbTestimonial, DbAuditLog, DbUser } from "./supabase";
import { products as initialProducts, type PantryProduct } from "@/app/shop/data";

// Initial sample orders for preview/development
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
    subtotal: 780,
    discount: 0,
    shipping: 0,
    total: 780,
    items: [
      { productId: "grandmas-sambar-powder", packSize: "250g", quantity: 1 },
      { productId: "gunpowder-idli-podi", packSize: "200g", quantity: 1 },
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
    tracking_step: 3,
    tracking_status: "Dispatched",
    subtotal: 510,
    discount: 51,
    shipping: 0,
    total: 459,
    items: [
      { productId: "malabar-rasam-poddi", packSize: "250g", quantity: 1 },
      { productId: "roasted-flaxseed-chutney-podi", packSize: "100g", quantity: 1 },
    ],
    notifications: { sms: true, email: false, whatsapp: true },
    created_at: new Date(Date.now() - 3600000 * 18).toISOString(),
    updated_at: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
  {
    id: "AM91823744",
    placed_at: new Date(Date.now() - 3600000 * 42).toISOString(),
    customer_name: "Meera Krishnan",
    phone: "9447551234",
    email: "meera.k@example.com",
    address: "House 28, Indiranagar 12th Main",
    landmark: "Behind Coffee Day",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560038",
    delivery_slot: "Any time, please",
    payment_method: "Card",
    tracking_step: 5,
    tracking_status: "Delivered",
    subtotal: 1120,
    discount: 0,
    shipping: 0,
    total: 1120,
    items: [
      { productId: "grandmas-sambar-powder", packSize: "500g", quantity: 1 },
      { productId: "gunpowder-idli-podi", packSize: "400g", quantity: 1 },
    ],
    notifications: { sms: true, email: true, whatsapp: false },
    created_at: new Date(Date.now() - 3600000 * 42).toISOString(),
    updated_at: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
];

const INITIAL_LEADS: DbLead[] = [
  {
    id: "lead_01",
    name: "Suresh Menon",
    phone: "9895012345",
    email: "suresh.menon@gmail.com",
    source: "Catering Bulk Inquiry",
    message: "Looking for 15kg Sambar and Rasam powder packs for an upcoming traditional wedding in Ernakulam.",
    status: "New",
    created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
  {
    id: "lead_02",
    name: "Pooja Hegde",
    phone: "9480112233",
    email: "pooja.hegde@outlook.com",
    source: "Store Retail Partnership",
    message: "Interested in stocking your chutney powders at our organic farm stores in Bangalore.",
    status: "Contacted",
    notes: "Spoke on phone, sent product catalog & pricing sheet.",
    created_at: new Date(Date.now() - 3600000 * 28).toISOString(),
  },
  {
    id: "lead_03",
    name: "Kavitha Nambiar",
    phone: "9446009988",
    email: "kavitha.nambiar@gmail.com",
    source: "Recipe Club Newsletter",
    message: "Requested sample pack of the Roasted Flaxseed & Garlic Podi.",
    status: "Converted",
    notes: "Placed order AM89234112",
    created_at: new Date(Date.now() - 3600000 * 50).toISOString(),
  },
];

const INITIAL_TESTIMONIALS: DbTestimonial[] = [
  {
    id: "rev_01",
    author_name: "Sunitha Ramesh",
    rating: 5,
    note: "The Sambar powder aroma transported me straight back to my grandmother’s kitchen in Thrissur. Incomparable freshness and perfect heat!",
    photo_name: "sambar_bowl.jpg",
    product_id: "grandmas-sambar-powder",
    order_id: "AM72819201",
    is_approved: true,
    created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
  {
    id: "rev_02",
    author_name: "Arjun Nair",
    rating: 5,
    note: "Gunpowder podi with hot gingelly oil on crispy dosas is pure comfort food. The crunch of lentils and sesame seeds is top notch.",
    photo_name: "",
    product_id: "gunpowder-idli-podi",
    order_id: "AM91823744",
    is_approved: true,
    created_at: new Date(Date.now() - 3600000 * 36).toISOString(),
  },
  {
    id: "rev_03",
    author_name: "Deepa N.",
    rating: 4,
    note: "The pepper rasam is so comforting especially when under the weather. Quick delivery and beautiful packaging.",
    photo_name: "",
    product_id: "malabar-rasam-poddi",
    order_id: "AM89234112",
    is_approved: true,
    created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
  },
  {
    id: "rev_04",
    author_name: "Anonymous User",
    rating: 2,
    note: "A bit too spicy for my kids, wish there was a milder version.",
    photo_name: "",
    product_id: "grandmas-sambar-powder",
    order_id: "AM55129988",
    is_approved: false,
    created_at: new Date(Date.now() - 3600000 * 72).toISOString(),
  },
];

const INITIAL_AUDIT_LOGS: DbAuditLog[] = [
  {
    id: "log_01",
    action: "Order Status Updated",
    entity_type: "order",
    entity_id: "AM72819201",
    details: "Changed status to Being Packed by Admin",
    performed_by: "Admin",
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: "log_02",
    action: "Order Dispatched",
    entity_type: "order",
    entity_id: "AM89234112",
    details: "Handed over to Kerala Express Courier with Tracking #KE99281",
    performed_by: "Admin",
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
  {
    id: "log_03",
    action: "Review Approved",
    entity_type: "review",
    entity_id: "rev_01",
    details: "Approved testimonial from Sunitha Ramesh",
    performed_by: "Admin",
    created_at: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
];

// Global in-memory cache
class StoreMemory {
  orders = new Map<string, DbOrder>();
  products = new Map<string, DbProduct>();
  leads = new Map<string, DbLead>();
  testimonials = new Map<string, DbTestimonial>();
  auditLogs: DbAuditLog[] = [...INITIAL_AUDIT_LOGS];

  constructor() {
    INITIAL_ORDERS.forEach((o) => this.orders.set(o.id, o));
    initialProducts.forEach((p: PantryProduct) => {
      this.products.set(p.id, {
        id: p.id,
        name: p.name,
        category: p.category,
        description: p.description,
        price: p.price,
        pack_sizes: p.packSizes.map((ps) => ({ label: ps.label, price: ps.price })),
        in_stock: true,
        image: p.image,
        rating: 4.9,
        reviews_count: 85,
        badge: p.label || "Fresh Batch",
        created_at: new Date().toISOString(),
      });
    });
    INITIAL_LEADS.forEach((l) => this.leads.set(l.id, l));
    INITIAL_TESTIMONIALS.forEach((t) => this.testimonials.set(t.id, t));
  }
}

declare global {
  var __adminMemoryStore: StoreMemory | undefined;
}

const memoryStore = globalThis.__adminMemoryStore ?? new StoreMemory();
if (process.env.NODE_ENV !== "production") {
  globalThis.__adminMemoryStore = memoryStore;
}

// Step mappings:
// 0: Order Placed
// 1: Confirmed
// 2: Being Packed
// 3: Dispatched / On its way
// 4: Out for Delivery
// 5: Delivered
export const STEP_STATUS_LABELS: Record<number, string> = {
  0: "Order received",
  1: "Order confirmed",
  2: "Being Packed",
  3: "On its way",
  4: "Out for delivery",
  5: "Delivered",
};

// ============================================================================
// Orders CRUD
// ============================================================================
export async function fetchAllOrders(): Promise<DbOrder[]> {
  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        const { data, error } = await admin
          .from("orders")
          .select("*")
          .order("placed_at", { ascending: false });
        if (!error && data && data.length > 0) return data;
      }
    } catch (e) {
      console.warn("Supabase fetch orders fallback:", e);
    }
  }
  return Array.from(memoryStore.orders.values()).sort(
    (a, b) => new Date(b.placed_at).getTime() - new Date(a.placed_at).getTime()
  );
}

export async function updateOrderStatus(
  orderId: string,
  newStep: number,
  customStatus?: string,
  adminUser = "Admin"
): Promise<DbOrder | null> {
  const statusLabel = customStatus || STEP_STATUS_LABELS[newStep] || `Step ${newStep}`;
  const now = new Date().toISOString();

  // 1. Update memory
  const existing = memoryStore.orders.get(orderId);
  let updatedOrder: DbOrder;
  if (existing) {
    updatedOrder = {
      ...existing,
      tracking_step: newStep,
      tracking_status: statusLabel,
      updated_at: now,
    };
    memoryStore.orders.set(orderId, updatedOrder);
  } else {
    return null;
  }

  // 2. Add audit log
  await recordAuditLog(
    "Order Status Updated",
    "order",
    orderId,
    `Status advanced to "${statusLabel}" (Step ${newStep})`,
    adminUser
  );

  // 3. Sync to Supabase if configured
  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        await admin
          .from("orders")
          .update({
            tracking_step: newStep,
            tracking_status: statusLabel,
            updated_at: now,
          })
          .eq("id", orderId);
      }
    } catch (e) {
      console.warn("Supabase update order error:", e);
    }
  }

  return updatedOrder;
}

export async function saveNewOrder(orderData: DbOrder): Promise<DbOrder> {
  memoryStore.orders.set(orderData.id, orderData);

  await recordAuditLog(
    "Order Placed",
    "order",
    orderData.id,
    `New order received from ${orderData.customer_name} (${orderData.phone}) for ₹${orderData.total}`,
    orderData.customer_name
  );

  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        await admin.from("orders").insert(orderData);
      }
    } catch (e) {
      console.warn("Supabase insert order error:", e);
    }
  }

  return orderData;
}

// ============================================================================
// Products CRUD
// ============================================================================
export async function fetchAllProducts(): Promise<DbProduct[]> {
  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        const { data, error } = await admin
          .from("products")
          .select("*")
          .order("created_at", { ascending: true });
        if (!error && data && data.length > 0) return data;
      }
    } catch (e) {
      console.warn("Supabase fetch products error:", e);
    }
  }
  return Array.from(memoryStore.products.values());
}

export async function saveProduct(product: DbProduct, adminUser = "Admin"): Promise<DbProduct> {
  const isNew = !memoryStore.products.has(product.id);
  memoryStore.products.set(product.id, product);

  await recordAuditLog(
    isNew ? "Product Created" : "Product Updated",
    "product",
    product.id,
    `${isNew ? "Created new product" : "Updated product details for"} "${product.name}"`,
    adminUser
  );

  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        await admin.from("products").upsert(product);
      }
    } catch (e) {
      console.warn("Supabase upsert product error:", e);
    }
  }

  return product;
}

export async function removeProduct(productId: string, adminUser = "Admin"): Promise<boolean> {
  const prod = memoryStore.products.get(productId);
  memoryStore.products.delete(productId);

  await recordAuditLog(
    "Product Deleted",
    "product",
    productId,
    `Deleted product "${prod?.name || productId}"`,
    adminUser
  );

  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        await admin.from("products").delete().eq("id", productId);
      }
    } catch (e) {
      console.warn("Supabase delete product error:", e);
    }
  }

  return true;
}

// ============================================================================
// Leads CRUD
// ============================================================================
export async function saveNewLead(lead: DbLead): Promise<DbLead> {
  memoryStore.leads.set(lead.id, lead);

  await recordAuditLog(
    "New Lead Received",
    "lead",
    lead.id,
    `Inquiry from ${lead.name} (${lead.phone || lead.email || "No contact"}) via ${lead.source}`,
    lead.name
  );

  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        await admin.from("leads").insert({
          id: lead.id,
          name: lead.name,
          phone: lead.phone,
          email: lead.email,
          source: lead.source,
          message: lead.message,
          status: lead.status || "New",
          notes: lead.notes || "",
        });
      }
    } catch (e) {
      console.warn("Supabase insert lead error:", e);
    }
  }

  return lead;
}

export async function fetchAllLeads(): Promise<DbLead[]> {
  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        const { data, error } = await admin
          .from("leads")
          .select("*")
          .order("created_at", { ascending: false });
        if (!error && data && data.length > 0) return data;
      }
    } catch (e) {
      console.warn("Supabase fetch leads error:", e);
    }
  }
  return Array.from(memoryStore.leads.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function updateLeadStatus(
  leadId: string,
  status: DbLead["status"],
  notes?: string,
  adminUser = "Admin"
): Promise<DbLead | null> {
  const lead = memoryStore.leads.get(leadId);
  if (!lead) return null;

  const updated: DbLead = {
    ...lead,
    status,
    notes: notes !== undefined ? notes : lead.notes,
  };
  memoryStore.leads.set(leadId, updated);

  await recordAuditLog(
    "Lead Status Updated",
    "lead",
    leadId,
    `Lead from ${lead.name} marked as "${status}"`,
    adminUser
  );

  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        await admin.from("leads").update({ status, notes }).eq("id", leadId);
      }
    } catch (e) {
      console.warn("Supabase update lead error:", e);
    }
  }

  return updated;
}

export async function removeLead(leadId: string, adminUser = "Admin"): Promise<boolean> {
  const lead = memoryStore.leads.get(leadId);
  memoryStore.leads.delete(leadId);

  await recordAuditLog(
    "Lead Deleted",
    "lead",
    leadId,
    `Deleted inquiry lead from "${lead?.name || leadId}"`,
    adminUser
  );

  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        await admin.from("leads").delete().eq("id", leadId);
      }
    } catch (e) {
      console.warn("Supabase delete lead error:", e);
    }
  }

  return true;
}

// ============================================================================
// Testimonials / Reviews CRUD
// ============================================================================
export async function fetchAllTestimonials(): Promise<DbTestimonial[]> {
  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        const { data, error } = await admin
          .from("testimonials")
          .select("*")
          .order("created_at", { ascending: false });
        if (!error && data && data.length > 0) return data;
      }
    } catch (e) {
      console.warn("Supabase fetch testimonials error:", e);
    }
  }
  return Array.from(memoryStore.testimonials.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function toggleReviewApproval(
  reviewId: string,
  isApproved: boolean,
  adminUser = "Admin"
): Promise<DbTestimonial | null> {
  const review = memoryStore.testimonials.get(reviewId);
  if (!review) return null;

  const updated: DbTestimonial = { ...review, is_approved: isApproved };
  memoryStore.testimonials.set(reviewId, updated);

  await recordAuditLog(
    isApproved ? "Review Approved" : "Review Hidden",
    "review",
    reviewId,
    `Testimonial by ${review.author_name} was ${isApproved ? "approved for website display" : "hidden"}`,
    adminUser
  );

  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        await admin.from("testimonials").update({ is_approved: isApproved }).eq("id", reviewId);
      }
    } catch (e) {
      console.warn("Supabase toggle review error:", e);
    }
  }

  return updated;
}

export async function removeReview(reviewId: string, adminUser = "Admin"): Promise<boolean> {
  const rev = memoryStore.testimonials.get(reviewId);
  memoryStore.testimonials.delete(reviewId);

  await recordAuditLog(
    "Review Deleted",
    "review",
    reviewId,
    `Deleted customer review by "${rev?.author_name || reviewId}" (${rev?.rating} stars)`,
    adminUser
  );

  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        await admin.from("testimonials").delete().eq("id", reviewId);
      }
    } catch (e) {
      console.warn("Supabase delete review error:", e);
    }
  }

  return true;
}

// ============================================================================
// Audit Logs
// ============================================================================
export async function recordAuditLog(
  action: string,
  entityType: string,
  entityId: string,
  details: string,
  performedBy = "Admin"
): Promise<DbAuditLog> {
  const log: DbAuditLog = {
    id: "log_" + Date.now().toString() + Math.random().toString(36).substring(2, 6),
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
    performed_by: performedBy,
    created_at: new Date().toISOString(),
  };

  memoryStore.auditLogs.unshift(log);

  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        await admin.from("audit_logs").insert({
          action,
          entity_type: entityType,
          entity_id: entityId,
          details,
          performed_by: performedBy,
        });
      }
    } catch (e) {
      console.warn("Supabase insert audit log error:", e);
    }
  }

  return log;
}

export async function fetchAuditLogs(): Promise<DbAuditLog[]> {
  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        const { data, error } = await admin
          .from("audit_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100);
        if (!error && data && data.length > 0) return data;
      }
    } catch (e) {
      console.warn("Supabase fetch audit logs error:", e);
    }
  }
  return memoryStore.auditLogs.slice(0, 100);
}

// ============================================================================
// Users list
// ============================================================================
export async function fetchAllUsers(): Promise<DbUser[]> {
  const orders = await fetchAllOrders();
  const userMap = new Map<string, DbUser>();

  orders.forEach((ord) => {
    const key = ord.phone || ord.email || ord.customer_name;
    const existing = userMap.get(key);
    if (existing) {
      existing.orders_count += 1;
      existing.total_spent += Number(ord.total) || 0;
      if (new Date(ord.placed_at) > new Date(existing.last_active)) {
        existing.last_active = ord.placed_at;
      }
    } else {
      userMap.set(key, {
        id: key,
        phone: ord.phone,
        email: ord.email,
        name: ord.customer_name,
        address: ord.address,
        landmark: ord.landmark,
        city: ord.city,
        state: ord.state,
        pincode: ord.pincode,
        orders_count: 1,
        total_spent: Number(ord.total) || 0,
        created_at: ord.placed_at,
        last_active: ord.placed_at,
      });
    }
  });

  return Array.from(userMap.values());
}
