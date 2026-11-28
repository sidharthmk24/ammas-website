"use client";

import { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./admin.module.css";
import type { DbOrder, DbProduct, DbLead, DbTestimonial, DbAuditLog, DbUser } from "@/app/lib/supabase";
import { STEP_STATUS_LABELS } from "@/app/lib/admin-store";

type AdminTab = "orders" | "products" | "leads" | "reviews" | "users" | "audit" | "supabase";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("orders");
  const [orders, setOrders] = useState<DbOrder[]>([]);
  const [products, setProducts] = useState<DbProduct[]>([]);
  const [leads, setLeads] = useState<DbLead[]>([]);
  const [reviews, setReviews] = useState<DbTestimonial[]>([]);
  const [users, setUsers] = useState<DbUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<DbAuditLog[]>([]);
  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Filters & Search
  const [orderFilter, setOrderFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Product Modal State
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<DbProduct | null>(null);
  const [productForm, setProductForm] = useState({
    id: "",
    name: "",
    category: "Spice Powders",
    tagline: "",
    description: "",
    price: 180,
    in_stock: true,
    image: "/shop/delivery-parcel.jpg",
    badge: "Bestseller",
    packSizesText: "100g: 180, 250g: 420, 500g: 790",
  });

  // Fetch initial data
  useEffect(() => {
    loadAllData();
  }, []);

  async function loadAllData() {
    setLoading(true);
    try {
      const [ordRes, prodRes, leadRes, revRes, logRes] = await Promise.all([
        fetch("/api/admin/orders").then((r) => r.json()),
        fetch("/api/admin/products").then((r) => r.json()),
        fetch("/api/admin/leads").then((r) => r.json()),
        fetch("/api/admin/reviews").then((r) => r.json()),
        fetch("/api/admin/audit-logs").then((r) => r.json()),
      ]);

      if (ordRes.orders) setOrders(ordRes.orders);
      if (prodRes.products) setProducts(prodRes.products);
      if (leadRes.leads) setLeads(leadRes.leads);
      if (revRes.reviews) setReviews(revRes.reviews);
      if (logRes.logs) setAuditLogs(logRes.logs);
      if (typeof logRes.supabaseConnected === "boolean") {
        setSupabaseConnected(logRes.supabaseConnected);
      }

      // Also fetch users
      const usersRes = await fetch("/api/admin/audit-logs?type=users").then((r) => r.json());
      if (usersRes.users) setUsers(usersRes.users);
    } catch (err) {
      console.error("Failed to load admin data:", err);
    } finally {
      setLoading(false);
    }
  }

  // --------------------------------------------------------------------------
  // Orders: Quick 1-Click Status Update (Requested by User)
  // --------------------------------------------------------------------------
  async function handleAdvanceOrder(order: DbOrder, targetStep?: number) {
    const nextStep = typeof targetStep === "number" ? targetStep : Math.min(5, order.tracking_step + 1);
    setUpdatingOrderId(order.id);

    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          step: nextStep,
          status: STEP_STATUS_LABELS[nextStep],
        }),
      });
      const data = await res.json();
      if (data.success && data.order) {
        setOrders((prev) =>
          prev.map((o) => (o.id === order.id ? data.order : o))
        );
        // Refresh audit logs
        fetch("/api/admin/audit-logs")
          .then((r) => r.json())
          .then((d) => d.logs && setAuditLogs(d.logs));
      }
    } catch (err) {
      alert("Failed to update order status. Please check your network.");
    } finally {
      setUpdatingOrderId(null);
    }
  }

  // --------------------------------------------------------------------------
  // Product Operations
  // --------------------------------------------------------------------------
  function openAddProductModal() {
    setEditingProduct(null);
    setProductForm({
      id: "prod-" + Date.now().toString().slice(-6),
      name: "",
      category: "Spice Powders",
      tagline: "",
      description: "",
      price: 180,
      in_stock: true,
      image: "/shop/delivery-parcel.jpg",
      badge: "Fresh Batch",
      packSizesText: "100g: 180, 250g: 420, 500g: 790",
    });
    setProductModalOpen(true);
  }

  function openEditProductModal(p: DbProduct) {
    setEditingProduct(p);
    const packSizesStr = Array.isArray(p.pack_sizes)
      ? p.pack_sizes.map((ps) => `${ps.label}: ${ps.price}`).join(", ")
      : "100g: 180";
    setProductForm({
      id: p.id,
      name: p.name,
      category: p.category,
      tagline: p.tagline || "",
      description: p.description || "",
      price: p.price,
      in_stock: p.in_stock,
      image: p.image,
      badge: p.badge || "",
      packSizesText: packSizesStr,
    });
    setProductModalOpen(true);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!productForm.name.trim()) return alert("Please provide a product name");

    // Parse pack sizes
    const pack_sizes = productForm.packSizesText.split(",").map((item) => {
      const parts = item.split(":");
      const label = parts[0]?.trim() || "100g";
      const price = Number(parts[1]?.trim()) || Number(productForm.price) || 180;
      return { label, price };
    });

    const productPayload: DbProduct = {
      id: productForm.id,
      name: productForm.name.trim(),
      category: productForm.category,
      tagline: productForm.tagline.trim(),
      description: productForm.description.trim(),
      price: Number(productForm.price) || 180,
      pack_sizes,
      in_stock: productForm.in_stock,
      image: productForm.image || "/shop/delivery-parcel.jpg",
      badge: productForm.badge.trim(),
      created_at: editingProduct?.created_at || new Date().toISOString(),
    };

    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productPayload),
      });
      const data = await res.json();
      if (data.success && data.product) {
        setProducts((prev) => {
          const index = prev.findIndex((p) => p.id === data.product.id);
          if (index >= 0) {
            const next = [...prev];
            next[index] = data.product;
            return next;
          }
          return [...prev, data.product];
        });
        setProductModalOpen(false);
      }
    } catch {
      alert("Failed to save product.");
    }
  }

  async function handleDeleteProduct(id: string) {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setProducts((prev) => prev.filter((p) => p.id !== id));
      }
    } catch {
      alert("Failed to delete product.");
    }
  }

  // --------------------------------------------------------------------------
  // Leads Operations
  // --------------------------------------------------------------------------
  async function handleUpdateLeadStatus(leadId: string, status: DbLead["status"]) {
    try {
      const res = await fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, status }),
      });
      const data = await res.json();
      if (data.success && data.lead) {
        setLeads((prev) => prev.map((l) => (l.id === leadId ? data.lead : l)));
      }
    } catch {
      alert("Failed to update lead status.");
    }
  }

  async function handleDeleteLead(leadId: string) {
    if (!confirm("Delete this inquiry lead?")) return;
    try {
      const res = await fetch(`/api/admin/leads?id=${encodeURIComponent(leadId)}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setLeads((prev) => prev.filter((l) => l.id !== leadId));
      }
    } catch {
      alert("Failed to delete lead.");
    }
  }

  // --------------------------------------------------------------------------
  // Reviews / Testimonials Operations (Requested by User: delete and approve)
  // --------------------------------------------------------------------------
  async function handleToggleReviewApproval(reviewId: string, isApproved: boolean) {
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId, isApproved }),
      });
      const data = await res.json();
      if (data.success && data.review) {
        setReviews((prev) => prev.map((r) => (r.id === reviewId ? data.review : r)));
      }
    } catch {
      alert("Failed to update testimonial status.");
    }
  }

  async function handleDeleteReview(reviewId: string) {
    if (!confirm("Are you sure you want to permanently delete this customer review?")) return;
    try {
      const res = await fetch(`/api/admin/reviews?id=${encodeURIComponent(reviewId)}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      }
    } catch {
      alert("Failed to delete review.");
    }
  }

  // --------------------------------------------------------------------------
  // Filtered Orders
  // --------------------------------------------------------------------------
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter !== "all" && String(o.tracking_step) !== orderFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          o.id.toLowerCase().includes(q) ||
          o.customer_name.toLowerCase().includes(q) ||
          o.phone.includes(q) ||
          o.city.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, orderFilter, searchQuery]);

  // Quick stats
  const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const pendingPackings = orders.filter((o) => o.tracking_step <= 2).length;
  const inTransitCount = orders.filter((o) => o.tracking_step === 3 || o.tracking_step === 4).length;
  const deliveredCount = orders.filter((o) => o.tracking_step === 5).length;

  return (
    <div className={styles.adminRoot}>
      {/* Top Header */}
      <header className={styles.adminHeader}>
        <div className={styles.headerContainer}>
          <div className={styles.brandGroup}>
            <Link href="/shop/all" className={styles.brandLogo} title="View Store">
              <Image src="/figma/a278e.svg" alt="Amma's Recipes" width={80} height={40} priority />
            </Link>
            <span className={styles.cmsBadge}>Store CMS & Operations</span>
          </div>

          <div className={styles.headerRight}>
            <button
              type="button"
              className={styles.supabasePill}
              onClick={() => setActiveTab("supabase")}
              title="Click to view Supabase database setup"
            >
              <span className={`${styles.statusDot} ${!supabaseConnected ? styles.statusDotWarning : ""}`} />
              <span>{supabaseConnected ? "Supabase Live" : "Local Engine (Setup Supabase)"}</span>
            </button>

            <Link href="/shop/all" className={styles.backToShopBtn}>
              Back to Store ↗
            </Link>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className={styles.navBar}>
        <div className={styles.navContainer}>
          <button
            type="button"
            className={`${styles.navTab} ${activeTab === "orders" ? styles.navTabActive : ""}`}
            onClick={() => setActiveTab("orders")}
          >
            <span>Orders Pipeline</span>
            <span className={styles.tabCount}>{orders.length}</span>
          </button>

          <button
            type="button"
            className={`${styles.navTab} ${activeTab === "products" ? styles.navTabActive : ""}`}
            onClick={() => setActiveTab("products")}
          >
            <span>Products & Inventory</span>
            <span className={styles.tabCount}>{products.length}</span>
          </button>

          <button
            type="button"
            className={`${styles.navTab} ${activeTab === "leads" ? styles.navTabActive : ""}`}
            onClick={() => setActiveTab("leads")}
          >
            <span>Inquiries & Leads</span>
            <span className={styles.tabCount}>{leads.length}</span>
          </button>

          <button
            type="button"
            className={`${styles.navTab} ${activeTab === "reviews" ? styles.navTabActive : ""}`}
            onClick={() => setActiveTab("reviews")}
          >
            <span>Testimonials & Reviews</span>
            <span className={styles.tabCount}>{reviews.length}</span>
          </button>

          <button
            type="button"
            className={`${styles.navTab} ${activeTab === "users" ? styles.navTabActive : ""}`}
            onClick={() => setActiveTab("users")}
          >
            <span>Customer Directory</span>
            <span className={styles.tabCount}>{users.length}</span>
          </button>

          <button
            type="button"
            className={`${styles.navTab} ${activeTab === "audit" ? styles.navTabActive : ""}`}
            onClick={() => setActiveTab("audit")}
          >
            <span>Audit Trail</span>
          </button>

          <button
            type="button"
            className={`${styles.navTab} ${activeTab === "supabase" ? styles.navTabActive : ""}`}
            onClick={() => setActiveTab("supabase")}
          >
            <span>Database & Supabase</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className={styles.mainContent}>
        {/* ================================================================== */}
        {/* TAB 1: ORDERS PIPELINE                                             */}
        {/* ================================================================== */}
        {activeTab === "orders" && (
          <div>
            {/* Quick Metrics */}
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>Total Store Revenue</span>
                <span className={styles.statValue}>₹{totalRevenue.toLocaleString("en-IN")}</span>
                <span className={styles.statMeta}>{orders.length} orders processed</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>Ready for Packing</span>
                <span className={styles.statValue}>{pendingPackings}</span>
                <span className={styles.statMeta}>Action needed in pantry</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>In Transit / Out for Delivery</span>
                <span className={styles.statValue}>{inTransitCount}</span>
                <span className={styles.statMeta}>Handed to courier</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>Delivered Home</span>
                <span className={styles.statValue}>{deliveredCount}</span>
                <span className={styles.statMeta}>Successful deliveries</span>
              </div>
            </div>

            {/* Action & Filter Bar */}
            <div className={styles.actionBar}>
              <div className={styles.searchWrap}>
                <span>🔍</span>
                <input
                  type="text"
                  placeholder="Search by order ID, name, phone, or city..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className={styles.filterPills}>
                <button
                  type="button"
                  className={`${styles.filterBtn} ${orderFilter === "all" ? styles.filterBtnActive : ""}`}
                  onClick={() => setOrderFilter("all")}
                >
                  All Orders ({orders.length})
                </button>
                <button
                  type="button"
                  className={`${styles.filterBtn} ${orderFilter === "0" ? styles.filterBtnActive : ""}`}
                  onClick={() => setOrderFilter("0")}
                >
                  Received (Step 0)
                </button>
                <button
                  type="button"
                  className={`${styles.filterBtn} ${orderFilter === "1" ? styles.filterBtnActive : ""}`}
                  onClick={() => setOrderFilter("1")}
                >
                  Confirmed (Step 1)
                </button>
                <button
                  type="button"
                  className={`${styles.filterBtn} ${orderFilter === "2" ? styles.filterBtnActive : ""}`}
                  onClick={() => setOrderFilter("2")}
                >
                  Being Packed (Step 2)
                </button>
                <button
                  type="button"
                  className={`${styles.filterBtn} ${orderFilter === "3" ? styles.filterBtnActive : ""}`}
                  onClick={() => setOrderFilter("3")}
                >
                  Dispatched (Step 3)
                </button>
                <button
                  type="button"
                  className={`${styles.filterBtn} ${orderFilter === "4" ? styles.filterBtnActive : ""}`}
                  onClick={() => setOrderFilter("4")}
                >
                  Out for Delivery (Step 4)
                </button>
                <button
                  type="button"
                  className={`${styles.filterBtn} ${orderFilter === "5" ? styles.filterBtnActive : ""}`}
                  onClick={() => setOrderFilter("5")}
                >
                  Delivered (Step 5)
                </button>
              </div>
            </div>

            {/* Orders List */}
            {filteredOrders.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px", color: "#8a6a57" }}>
                No orders match your filter criteria.
              </div>
            ) : (
              <div className={styles.ordersList}>
                {filteredOrders.map((ord) => {
                  const step = ord.tracking_step;
                  const isUpdating = updatingOrderId === ord.id;

                  // Next step action button label
                  let nextActionText = "Advance Step";
                  let nextStepNum = step + 1;
                  if (step === 0 || step === 1) {
                    nextActionText = "📦 Mark as Being Packed (Step 2)";
                    nextStepNum = 2;
                  } else if (step === 2) {
                    nextActionText = "📬 Mark as Dispatched (Step 3)";
                    nextStepNum = 3;
                  } else if (step === 3) {
                    nextActionText = "🏡 Handover for Doorstep Delivery (Step 4)";
                    nextStepNum = 4;
                  } else if (step === 4) {
                    nextActionText = "✓ Mark as Delivered (Step 5)";
                    nextStepNum = 5;
                  }

                  return (
                    <article className={styles.orderCard} key={ord.id}>
                      <div className={styles.orderCardHeader}>
                        <div className={styles.orderMetaGroup}>
                          <span className={styles.orderIdBadge}>#{ord.id}</span>
                          <span className={styles.orderCustomerName}>{ord.customer_name}</span>
                          <span className={styles.orderPhone}>📞 +91 {ord.phone}</span>
                          <span style={{ fontSize: "18px", color: "#8a6a57" }}>
                            {new Date(ord.placed_at).toLocaleString("en-IN", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </span>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <span
                            className={`${styles.orderStepBadge} ${
                              step === 2
                                ? styles.stepPacked
                                : step === 3 || step === 4
                                ? styles.stepDispatched
                                : step === 5
                                ? styles.stepDelivered
                                : styles.stepReceived
                            }`}
                          >
                            ● {ord.tracking_status || STEP_STATUS_LABELS[step]}
                          </span>
                          <strong style={{ color: "#501d24", fontSize: "18px" }}>₹{ord.total}</strong>
                        </div>
                      </div>

                      <div className={styles.orderCardBody}>
                        {/* Items */}
                        <div className={styles.itemsList}>
                          <h4 style={{ margin: "0 0 6px", fontSize: "18px", textTransform: "uppercase", color: "#8a6a57" }}>
                            Order Items ({ord.items.length})
                          </h4>
                          {ord.items.map((it: any, i: number) => (
                            <div className={styles.itemRow} key={i}>
                              <span>
                                <strong>{it.quantity} ×</strong> {it.productId}
                                <small>({it.packSize})</small>
                              </span>
                            </div>
                          ))}
                          <div style={{ fontSize: "18px", color: "#8a6a57", marginTop: "4px" }}>
                            Payment: <strong>{ord.payment_method}</strong> | Slot: <strong>{ord.delivery_slot}</strong>
                          </div>
                        </div>

                        {/* Customer & Address */}
                        <div className={styles.addressCol}>
                          <h4>Delivery Destination</h4>
                          <p style={{ margin: "0 0 4px" }}>
                            {ord.address}
                            {ord.landmark ? `, Near ${ord.landmark}` : ""}
                          </p>
                          <p style={{ margin: "0" }}>
                            {ord.city}, {ord.state} - <strong>{ord.pincode}</strong>
                          </p>
                          {ord.email && (
                            <p style={{ margin: "4px 0 0", color: "#8a6a57", fontSize: "18px" }}>
                              ✉ {ord.email}
                            </p>
                          )}
                        </div>

                        {/* Actions (One-click update) */}
                        <div className={styles.actionsCol}>
                          {step < 5 ? (
                            <button
                              type="button"
                              className={styles.oneClickActionBtn}
                              disabled={isUpdating}
                              onClick={() => handleAdvanceOrder(ord, nextStepNum)}
                              title="Click to immediately advance order status"
                            >
                              {isUpdating ? "Updating..." : nextActionText}
                            </button>
                          ) : (
                            <div style={{ color: "#166534", fontWeight: 700, fontSize: "18px", padding: "8px 0" }}>
                              ✓ Order Completed & Delivered
                            </div>
                          )}

                          {/* Quick Jump Dropdown */}
                          <select
                            className={styles.stepSelector}
                            value={step}
                            disabled={isUpdating}
                            onChange={(e) => handleAdvanceOrder(ord, Number(e.target.value))}
                          >
                            <option value={0}>Step 0: Order received</option>
                            <option value={1}>Step 1: Order confirmed</option>
                            <option value={2}>Step 2: Being Packed</option>
                            <option value={3}>Step 3: On its way / Dispatched</option>
                            <option value={4}>Step 4: Out for delivery</option>
                            <option value={5}>Step 5: Delivered</option>
                          </select>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 2: PRODUCTS & INVENTORY                                        */}
        {/* ================================================================== */}
        {activeTab === "products" && (
          <div>
            <div className={styles.actionBar}>
              <h2 style={{ fontFamily: "var(--shop-editorial, serif)", fontSize: "22px", margin: 0, color: "#501d24" }}>
                Pantry Catalog ({products.length} Products)
              </h2>
              <button type="button" className={styles.btnPrimary} onClick={openAddProductModal}>
                + Add New Product
              </button>
            </div>

            <div className={styles.tableCard}>
              <table className={styles.adminTable}>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Base Price</th>
                    <th>Pack Sizes</th>
                    <th>Stock Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <Image src={p.image} alt={p.name} width={40} height={40} style={{ borderRadius: "4px", objectFit: "contain", background: "#fbf3e9" }} />
                          <div>
                            <strong>{p.name}</strong>
                            {p.badge && (
                              <span style={{ marginLeft: "8px", background: "#fef3c7", color: "#92400e", fontSize: "18px", padding: "2px 6px", borderRadius: "3px", fontWeight: 700 }}>
                                {p.badge}
                              </span>
                            )}
                            <div style={{ fontSize: "18px", color: "#8a6a57" }}>{p.id}</div>
                          </div>
                        </div>
                      </td>
                      <td>{p.category}</td>
                      <td><strong>₹{p.price}</strong></td>
                      <td>
                        {Array.isArray(p.pack_sizes)
                          ? p.pack_sizes.map((ps) => `${ps.label} (₹${ps.price})`).join(", ")
                          : "100g"}
                      </td>
                      <td>
                        <span style={{ color: p.in_stock ? "#166534" : "#991b1b", fontWeight: 700 }}>
                          {p.in_stock ? "● In Stock" : "○ Out of Stock"}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            type="button"
                            className={styles.btnSecondary}
                            onClick={() => openEditProductModal(p)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            style={{ border: "1px solid #fca5a5", background: "#fef2f2", color: "#991b1b", borderRadius: "4px", padding: "6px 10px", fontSize: "18px", cursor: "pointer", fontWeight: 600 }}
                            onClick={() => handleDeleteProduct(p.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 3: LEADS & INQUIRIES                                           */}
        {/* ================================================================== */}
        {activeTab === "leads" && (
          <div>
            <div className={styles.actionBar}>
              <h2 style={{ fontFamily: "var(--shop-editorial, serif)", fontSize: "22px", margin: 0, color: "#501d24" }}>
                Customer Leads & Inquiries ({leads.length})
              </h2>
            </div>

            <div className={styles.tableCard}>
              <table className={styles.adminTable}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Customer Name</th>
                    <th>Contact</th>
                    <th>Source</th>
                    <th>Message / Details</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((l) => (
                    <tr key={l.id}>
                      <td style={{ fontSize: "18px", whiteSpace: "nowrap" }}>
                        {new Date(l.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                      </td>
                      <td><strong>{l.name}</strong></td>
                      <td>
                        <div>📞 {l.phone || "-"}</div>
                        <div style={{ fontSize: "18px", color: "#8a6a57" }}>✉ {l.email || "-"}</div>
                      </td>
                      <td>
                        <span style={{ background: "#f3e8ff", color: "#6b21a8", padding: "3px 8px", borderRadius: "3px", fontSize: "18px", fontWeight: 700 }}>
                          {l.source}
                        </span>
                      </td>
                      <td style={{ maxWidth: "300px" }}>
                        <p style={{ margin: "0 0 4px", fontSize: "18px" }}>{l.message}</p>
                        {l.notes && (
                          <div style={{ fontSize: "18px", color: "#2b7a4b", fontStyle: "italic" }}>
                            Note: {l.notes}
                          </div>
                        )}
                      </td>
                      <td>
                        <select
                          value={l.status}
                          style={{ padding: "4px 8px", borderRadius: "4px", border: "1px solid #ebd9c8", fontSize: "18px", fontWeight: 600 }}
                          onChange={(e) => handleUpdateLeadStatus(l.id, e.target.value as DbLead["status"])}
                        >
                          <option value="New">New</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Converted">Converted</option>
                          <option value="Archived">Archived</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          style={{ border: "1px solid #fca5a5", background: "#fef2f2", color: "#991b1b", borderRadius: "4px", padding: "4px 8px", fontSize: "18px", cursor: "pointer" }}
                          onClick={() => handleDeleteLead(l.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 4: TESTIMONIALS & REVIEWS                                      */}
        {/* ================================================================== */}
        {activeTab === "reviews" && (
          <div>
            <div className={styles.actionBar}>
              <div>
                <h2 style={{ fontFamily: "var(--shop-editorial, serif)", fontSize: "22px", margin: "0 0 4px", color: "#501d24" }}>
                  Customer Testimonials & Product Reviews ({reviews.length})
                </h2>
                <p style={{ margin: 0, fontSize: "18px", color: "#8a6a57" }}>
                  Manage reviews displayed on the website. You can approve, hide, or permanently delete any review.
                </p>
              </div>
            </div>

            <div className={styles.tableCard}>
              <table className={styles.adminTable}>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Rating</th>
                    <th>Review Content</th>
                    <th>Target Product</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((rev) => (
                    <tr key={rev.id}>
                      <td>
                        <strong>{rev.author_name}</strong>
                        <div style={{ fontSize: "18px", color: "#8a6a57" }}>
                          {new Date(rev.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                        </div>
                      </td>
                      <td>
                        <span style={{ color: "#d97706", fontWeight: 700 }}>
                          {"★".repeat(rev.rating)}
                          {"☆".repeat(5 - rev.rating)}
                        </span>
                      </td>
                      <td style={{ maxWidth: "350px" }}>
                        <p style={{ margin: 0, fontSize: "18px" }}>“{rev.note}”</p>
                      </td>
                      <td>
                        <span style={{ fontSize: "18px", color: "#501d24", fontWeight: 600 }}>
                          {rev.product_id || "Whole Pantry"}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            padding: "3px 8px",
                            borderRadius: "4px",
                            fontSize: "18px",
                            fontWeight: 700,
                            background: rev.is_approved ? "#dcfce7" : "#fee2e2",
                            color: rev.is_approved ? "#15803d" : "#991b1b",
                          }}
                        >
                          {rev.is_approved ? "✓ Approved" : "○ Hidden"}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            type="button"
                            className={styles.btnSecondary}
                            style={{ fontSize: "18px", padding: "4px 8px" }}
                            onClick={() => handleToggleReviewApproval(rev.id, !rev.is_approved)}
                          >
                            {rev.is_approved ? "Hide" : "Approve"}
                          </button>
                          <button
                            type="button"
                            style={{
                              border: "1px solid #fca5a5",
                              background: "#fef2f2",
                              color: "#991b1b",
                              borderRadius: "4px",
                              padding: "4px 8px",
                              fontSize: "18px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                            onClick={() => handleDeleteReview(rev.id)}
                            title="Delete this review permanently"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 5: USERS DIRECTORY                                             */}
        {/* ================================================================== */}
        {activeTab === "users" && (
          <div>
            <div className={styles.actionBar}>
              <h2 style={{ fontFamily: "var(--shop-editorial, serif)", fontSize: "22px", margin: 0, color: "#501d24" }}>
                Customer Accounts ({users.length})
              </h2>
            </div>

            <div className={styles.tableCard}>
              <table className={styles.adminTable}>
                <thead>
                  <tr>
                    <th>Customer Name</th>
                    <th>Phone / Mobile</th>
                    <th>Email</th>
                    <th>City & Pincode</th>
                    <th>Total Orders</th>
                    <th>Lifetime Value</th>
                    <th>Last Active</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong></td>
                      <td>📞 {u.phone || "-"}</td>
                      <td>{u.email || "-"}</td>
                      <td>{u.city ? `${u.city} (${u.pincode})` : "-"}</td>
                      <td><span style={{ fontWeight: 700 }}>{u.orders_count}</span></td>
                      <td><strong>₹{u.total_spent}</strong></td>
                      <td style={{ fontSize: "18px", color: "#8a6a57" }}>
                        {new Date(u.last_active).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 6: AUDIT TRAIL                                                 */}
        {/* ================================================================== */}
        {activeTab === "audit" && (
          <div>
            <div className={styles.actionBar}>
              <h2 style={{ fontFamily: "var(--shop-editorial, serif)", fontSize: "22px", margin: 0, color: "#501d24" }}>
                Operations Audit Log ({auditLogs.length} events)
              </h2>
            </div>

            <div className={styles.tableCard}>
              <table className={styles.adminTable}>
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Action</th>
                    <th>Entity Type</th>
                    <th>Details</th>
                    <th>Performed By</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td style={{ fontSize: "18px", whiteSpace: "nowrap" }}>
                        {new Date(log.created_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>
                      <td>
                        <span style={{ fontWeight: 700, color: "#501d24" }}>{log.action}</span>
                      </td>
                      <td>
                        <span style={{ background: "#fbf3e9", padding: "2px 8px", borderRadius: "3px", fontSize: "18px", fontWeight: 600 }}>
                          {log.entity_type}
                        </span>
                      </td>
                      <td>{log.details}</td>
                      <td><strong>{log.performed_by}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 7: SUPABASE DATABASE SETTINGS (Requested by User)              */}
        {/* ================================================================== */}
        {activeTab === "supabase" && (
          <div className={styles.supabaseConfigCard}>
            <div className={`${styles.configStatus} ${supabaseConnected ? styles.configStatusActive : styles.configStatusPending}`}>
              <div style={{ fontSize: "24px" }}>{supabaseConnected ? "✓" : "ℹ"}</div>
              <div>
                <strong style={{ fontSize: "18px", display: "block" }}>
                  {supabaseConnected
                    ? "Supabase Database Connected & Live"
                    : "Supabase Environment Credentials Pending"}
                </strong>
                <p style={{ margin: "2px 0 0", fontSize: "18px" }}>
                  {supabaseConnected
                    ? "Orders, products, leads, and customer reviews are syncing in real time with your Supabase cloud project."
                    : "The CMS is currently running on the high-performance local engine. To connect your live Supabase cloud database, follow the simple 2 steps below."}
                </p>
              </div>
            </div>

            <h3 style={{ fontFamily: "var(--shop-editorial, serif)", fontSize: "18px", color: "#501d24", margin: "20px 0 8px" }}>
              Step 1: Replace Supabase Environment Variables in `.env.local`
            </h3>
            <p style={{ fontSize: "18px", color: "#554137", marginBottom: "12px" }}>
              Open the file <code style={{ background: "#fbf3e9", padding: "2px 6px", borderRadius: "3px" }}>.env.local</code> in your project root and paste your keys from your Supabase Dashboard (Settings &gt; API):
            </p>
            <pre className={styles.sqlSnippet}>
{`NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJh...your-public-anon-key...
SUPABASE_SERVICE_ROLE_KEY=eyJh...your-secret-service-role-key...`}
            </pre>

            <h3 style={{ fontFamily: "var(--shop-editorial, serif)", fontSize: "18px", color: "#501d24", margin: "24px 0 8px" }}>
              Step 2: Run the Schema in Supabase SQL Editor
            </h3>
            <p style={{ fontSize: "18px", color: "#554137", marginBottom: "12px" }}>
              We have generated the file <code style={{ background: "#fbf3e9", padding: "2px 6px", borderRadius: "3px" }}>supabase-schema.sql</code> in your project root. Copy and paste it into your <strong>Supabase SQL Editor</strong> to create all tables, indexes, and initial data.
            </p>
            <pre className={styles.sqlSnippet}>
{`-- Preview of supabase-schema.sql (included in project root)
CREATE TABLE IF NOT EXISTS public.orders (...);
CREATE TABLE IF NOT EXISTS public.products (...);
CREATE TABLE IF NOT EXISTS public.leads (...);
CREATE TABLE IF NOT EXISTS public.testimonials (...);
CREATE TABLE IF NOT EXISTS public.audit_logs (...);
CREATE TABLE IF NOT EXISTS public.otp_verifications (...);`}
            </pre>
          </div>
        )}
      </main>

      {/* ================================================================== */}
      {/* Product Add / Edit Modal                                           */}
      {/* ================================================================== */}
      {productModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setProductModalOpen(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>{editingProduct ? "Edit Product" : "Add New Pantry Product"}</h2>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setProductModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className={styles.formGrid}>
              <div className={styles.formRow}>
                <div className={styles.formField}>
                  <label>Product Name</label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    placeholder="e.g. Sambar Powder"
                  />
                </div>
                <div className={styles.formField}>
                  <label>Category</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  >
                    <option value="Spice Powders">Spice Powders</option>
                    <option value="Chutney Powders">Chutney Powders</option>
                    <option value="Kitchen Staples">Kitchen Staples</option>
                  </select>
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formField}>
                  <label>Base Price (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: Number(e.target.value) })}
                  />
                </div>
                <div className={styles.formField}>
                  <label>Badge / Tag</label>
                  <input
                    type="text"
                    value={productForm.badge}
                    onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })}
                    placeholder="e.g. Bestseller, Classic"
                  />
                </div>
              </div>

              <div className={styles.formField}>
                <label>Pack Sizes & Pricing (format: Label: Price, Label: Price)</label>
                <input
                  type="text"
                  required
                  value={productForm.packSizesText}
                  onChange={(e) => setProductForm({ ...productForm, packSizesText: e.target.value })}
                  placeholder="100g: 180, 250g: 420, 500g: 790"
                />
              </div>

              <div className={styles.formField}>
                <label>Tagline</label>
                <input
                  type="text"
                  value={productForm.tagline}
                  onChange={(e) => setProductForm({ ...productForm, tagline: e.target.value })}
                  placeholder="Short appetizing one-liner"
                />
              </div>

              <div className={styles.formField}>
                <label>Description</label>
                <textarea
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Traditional roasting process, ingredients, aroma profile..."
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formField}>
                  <label>Image Path</label>
                  <input
                    type="text"
                    value={productForm.image}
                    onChange={(e) => setProductForm({ ...productForm, image: e.target.value })}
                  />
                </div>
                <div className={styles.formField}>
                  <label>Stock Status</label>
                  <select
                    value={productForm.in_stock ? "true" : "false"}
                    onChange={(e) => setProductForm({ ...productForm, in_stock: e.target.value === "true" })}
                  >
                    <option value="true">In Stock</option>
                    <option value="false">Out of Stock</option>
                  </select>
                </div>
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => setProductModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.btnPrimary}>
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
