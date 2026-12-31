"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./admin.module.css";
import { TestimonialsPanel } from "./testimonials-panel";
import type {
  DbAuditLog,
  DbCoupon,
  DbLead,
  DbOrder,
  DbProduct,
  DbTestimonial,
  DbUser,
} from "@/app/lib/admin-types";

const STEP_STATUS_LABELS: Record<number, string> = {
  1: "Order Placed",
  2: "Being Packed",
  3: "Dispatched",
  4: "Out for Delivery",
  5: "Delivered",
};

type AdminTab =
  | "overview"
  | "products"
  | "orders"
  | "leads"
  | "coupons"
  | "reviews"
  | "testimonials"
  | "users"
  | "audit"
  | "firebase";

type FirebaseStatus = {
  configured: boolean;
  projectId: string | null;
  storageBucket: string | null;
  hasClientEmail: boolean;
  hasPrivateKey: boolean;
};

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [usingDefaultCreds, setUsingDefaultCreds] = useState(false);
  const [firebaseStatus, setFirebaseStatus] = useState<FirebaseStatus>({
    configured: false,
    projectId: null,
    storageBucket: null,
    hasClientEmail: false,
    hasPrivateKey: false,
  });

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // CMS state
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [orders, setOrders] = useState<DbOrder[]>([]);
  const [products, setProducts] = useState<DbProduct[]>([]);
  const [leads, setLeads] = useState<DbLead[]>([]);
  const [coupons, setCoupons] = useState<DbCoupon[]>([]);
  const [reviews, setReviews] = useState<DbTestimonial[]>([]);
  const [users, setUsers] = useState<DbUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<DbAuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Filters
  const [orderFilter, setOrderFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Product Modal State
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<DbProduct | null>(null);
  const [productForm, setProductForm] = useState({
    id: "",
    name: "",
    category: "Spice Powders",
    description: "",
    price: 125,
    in_stock: true,
    image: "/shop/delivery-parcel.jpg",
    extraImages: [] as string[],
    extraImageInput: "",
    badge: "Family favourite",
    origin: "Stone-ground in small batches in Mangalore",
    ingredients: "Whole sun-dried spices, zero additives",
    ammaTip: "Bloom gently in warm ghee or oil before adding to your dish.",
    packSizesText: "250 g: 65, 500 g: 125, 1 kg: 250",
  });

  // Coupon Form State
  const [couponForm, setCouponForm] = useState({
    code: "",
    type: "percent" as "percent" | "flat",
    value: 10,
    min_order: 200,
    description: "",
  });

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    try {
      const res = await fetch("/api/admin/auth");
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      setAdminEmail(data.email || "");
      setUsingDefaultCreds(Boolean(data.usingDefaultCredentials));
      if (data.firebase) setFirebaseStatus(data.firebase);
      if (data.authenticated) {
        await loadAllData();
      }
    } catch {
      setAuthenticated(false);
    } finally {
      setAuthChecked(true);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Invalid credentials.");
        return;
      }
      setAuthenticated(true);
      setAdminEmail(data.email || loginEmail);
      await loadAllData();
    } catch {
      setLoginError("Unable to sign in right now.");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setAdminEmail("");
  }

  async function loadAllData() {
    setLoading(true);
    try {
      const [ordRes, prodRes, leadRes, coupRes, revRes, logRes, usrRes] = await Promise.all([
        fetch("/api/admin/orders").then((r) => r.json()),
        fetch("/api/admin/products").then((r) => r.json()),
        fetch("/api/admin/leads").then((r) => r.json()),
        fetch("/api/admin/coupons").then((r) => r.json()),
        fetch("/api/admin/reviews").then((r) => r.json()),
        fetch("/api/admin/audit-logs").then((r) => r.json()),
        fetch("/api/admin/audit-logs?type=users").then((r) => r.json()),
      ]);

      if (ordRes.orders) setOrders(ordRes.orders);
      if (prodRes.products) setProducts(prodRes.products);
      if (leadRes.leads) setLeads(leadRes.leads);
      if (coupRes.coupons) setCoupons(coupRes.coupons);
      if (revRes.reviews) setReviews(revRes.reviews);
      if (logRes.logs) setAuditLogs(logRes.logs);
      if (logRes.firebase) setFirebaseStatus(logRes.firebase);
      if (usrRes.users) setUsers(usrRes.users);
    } catch (err) {
      console.error("Failed to load admin data:", err);
    } finally {
      setLoading(false);
    }
  }

  // Orders
  async function handleAdvanceOrder(order: DbOrder, targetStep?: number) {
    const nextStep = typeof targetStep === "number" ? targetStep : Math.min(5, order.tracking_step + 1);
    setUpdatingOrderId(order.id);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, step: nextStep }),
      });
      if (res.ok) {
        const data = await res.json();
        setOrders((prev) => prev.map((o) => (o.id === order.id ? data.order : o)));
      }
    } finally {
      setUpdatingOrderId(null);
    }
  }

  // Products
  function openCreateProductModal() {
    setEditingProduct(null);
    setProductForm({
      id: "",
      name: "",
      category: "Spice Powders",
      description: "",
      price: 125,
      in_stock: true,
      image: "/shop/delivery-parcel.jpg",
      extraImages: [],
      extraImageInput: "",
      badge: "Family favourite",
      origin: "Stone-ground in small batches in Mangalore",
      ingredients: "Whole sun-dried spices, zero additives",
      ammaTip: "Bloom gently in warm ghee or oil before adding to your dish.",
      packSizesText: "250 g: 65, 500 g: 125, 1 kg: 250",
    });
    setProductModalOpen(true);
  }

  function openEditProductModal(p: DbProduct) {
    setEditingProduct(p);
    const extras = Array.from(
      new Set(
        [
          ...(Array.isArray(p.images) ? p.images : []),
          ...(p.secondaryImage ? [p.secondaryImage] : []),
        ].filter((u) => Boolean(u && u.trim() && u !== p.image))
      )
    );
    setProductForm({
      id: p.id,
      name: p.name,
      category: p.category,
      description: p.description,
      price: p.price,
      in_stock: p.in_stock,
      image: p.image,
      extraImages: extras,
      extraImageInput: "",
      badge: p.badge,
      origin: p.origin || "",
      ingredients: p.ingredients || "",
      ammaTip: p.ammaTip || "",
      packSizesText: (p.packSizes || []).map((ps) => `${ps.label}: ${ps.price}`).join(", "),
    });
    setProductModalOpen(true);
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setProductForm((prev) => ({ ...prev, image: data.url }));
      } else {
        alert(data.error || "Image upload failed.");
      }
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleExtraImagesUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingImage(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (res.ok && data.url) {
          uploadedUrls.push(data.url);
        }
      }
      if (uploadedUrls.length > 0) {
        setProductForm((prev) => ({
          ...prev,
          extraImages: Array.from(new Set([...prev.extraImages, ...uploadedUrls])),
        }));
      } else {
        alert("Image upload failed.");
      }
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  }

  function handleAddExtraImageUrl() {
    const url = productForm.extraImageInput.trim();
    if (!url) return;
    setProductForm((prev) => ({
      ...prev,
      extraImages: prev.extraImages.includes(url) ? prev.extraImages : [...prev.extraImages, url],
      extraImageInput: "",
    }));
  }

  function handleRemoveExtraImage(index: number) {
    setProductForm((prev) => ({
      ...prev,
      extraImages: prev.extraImages.filter((_, i) => i !== index),
    }));
  }

  async function handleSaveProduct(e: FormEvent) {
    e.preventDefault();
    const packSizes = productForm.packSizesText
      .split(",")
      .map((part) => {
        const [labelRaw, priceRaw] = part.split(":").map((s) => s.trim());
        const grams = parseInt(labelRaw?.replace(/\D/g, "") || "500", 10) || 500;
        const price = Number(priceRaw) || productForm.price;
        return { label: labelRaw || "500 g", grams, price };
      })
      .filter((p) => p.label);

    const payload: Partial<DbProduct> = {
      id: editingProduct ? editingProduct.id : productForm.id || undefined,
      name: productForm.name,
      category: productForm.category,
      description: productForm.description,
      price: Number(productForm.price),
      in_stock: productForm.in_stock,
      image: productForm.image,
      secondaryImage: productForm.extraImages[0] || productForm.image,
      images: Array.from(new Set([productForm.image, ...productForm.extraImages].filter((u) => Boolean(u && u.trim())))),
      badge: productForm.badge,
      origin: productForm.origin,
      ingredients: productForm.ingredients,
      ammaTip: productForm.ammaTip,
      packSizes,
      created_at: editingProduct?.created_at,
    };

    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      setProducts((prev) => {
        const idx = prev.findIndex((p) => p.id === data.product.id);
        if (idx >= 0) return prev.map((p) => (p.id === data.product.id ? data.product : p));
        return [data.product, ...prev];
      });
      setProductModalOpen(false);
    }
  }

  async function handleToggleStock(p: DbProduct) {
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...p, in_stock: !p.in_stock }),
    });
    if (res.ok) {
      const data = await res.json();
      setProducts((prev) => prev.map((item) => (item.id === p.id ? data.product : item)));
    }
  }

  async function handleDeleteProduct(id: string) {
    if (!confirm("Delete this product from the store?")) return;
    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
    }
  }

  // Leads
  async function handleUpdateLeadStatus(id: string, status: DbLead["status"]) {
    const res = await fetch("/api/admin/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      const data = await res.json();
      setLeads((prev) => prev.map((l) => (l.id === id ? data.lead : l)));
    }
  }

  async function handleDeleteLead(id: string) {
    if (!confirm("Delete this lead?")) return;
    const res = await fetch(`/api/admin/leads?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setLeads((prev) => prev.filter((l) => l.id !== id));
  }

  // Coupons
  async function handleCreateCoupon(e: FormEvent) {
    e.preventDefault();
    if (!couponForm.code.trim()) return;
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...couponForm, active: true }),
    });
    if (res.ok) {
      const data = await res.json();
      setCoupons((prev) => [data.coupon, ...prev.filter((c) => c.id !== data.coupon.id)]);
      setCouponForm({ code: "", type: "percent", value: 10, min_order: 200, description: "" });
    }
  }

  async function handleToggleCoupon(c: DbCoupon) {
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...c, active: !c.active }),
    });
    if (res.ok) {
      const data = await res.json();
      setCoupons((prev) => prev.map((item) => (item.id === c.id ? data.coupon : item)));
    }
  }

  async function handleDeleteCoupon(id: string) {
    const res = await fetch(`/api/admin/coupons?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setCoupons((prev) => prev.filter((c) => c.id !== id));
  }

  // Reviews
  async function handleModerateReview(id: string, status: DbTestimonial["status"]) {
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      const data = await res.json();
      setReviews((prev) => prev.map((r) => (r.id === id ? data.review : r)));
    }
  }

  async function handleDeleteReview(id: string) {
    const res = await fetch(`/api/admin/reviews?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setReviews((prev) => prev.filter((r) => r.id !== id));
  }

  const stats = useMemo(() => {
    const totalRevenue = orders.reduce((acc, o) => acc + (o.total || 0), 0);
    const pendingOrders = orders.filter((o) => o.tracking_step < 5).length;
    const newLeads = leads.filter((l) => l.status === "New").length;
    const outOfStock = products.filter((p) => !p.in_stock).length;
    const activeCoupons = coupons.filter((c) => c.active).length;
    return { totalRevenue, pendingOrders, newLeads, outOfStock, activeCoupons };
  }, [orders, leads, products, coupons]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter === "active" && o.tracking_step >= 5) return false;
      if (orderFilter === "delivered" && o.tracking_step < 5) return false;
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

  // Auth loading
  if (!authChecked) {
    return (
      <div className={styles.loginWrap}>
        <p>Checking admin session…</p>
      </div>
    );
  }

  // Admin Login Gate
  if (!authenticated) {
    return (
      <div className={styles.loginWrap}>
        <aside className={styles.loginShowcase}>
          <div className={styles.loginShowcaseTop}>
            <div className={styles.loginBrand}>
              <Image
                src="/figma/logo-black.svg"
                alt="Amma's Recipes"
                width={116}
                height={79}
                priority
              />
            </div>
            <span className={styles.loginEnvBadge}>Admin CMS</span>
          </div>

          <div className={styles.loginShowcaseBody}>
            <span className={styles.loginEyebrowLight}>Kitchen Operations</span>
            <h2>Manage the pantry with care.</h2>
            <p>
              Keep small-batch products, live customer orders, verified reviews, and kitchen desk enquiries in sync.
            </p>
            <div className={styles.loginFeatureGrid}>
              <div className={styles.loginFeatureCard}>
                <strong>Catalog &amp; Packs</strong>
                <span>Pricing, stock &amp; gallery photos</span>
              </div>
              <div className={styles.loginFeatureCard}>
                <strong>Orders &amp; Dispatch</strong>
                <span>Track stages &amp; courier PINs</span>
              </div>
              <div className={styles.loginFeatureCard}>
                <strong>Reviews &amp; Leads</strong>
                <span>Approve feedback &amp; enquiries</span>
              </div>
            </div>
          </div>

          <div className={styles.loginShowcaseFoot}>
            <Link href="/" className={styles.loginStoreLink}>
              ← Back to Storefront
            </Link>
            <span>Small-batch • Born From Home</span>
          </div>
        </aside>

        <main className={styles.loginPanel}>
          <div className={styles.loginCard}>
            <span className={styles.loginEyebrow}>Administrator Access</span>
            <h1>Sign in to CMS</h1>
            <p>Enter your administrator credentials to open the workspace.</p>

            <form className={styles.loginForm} onSubmit={handleLogin}>
              <div className={styles.formField}>
                <label htmlFor="admin-email">Admin Email</label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  placeholder="admin@ammasrecipes.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
              </div>
              <div className={styles.formField}>
                <label htmlFor="admin-password">Password</label>
                <div className={styles.loginPasswordWrap}>
                  <input
                    id="admin-password"
                    type={showLoginPassword ? "text" : "password"}
                    required
                    placeholder="Enter admin password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className={styles.loginPasswordToggle}
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? "Hide password" : "Show password"}
                  >
                    {showLoginPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {loginError && <p className={styles.loginError} role="alert">{loginError}</p>}

              <button type="submit" className={styles.submitBtn} disabled={loginLoading}>
                {loginLoading ? "Signing in…" : "Sign in to CMS →"}
              </button>
            </form>

            {usingDefaultCreds && (
              <div className={styles.loginDevHint}>
                <div className={styles.loginDevHintHead}>
                  <strong>Local Dev Credentials</strong>
                  <button
                    type="button"
                    className={styles.loginFillBtn}
                    onClick={() => {
                      setLoginEmail("admin@ammasrecipes.com");
                      setLoginPassword("Ammas@2026");
                      setLoginError("");
                    }}
                  >
                    Fill
                  </button>
                </div>
                <span><code>admin@ammasrecipes.com</code> &bull; <code>Ammas@2026</code></span>
                <small>Set <code>ADMIN_EMAIL</code> &amp; <code>ADMIN_PASSWORD</code> in <code>.env.local</code>.</small>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.adminRoot}>
      <header className={styles.adminHeader}>
        <div className={styles.headerContainer}>
          <div className={styles.brandGroup}>
            <Link href="/shop/all" className={styles.brandLogo} title="View Store">
              <Image src="/figma/a278e.svg" alt="Amma's Recipes" width={80} height={40} style={{ width: "auto", height: "40px" }} priority />
            </Link>
            <span className={styles.cmsBadge}>Store CMS</span>
          </div>

          <div className={styles.headerRight}>
            {/* <button
              type="button"
              className={styles.supabasePill}
              onClick={() => setActiveTab("firebase")}
              title="Click to view Firebase connection status"
            >
              <span className={`${styles.statusDot} ${!firebaseStatus.configured ? styles.statusDotWarning : ""}`} />
              <span>{firebaseStatus.configured ? "Firebase Connected" : "Local Store (Setup Firebase)"}</span>
            </button> */}

            <Link href="/shop/all" className={styles.backToShopBtn}>
              View Store ↗
            </Link>
            <button type="button" className={styles.backToShopBtn} onClick={handleLogout}>
              Sign Out ({adminEmail})
            </button>
          </div>
        </div>
      </header>

      <nav className={styles.navBar}>
        <div className={styles.navContainer}>
          {(
            [
              ["overview", "Overview"],
              ["products", `Products (${products.length})`],
              ["testimonials", "Testimonials"],
              ["orders", `Orders (${orders.length})`],
              ["leads", `Contact Leads (${leads.length})`],
              ["coupons", `Coupons (${coupons.length})`],
              ["reviews", `Reviews (${reviews.length})`],
              ["users", `Customers (${users.length})`],
              ["audit", "Audit Logs"],
              // ["firebase", "Firebase Setup"],
            ] as [AdminTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`${styles.navTab} ${activeTab === key ? styles.navTabActive : ""}`}
              onClick={() => setActiveTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>

      <main className={styles.mainContent}>
        {/* KPIs */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Total Revenue</span>
            <strong className={styles.statValue}>₹{stats.totalRevenue.toLocaleString("en-IN")}</strong>
            <span className={styles.statSub}>{orders.length} total orders</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Active Orders</span>
            <strong className={styles.statValue}>{stats.pendingOrders}</strong>
            <span className={styles.statSub}>Awaiting delivery</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Store Products</span>
            <strong className={styles.statValue}>{products.length}</strong>
            <span className={styles.statSub}>{stats.outOfStock} out of stock</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>New Contact Leads</span>
            <strong className={styles.statValue}>{stats.newLeads}</strong>
            <span className={styles.statSub}>{stats.activeCoupons} active coupons</span>
          </div>
        </div>

        {loading && <p>Refreshing CMS data…</p>}

        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <div className={styles.overviewGrid}>
            <div className={styles.panelCard}>
              <div className={styles.panelHeader}>
                <h2>Recent Orders</h2>
                <button type="button" className={styles.secondaryBtn} onClick={() => setActiveTab("orders")}>
                  Manage All
                </button>
              </div>
              <div className={styles.tableContainer}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 5).map((o) => (
                      <tr key={o.id}>
                        <td><strong>#{o.id}</strong></td>
                        <td>{o.customer_name}</td>
                        <td>₹{o.total}</td>
                        <td>{o.tracking_status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={styles.panelCard}>
              <div className={styles.panelHeader}>
                <h2>Recent Contact Leads</h2>
                <button type="button" className={styles.secondaryBtn} onClick={() => setActiveTab("leads")}>
                  View Leads
                </button>
              </div>
              <div className={styles.tableContainer}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Message</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.slice(0, 5).map((l) => (
                      <tr key={l.id}>
                        <td>
                          <strong>{l.name}</strong>
                          <div style={{ fontSize: "14px", color: "#71685f" }}>{l.email}</div>
                        </td>
                        <td>{l.message.slice(0, 60)}{l.message.length > 60 ? "…" : ""}</td>
                        <td>{l.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* PRODUCTS */}
        {activeTab === "products" && (
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <h2>Pantry Products ({products.length})</h2>
              <button type="button" className={styles.primaryBtn} onClick={openCreateProductModal}>
                + Add Product
              </button>
            </div>
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Base Price</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                          <img
                            src={p.image || "/shop/delivery-parcel.jpg"}
                            alt={p.name}
                            style={{ width: 48, height: 48, objectFit: "cover", borderRadius: 6 }}
                          />
                          <div>
                            <strong>{p.name}</strong>
                            <div style={{ fontSize: "14px", color: "#71685f" }}>{p.id}</div>
                          </div>
                        </div>
                      </td>
                      <td>{p.category}</td>
                      <td><strong>₹{p.price}</strong></td>
                      <td>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => handleToggleStock(p)}
                        >
                          {p.in_stock ? "In Stock" : "Out of Stock"}
                        </button>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button type="button" className={styles.secondaryBtn} onClick={() => openEditProductModal(p)}>
                            Edit
                          </button>
                          <button type="button" className={styles.secondaryBtn} onClick={() => handleDeleteProduct(p.id)}>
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

        {/* ORDERS */}
        {activeTab === "orders" && (
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <h2>Customer Orders ({filteredOrders.length})</h2>
              <div className={styles.toolbarControls}>
                <input
                  type="search"
                  placeholder="Search order ID, customer, phone…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={styles.searchInput}
                />
                <select
                  value={orderFilter}
                  onChange={(e) => setOrderFilter(e.target.value)}
                  className={styles.filterSelect}
                >
                  <option value="all">All Orders</option>
                  <option value="active">Active / Pending</option>
                  <option value="delivered">Delivered</option>
                </select>
              </div>
            </div>

            <div className={styles.ordersList}>
              {filteredOrders.map((ord) => {
                const badgeClass =
                  ord.tracking_step >= 5
                    ? styles.stepDelivered
                    : ord.tracking_step >= 3
                    ? styles.stepDispatched
                    : ord.tracking_step === 2
                    ? styles.stepPacked
                    : styles.stepReceived;
                return (
                  <div key={ord.id} className={styles.orderCard}>
                    <div className={styles.orderCardHeader}>
                      <div>
                        <div className={styles.orderMetaGroup}>
                          <span className={styles.orderIdBadge}>#{ord.id}</span>
                          <span className={styles.orderCustomerName}>{ord.customer_name}</span>
                          <span className={styles.orderPhone}>{ord.phone}</span>
                          <span className={`${styles.orderStepBadge} ${badgeClass}`}>
                            {ord.tracking_status || STEP_STATUS_LABELS[ord.tracking_step]}
                          </span>
                        </div>
                        <div style={{ fontSize: "14px", color: "#71685f", marginTop: "4px" }}>
                          {ord.address}, {ord.city}, {ord.state} – {ord.pincode}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <strong style={{ fontSize: "18px", color: "#2c221e" }}>₹{ord.total}</strong>
                        <div style={{ fontSize: "13px", color: "#71685f", marginTop: "2px" }}>
                          {ord.payment_method}
                          {ord.coupon_code && <span style={{ marginLeft: 8, fontWeight: 600, color: "#3a491d" }}>[{ord.coupon_code}]</span>}
                        </div>
                      </div>
                    </div>
                    <div className={styles.orderItemsLine}>
                      {ord.items.map((it, i) => (
                        <span key={i}>
                          {it.name || it.productId} ({it.packSize}) × {it.quantity}
                        </span>
                      ))}
                    </div>
                    <div className={styles.orderFooter}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                        <span style={{ fontSize: "13px", fontWeight: 600, color: "#574b42" }}>
                          Order Status:
                        </span>
                        <select
                          value={ord.tracking_step}
                          disabled={updatingOrderId === ord.id}
                          onChange={(e) => handleAdvanceOrder(ord, Number(e.target.value))}
                          className={styles.filterSelect}
                        >
                          {Object.entries(STEP_STATUS_LABELS).map(([step, label]) => (
                            <option key={step} value={step}>
                              Step {step}: {label}
                            </option>
                          ))}
                        </select>
                      </div>
                      {ord.tracking_step < 5 && (
                        <button
                          type="button"
                          className={styles.primaryBtn}
                          disabled={updatingOrderId === ord.id}
                          onClick={() => handleAdvanceOrder(ord)}
                        >
                          Advance to {STEP_STATUS_LABELS[ord.tracking_step + 1]} →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {filteredOrders.length === 0 && <p>No orders match your filter.</p>}
            </div>
          </div>
        )}

        {/* LEADS */}
        {activeTab === "leads" && (
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <h2>Contact Us Leads ({leads.length})</h2>
            </div>
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Contact</th>
                    <th>Source</th>
                    <th>Message</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <strong>{l.name}</strong>
                        <div>{l.email}</div>
                        {l.phone && <div>{l.phone}</div>}
                      </td>
                      <td>{l.source}</td>
                      <td>{l.message}</td>
                      <td>
                        <select
                          value={l.status}
                          onChange={(e) => handleUpdateLeadStatus(l.id, e.target.value as DbLead["status"])}
                          className={styles.filterSelect}
                        >
                          <option value="New">New</option>
                          <option value="Replied">Replied</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </td>
                      <td>
                        <button type="button" className={styles.secondaryBtn} onClick={() => handleDeleteLead(l.id)}>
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

        {/* COUPONS */}
        {activeTab === "coupons" && (
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <h2>Promo Coupons ({coupons.length})</h2>
            </div>

            <form onSubmit={handleCreateCoupon} className={styles.couponFormGrid}>
              <div className={styles.formField}>
                <label htmlFor="coupon-code">Promo Code</label>
                <input
                  id="coupon-code"
                  type="text"
                  required
                  placeholder="e.g. FESTIVE15"
                  value={couponForm.code}
                  onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                />
              </div>
              <div className={styles.formField}>
                <label htmlFor="coupon-type">Discount Type</label>
                <select
                  id="coupon-type"
                  value={couponForm.type}
                  onChange={(e) => setCouponForm((p) => ({ ...p, type: e.target.value as "percent" | "flat" }))}
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
              </div>
              <div className={styles.formField}>
                <label htmlFor="coupon-value">Discount Value</label>
                <input
                  id="coupon-value"
                  type="number"
                  required
                  min={1}
                  placeholder="10"
                  value={couponForm.value}
                  onChange={(e) => setCouponForm((p) => ({ ...p, value: Number(e.target.value) }))}
                />
              </div>
              <div className={styles.formField}>
                <label htmlFor="coupon-min">Min Order (₹)</label>
                <input
                  id="coupon-min"
                  type="number"
                  min={0}
                  placeholder="200"
                  value={couponForm.min_order}
                  onChange={(e) => setCouponForm((p) => ({ ...p, min_order: Number(e.target.value) }))}
                />
              </div>
              <div className={styles.formField}>
                <label htmlFor="coupon-desc">Description</label>
                <input
                  id="coupon-desc"
                  type="text"
                  placeholder="Short description"
                  value={couponForm.description}
                  onChange={(e) => setCouponForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
              <button type="submit" className={styles.primaryBtn} style={{ minHeight: "42px" }}>
                + Create Coupon
              </button>
            </form>

            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Discount</th>
                    <th>Min Order</th>
                    <th>Used</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((c) => (
                    <tr key={c.id}>
                      <td><strong>{c.code}</strong></td>
                      <td>{c.type === "percent" ? `${c.value}%` : `₹${c.value}`}</td>
                      <td>₹{c.min_order}</td>
                      <td>{c.usage_count || 0}</td>
                      <td>
                        <button type="button" className={styles.secondaryBtn} onClick={() => handleToggleCoupon(c)}>
                          {c.active ? "Active" : "Paused"}
                        </button>
                      </td>
                      <td>
                        <button type="button" className={styles.secondaryBtn} onClick={() => handleDeleteCoupon(c.id)}>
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

        {activeTab === "testimonials" && <TestimonialsPanel />}

        {/* REVIEWS */}
        {activeTab === "reviews" && (
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <h2>Customer Reviews ({reviews.length})</h2>
            </div>
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Author</th>
                    <th>Rating</th>
                    <th>Quote</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((rev) => (
                    <tr key={rev.id}>
                      <td>
                        <strong>{rev.author_name}</strong>
                        <div style={{ fontSize: "14px", color: "#71685f" }}>{rev.location}</div>
                      </td>
                      <td>{"★".repeat(rev.rating)}</td>
                      <td>“{rev.quote}”</td>
                      <td>{rev.status}</td>
                      <td>
                        <div style={{ display: "flex", gap: "8px" }}>
                          {rev.status !== "approved" && (
                            <button type="button" className={styles.primaryBtn} onClick={() => handleModerateReview(rev.id, "approved")}>
                              Approve
                            </button>
                          )}
                          {rev.status !== "rejected" && (
                            <button type="button" className={styles.secondaryBtn} onClick={() => handleModerateReview(rev.id, "rejected")}>
                              Reject
                            </button>
                          )}
                          <button type="button" className={styles.secondaryBtn} onClick={() => handleDeleteReview(rev.id)}>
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

        {/* CUSTOMERS */}
        {activeTab === "users" && (
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <h2>Customers Directory ({users.length})</h2>
            </div>
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>City</th>
                    <th>Orders</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.phone}</td>
                      <td>{u.email || "—"}</td>
                      <td>{u.city || "—"}</td>
                      <td><strong>{u.orders_count}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* AUDIT LOGS */}
        {activeTab === "audit" && (
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <h2>Audit Logs</h2>
            </div>
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Actor</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td>{log.created_at ? new Date(log.created_at).toLocaleString() : "—"}</td>
                      <td><strong>{log.action}</strong></td>
                      <td>{log.entity_type} {log.entity_id ? `(${log.entity_id})` : ""}</td>
                      <td>{log.actor}</td>
                      <td>{log.details || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* FIREBASE SETUP */}
        {activeTab === "firebase" && (
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <h2>Firebase Firestore &amp; Storage Setup</h2>
            </div>
            <p>
              Status:{" "}
              <strong>
                {firebaseStatus.configured
                  ? `Connected to Firebase Project (${firebaseStatus.projectId})`
                  : "Running on Local JSON Store (.data/cms-store.json) — ready for your Firebase credentials"}
              </strong>
            </p>
            <p style={{ marginTop: 12 }}>
              Paste your Firebase Service Account credentials into <code>.env.local</code> and restart the dev server:
            </p>
            <pre
              style={{
                background: "#f9f4ee",
                border: "1px solid #e3d8c9",
                padding: "16px",
                borderRadius: "6px",
                overflowX: "auto",
                fontSize: "14px",
              }}
            >
{`ADMIN_EMAIL=admin@ammasrecipes.com
ADMIN_PASSWORD=your-strong-password
ADMIN_SESSION_SECRET=your-random-32-char-secret

FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxx@your-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"
FIREBASE_STORAGE_BUCKET=your-project-id.firebasestorage.app`}
            </pre>
          </div>
        )}
      </main>

      {/* PRODUCT ADD / EDIT MODAL */}
      {productModalOpen && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <h2>{editingProduct ? `Edit ${editingProduct.name}` : "Add New Product"}</h2>
              <button type="button" className={styles.closeModalBtn} onClick={() => setProductModalOpen(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className={styles.modalForm}>
              <div className={styles.formField}>
                <label>Product Name *</label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className={styles.formField}>
                <label>Category</label>
                <select
                  value={productForm.category}
                  onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))}
                >
                  <option value="Spice Powders">Spice Powders</option>
                  <option value="Chutney Powders">Chutney Powders</option>
                  <option value="Kitchen Staples">Kitchen Staples</option>
                </select>
              </div>
              <div className={styles.formField}>
                <label>Base Price (500 g ₹) *</label>
                <input
                  type="number"
                  required
                  value={productForm.price}
                  onChange={(e) => setProductForm((p) => ({ ...p, price: Number(e.target.value) }))}
                />
              </div>
              <div className={styles.formField}>
                <label>Pack Sizes (format: 250 g: 65, 500 g: 125, 1 kg: 250)</label>
                <input
                  type="text"
                  value={productForm.packSizesText}
                  onChange={(e) => setProductForm((p) => ({ ...p, packSizesText: e.target.value }))}
                />
              </div>
              <div className={styles.formField}>
                <label>Primary Product Image (Upload file or paste URL)</label>
                <div className={styles.uploadRow}>
                  <input
                    type="text"
                    value={productForm.image}
                    onChange={(e) => setProductForm((p) => ({ ...p, image: e.target.value }))}
                    placeholder="/shop/delivery-parcel.jpg or https://..."
                    style={{ flex: 1 }}
                  />
                  <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploadingImage} />
                </div>
                {uploadingImage && <small>Uploading image…</small>}
              </div>
              <div className={styles.formField}>
                <label>Additional Hover / Carousel Photos (3s timed hover carousel)</label>
                <div className={styles.uploadRow}>
                  <input
                    type="text"
                    value={productForm.extraImageInput}
                    onChange={(e) => setProductForm((p) => ({ ...p, extraImageInput: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddExtraImageUrl();
                      }
                    }}
                    placeholder="Paste extra photo URL and click Add"
                    style={{ flex: 1 }}
                  />
                  <button type="button" className={styles.secondaryBtn} onClick={handleAddExtraImageUrl}>
                    + Add URL
                  </button>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleExtraImagesUpload}
                    disabled={uploadingImage}
                  />
                </div>
                {productForm.extraImages.length > 0 && (
                  <div className={styles.galleryPreviewGrid}>
                    {productForm.extraImages.map((imgUrl, idx) => (
                      <div key={imgUrl + idx} className={styles.galleryPreviewItem}>
                        <img src={imgUrl} alt={`Extra photo ${idx + 2}`} />
                        <button
                          type="button"
                          className={styles.galleryRemoveBtn}
                          onClick={() => handleRemoveExtraImage(idx)}
                          aria-label={`Remove photo ${idx + 2}`}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className={styles.formField}>
                <label>Description</label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
              <div className={styles.formField}>
                <label>Ingredients</label>
                <input
                  type="text"
                  value={productForm.ingredients}
                  onChange={(e) => setProductForm((p) => ({ ...p, ingredients: e.target.value }))}
                />
              </div>
              <div className={styles.formField}>
                <label>Origin</label>
                <input
                  type="text"
                  value={productForm.origin}
                  onChange={(e) => setProductForm((p) => ({ ...p, origin: e.target.value }))}
                />
              </div>
              <div className={styles.formField}>
                <label>Amma’s Tip</label>
                <input
                  type="text"
                  value={productForm.ammaTip}
                  onChange={(e) => setProductForm((p) => ({ ...p, ammaTip: e.target.value }))}
                />
              </div>
              <div className={styles.modalActions}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setProductModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className={styles.primaryBtn}>
                  {editingProduct ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
