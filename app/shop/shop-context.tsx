"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { products as initialProducts, productById, type PantryProduct } from "./data";
import type { DbProduct } from "@/app/lib/admin-types";
import { signOutFirebase, subscribeToAuth } from "@/app/lib/firebase-client";

export type ShopCartItem = {
  productId: string;
  packSize: string;
  quantity: number;
};

export type ShopOrder = {
  id: string;
  placedAt: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  deliverySlot: string;
  paymentMethod: string;
  pincode: string;
  trackingStep: number;
  notifications: { sms: boolean; email: boolean; whatsapp: boolean };
  items: ShopCartItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
};

export type ShopperProfile = {
  name: string;
  phone: string;
  email: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  photoURL?: string;
};

export type ShopReview = { rating: number; note: string; photoName: string; orderId: string; createdAt: string };
export type ShopReturnRequest = { id: string; orderId: string; note: string; photoName: string; createdAt: string; status: string };
export type SubscriptionPreference = { productId: string; packSize: string; frequencyDays: number; email: string; active: boolean };

type StoredShopState = {
  items: ShopCartItem[];
  coupon: string;
  couponDiscount: number;
  order: ShopOrder | null;
  orders: ShopOrder[];
  review: ShopReview | null;
  reviews: ShopReview[];
  servicePin: string;
  wishlist: string[];
  profile: ShopperProfile;
  subscription: SubscriptionPreference | null;
  recipeEmailOptIn: boolean;
  returnRequests: ShopReturnRequest[];
  isAuthenticated: boolean;
};

type ShopContextValue = {
  items: ShopCartItem[];
  products: PantryProduct[];
  getProduct: (id: string) => PantryProduct | undefined;
  itemCount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon: string;
  order: ShopOrder | null;
  orders: ShopOrder[];
  review: ShopReview | null;
  reviews: ShopReview[];
  servicePin: string;
  wishlist: string[];
  profile: ShopperProfile;
  subscription: SubscriptionPreference | null;
  recipeEmailOptIn: boolean;
  returnRequests: ShopReturnRequest[];
  hydrated: boolean;
  isAuthenticated: boolean;
  loginModalOpen: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
  login: (credentials: { identifier: string; name?: string; photoURL?: string }) => void;
  logout: () => void;
  addToCart: (productId: string, packSize: string, quantity?: number) => void;
  setQuantity: (productId: string, packSize: string, quantity: number) => void;
  removeFromCart: (productId: string, packSize: string) => void;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  clearCoupon: () => void;
  placeOrder: (details: Omit<ShopOrder, "id" | "placedAt" | "trackingStep" | "items" | "subtotal" | "discount" | "shipping" | "total">) => ShopOrder | null;
  saveReview: (rating: number, note: string, photoName?: string, orderId?: string) => void;
  saveProfile: (profile: ShopperProfile) => void;
  saveServicePin: (pin: string) => void;
  toggleWishlist: (productId: string) => void;
  advanceTracking: (orderId: string) => void;
  createReturnRequest: (note: string, photoName: string, orderId?: string) => void;
  saveSubscription: (preference: SubscriptionPreference | null) => void;
  setRecipeEmailOptIn: (enabled: boolean) => void;
  getProductRating: (productName: string) => { average: number; count: number };
  refreshFromStorage: () => void;
};

const STORAGE_KEY = "ammas-recipes-shop-v1";
const FREE_DELIVERY_MINIMUM = 499;
const EMPTY_PROFILE: ShopperProfile = { name: "", phone: "", email: "", address: "", landmark: "", city: "", state: "", pincode: "" };
const DEFAULT_STATE: StoredShopState = {
  items: [], coupon: "", couponDiscount: 0, order: null, orders: [], review: null, reviews: [], servicePin: "", wishlist: [],
  profile: EMPTY_PROFILE, subscription: null, recipeEmailOptIn: false, returnRequests: [],
  isAuthenticated: false,
};
const ShopContext = createContext<ShopContextValue | null>(null);

function readState(): StoredShopState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_STATE;
    const parsed = JSON.parse(saved) as Partial<StoredShopState>;
    const normalizeOrder = (savedOrder: ShopOrder): ShopOrder => ({
      ...savedOrder,
      landmark: savedOrder.landmark ?? "",
      city: savedOrder.city ?? "",
      state: savedOrder.state ?? "",
      pincode: savedOrder.pincode ?? "",
      trackingStep: Number.isFinite(savedOrder.trackingStep) ? savedOrder.trackingStep : 0,
      notifications: {
        sms: savedOrder.notifications?.sms ?? true,
        email: savedOrder.notifications?.email ?? true,
        whatsapp: savedOrder.notifications?.whatsapp ?? false,
      },
    });
    const rawOrders = Array.isArray(parsed.orders) ? parsed.orders : parsed.order ? [parsed.order] : [];
    const orders = rawOrders.map(normalizeOrder);
    const order = parsed.order ? normalizeOrder(parsed.order) : orders[0] ?? null;
    const reviews = Array.isArray(parsed.reviews) ? parsed.reviews : parsed.review ? [parsed.review] : [];
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      coupon: typeof parsed.coupon === "string" ? parsed.coupon : "",
      couponDiscount: typeof parsed.couponDiscount === "number" ? parsed.couponDiscount : 0,
      order,
      orders,
      review: parsed.review ? { ...parsed.review, photoName: parsed.review.photoName ?? "", orderId: parsed.review.orderId ?? order?.id ?? "", createdAt: parsed.review.createdAt ?? new Date().toISOString() } : reviews[0] ?? null,
      reviews: reviews.map((savedReview) => ({ ...savedReview, photoName: savedReview.photoName ?? "", orderId: savedReview.orderId ?? order?.id ?? "", createdAt: savedReview.createdAt ?? new Date().toISOString() })),
      servicePin: typeof parsed.servicePin === "string" ? parsed.servicePin : "",
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      profile: {
        ...EMPTY_PROFILE,
        name: order?.customerName ?? "",
        phone: order?.phone ?? "",
        email: order?.email ?? "",
        address: order?.address ?? "",
        landmark: order?.landmark ?? "",
        city: order?.city ?? "",
        state: order?.state ?? "",
        pincode: order?.pincode ?? "",
        ...(parsed.profile ?? {}),
      },
      subscription: parsed.subscription ?? null,
      recipeEmailOptIn: Boolean(parsed.recipeEmailOptIn),
      returnRequests: Array.isArray(parsed.returnRequests) ? parsed.returnRequests : [],
      isAuthenticated: Boolean(parsed.isAuthenticated),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredShopState>(() => ({ ...DEFAULT_STATE, couponDiscount: 0 }));
  const [products, setProducts] = useState<PantryProduct[]>(initialProducts);
  const [productRatings, setProductRatings] = useState<Record<string, { average: number; count: number }>>({});
  const [hydrated, setHydrated] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const pendingActionRef = useRef<
    | { type: "cart"; productId: string; packSize: string; quantity: number }
    | { type: "wishlist"; productId: string }
    | null
  >(null);

  const getProduct = useCallback(
    (id: string) => products.find((p) => p.id === id) ?? productById(id),
    [products]
  );

  function priceForItem(item: ShopCartItem) {
    const product = getProduct(item.productId);
    return product?.packSizes.find((pack) => pack.label === item.packSize)?.price ?? product?.price ?? 0;
  }

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const loaded = readState();
      setState({ ...loaded, couponDiscount: loaded.couponDiscount ?? 0 });
      try {
        const cachedRatings = window.sessionStorage.getItem("ammas-product-ratings-v1");
        if (cachedRatings) {
          const parsed = JSON.parse(cachedRatings) as Record<string, { average: number; count: number }>;
          if (parsed && typeof parsed === "object") setProductRatings(parsed);
        }
      } catch {}
      setHydrated(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  // Fetch live products from CMS (Firebase / local store)
  useEffect(() => {
    fetch("/api/admin/products")
      .then((r) => r.json())
      .then((data: { products?: DbProduct[] }) => {
        if (Array.isArray(data.products) && data.products.length > 0) {
          const mapped: PantryProduct[] = data.products
            .filter((p) => p.in_stock !== false)
            .map((p) => {
              const gallery = Array.from(
                new Set(
                  [
                    p.image,
                    ...(Array.isArray(p.images) ? p.images : []),
                    p.secondaryImage,
                  ].filter((u): u is string => Boolean(u && u.trim()))
                )
              );
              const primaryImg = gallery[0] || "/shop/delivery-parcel.jpg";
              const secondaryImg = gallery[1] || primaryImg;
              return {
                id: p.id,
                name: p.name,
                shortName: p.shortName || p.name,
                description: p.description,
                image: primaryImg,
                secondaryImage: secondaryImg,
                images: gallery.length > 0 ? gallery : [primaryImg],
                imageAlt: p.name,
                category: p.category,
                label: p.badge || p.tagline || "Small-batch roast",
                price: p.price,
                packSizes:
                  Array.isArray(p.packSizes) && p.packSizes.length > 0
                    ? p.packSizes.map((ps) => ({
                        label: ps.label,
                        grams: ps.grams ?? 500,
                        price: ps.price,
                      }))
                    : [{ label: "500 g", grams: 500, price: p.price }],
                origin: p.origin || "Coastal Karnataka — small-batch roast",
                ingredients: p.ingredients || "Sun-dried whole spices",
                ammaTip: p.ammaTip || "Add a spoonful towards the end of cooking for fresh aroma.",
                pairsWith: Array.isArray(p.pairsWith) ? p.pairsWith : [],
              };
            });
          setProducts(mapped);
        }
      })
      .catch(() => {});

    fetch("/api/reviews")
      .then((r) => (r.ok ? r.json() : { reviews: [] }))
      .then((data: { reviews?: Array<{ product_name?: string; rating?: number }> }) => {
        if (!Array.isArray(data.reviews)) return;
        const grouped: Record<string, { sum: number; count: number }> = {};
        for (const rev of data.reviews) {
          const key = (rev.product_name ?? "").trim().toLowerCase();
          if (!key) continue;
          if (!grouped[key]) grouped[key] = { sum: 0, count: 0 };
          grouped[key].sum += Number(rev.rating) || 5;
          grouped[key].count += 1;
        }
        const computed: Record<string, { average: number; count: number }> = {};
        for (const [key, entry] of Object.entries(grouped)) {
          computed[key] = {
            average: Number((entry.sum / entry.count).toFixed(1)),
            count: entry.count,
          };
        }
        setProductRatings(computed);
        try {
          window.sessionStorage.setItem("ammas-product-ratings-v1", JSON.stringify(computed));
        } catch {}
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((user) => {
      if (!user) return;
      setState((current) => ({
        ...current,
        isAuthenticated: true,
        profile: {
          ...current.profile,
          email: user.email || current.profile.email,
          name: user.displayName || current.profile.name || (user.email ? user.email.split("@")[0] : "Pantry Friend"),
          phone: user.phoneNumber || current.profile.phone,
          photoURL: user.photoURL || current.profile.photoURL || "",
        },
      }));
    });
    return () => unsubscribe();
  }, []);

  const subtotal = state.items.reduce((sum, item) => sum + priceForItem(item) * item.quantity, 0);
  const discount = state.coupon
    ? state.couponDiscount > 0
      ? Math.min(subtotal, state.couponDiscount)
      : state.coupon === "AMMA10"
        ? Math.round(subtotal * 0.1)
        : 0
    : 0;
  const shipping = subtotal === 0 || subtotal - discount >= FREE_DELIVERY_MINIMUM ? 0 : 35;
  const total = Math.max(0, subtotal - discount) + shipping;
  const itemCount = state.items.reduce((sum, item) => sum + item.quantity, 0);
  const items = state.items;

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem("ammas-cart-count", String(itemCount));
    window.dispatchEvent(new CustomEvent("ammas-cart-sync", { detail: { count: itemCount } }));
    window.dispatchEvent(new CustomEvent("ammas-wishlist-sync", { detail: { count: state.wishlist.length } }));
    window.dispatchEvent(
      new CustomEvent("ammas-profile-sync", {
        detail: {
          isAuthenticated: state.isAuthenticated,
          name: state.profile.name,
          email: state.profile.email,
          phone: state.profile.phone,
          photoURL: state.profile.photoURL || "",
        },
      })
    );
  }, [hydrated, state, itemCount]);

  const applyPendingAction = useCallback((current: StoredShopState): StoredShopState => {
    const pending = pendingActionRef.current;
    if (!pending) return current;
    pendingActionRef.current = null;
    if (pending.type === "cart") {
      const existing = current.items.find(
        (item) => item.productId === pending.productId && item.packSize === pending.packSize
      );
      const nextItems = existing
        ? current.items.map((item) =>
            item.productId === pending.productId && item.packSize === pending.packSize
              ? { ...item, quantity: item.quantity + pending.quantity }
              : item
          )
        : [...current.items, { productId: pending.productId, packSize: pending.packSize, quantity: pending.quantity }];
      return { ...current, items: nextItems };
    }
    if (pending.type === "wishlist") {
      const nextWishlist = current.wishlist.includes(pending.productId)
        ? current.wishlist
        : [...current.wishlist, pending.productId];
      return { ...current, wishlist: nextWishlist };
    }
    return current;
  }, []);

  const addToCart = useCallback(
    (productId: string, packSize: string, quantity = 1) => {
      if (!state.isAuthenticated) {
        pendingActionRef.current = { type: "cart", productId, packSize, quantity };
        setLoginModalOpen(true);
        return;
      }
      setState((current) => {
        const existing = current.items.find((item) => item.productId === productId && item.packSize === packSize);
        const items = existing
          ? current.items.map((item) =>
              item.productId === productId && item.packSize === packSize
                ? { ...item, quantity: item.quantity + quantity }
                : item,
            )
          : [...current.items, { productId, packSize, quantity }];
        return { ...current, items };
      });
    },
    [state.isAuthenticated]
  );

  const setQuantity = useCallback((productId: string, packSize: string, quantity: number) => {
    setState((current) => ({
      ...current,
      items: quantity < 1
        ? current.items.filter((item) => !(item.productId === productId && item.packSize === packSize))
        : current.items.map((item) =>
            item.productId === productId && item.packSize === packSize ? { ...item, quantity } : item,
          ),
    }));
  }, []);

  const removeFromCart = useCallback((productId: string, packSize: string) => {
    setState((current) => ({
      ...current,
      items: current.items.filter((item) => !(item.productId === productId && item.packSize === packSize)),
    }));
  }, []);

  const applyCoupon = useCallback(async (code: string): Promise<{ ok: boolean; message: string }> => {
    const clean = code.trim().toUpperCase();
    if (!clean) return { ok: false, message: "Enter a promo code." };
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: clean, subtotal }),
      });
      const data = (await res.json()) as { valid?: boolean; discount?: number; message?: string };
      if (res.ok && data.valid) {
        setState((current) => ({ ...current, coupon: clean, couponDiscount: Number(data.discount || 0) }));
        return { ok: true, message: data.message || `${clean} applied!` };
      }
      return { ok: false, message: data.message || "That code didn’t work just yet." };
    } catch {
      if (clean === "AMMA10") {
        setState((current) => ({ ...current, coupon: "AMMA10", couponDiscount: Math.round(subtotal * 0.1) }));
        return { ok: true, message: "AMMA10 applied — 10% off!" };
      }
      return { ok: false, message: "Could not verify code right now." };
    }
  }, [subtotal]);

  const clearCoupon = useCallback(() => {
    setState((current) => ({ ...current, coupon: "", couponDiscount: 0 }));
  }, []);

  const placeOrder = useCallback((details: Omit<ShopOrder, "id" | "placedAt" | "trackingStep" | "items" | "subtotal" | "discount" | "shipping" | "total">) => {
    if (items.length === 0) return null;
    const appliedCode = state.coupon;
    const created: ShopOrder = {
      ...details,
      id: "AM" + Date.now().toString().slice(-8),
      placedAt: new Date().toISOString(),
      trackingStep: 1,
      items,
      subtotal,
      discount,
      shipping,
      total,
    };

    // Persist order to Firebase / CMS backend
    fetch("/api/admin/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: created.id,
        placed_at: created.placedAt,
        customer_name: created.customerName,
        phone: created.phone,
        email: created.email,
        address: created.address,
        landmark: created.landmark,
        city: created.city,
        state: created.state,
        pincode: created.pincode,
        delivery_slot: created.deliverySlot,
        payment_method: created.paymentMethod,
        coupon_code: appliedCode || undefined,
        tracking_step: 1,
        tracking_status: "Order Placed",
        subtotal: created.subtotal,
        discount: created.discount,
        shipping: created.shipping,
        total: created.total,
        items: created.items.map((it) => {
          const prod = getProduct(it.productId);
          return {
            ...it,
            productName: prod?.name || it.productId,
            price: prod?.packSizes.find((p) => p.label === it.packSize)?.price ?? prod?.price ?? 0,
          };
        }),
        notifications: created.notifications,
      }),
    }).catch(() => {});

    setState((current) => ({
      ...current,
      items: [],
      coupon: "",
      couponDiscount: 0,
      order: created,
      orders: [created, ...current.orders],
      profile: { ...current.profile, name: created.customerName, phone: created.phone, email: created.email, address: created.address, landmark: created.landmark, city: created.city, state: created.state, pincode: created.pincode },
      servicePin: created.pincode,
      isAuthenticated: true,
    }));
    return created;
  }, [items, subtotal, discount, shipping, total, state.coupon, getProduct]);

  const openLoginModal = useCallback(() => setLoginModalOpen(true), []);
  const closeLoginModal = useCallback(() => setLoginModalOpen(false), []);

  const login = useCallback(({ identifier, name, photoURL }: { identifier: string; name?: string; photoURL?: string }) => {
    setState((current) => {
      const cleanId = identifier.trim();
      const isEmail = cleanId.includes("@");
      const cleanName = name?.trim();
      const derivedName = cleanName || current.profile.name || (isEmail ? cleanId.split("@")[0] : "Pantry Friend");
      const nextState: StoredShopState = {
        ...current,
        isAuthenticated: true,
        profile: {
          ...current.profile,
          email: isEmail ? cleanId : current.profile.email,
          phone: !isEmail ? cleanId : current.profile.phone,
          name: derivedName,
          photoURL: photoURL !== undefined ? photoURL : current.profile.photoURL,
        },
      };
      return applyPendingAction(nextState);
    });
    setLoginModalOpen(false);
  }, [applyPendingAction]);

  const logout = useCallback(() => {
    signOutFirebase().catch(() => {});
    setState((current) => ({
      ...current,
      isAuthenticated: false,
    }));
  }, []);

  const saveReview = useCallback((rating: number, note: string, photoName = "", orderId?: string) => {
    setState((current) => {
      const savedReview = { rating, note, photoName, orderId: orderId ?? current.order?.id ?? "", createdAt: new Date().toISOString() };
      return { ...current, review: savedReview, reviews: [savedReview, ...current.reviews.filter((entry) => entry.orderId !== savedReview.orderId)] };
    });
  }, []);

  const saveProfile = useCallback((profile: ShopperProfile) => {
    setState((current) => ({ ...current, profile }));
  }, []);

  const saveServicePin = useCallback((pin: string) => {
    setState((current) => ({ ...current, servicePin: pin }));
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    setState((current) => ({
      ...current,
      wishlist: current.wishlist.includes(productId)
        ? current.wishlist.filter((id) => id !== productId)
        : [...current.wishlist, productId],
    }));
  }, []);

  const advanceTracking = useCallback((orderId: string) => {
    const advance = (existing: ShopOrder) => existing.id === orderId ? { ...existing, trackingStep: Math.min(4, existing.trackingStep + 1) } : existing;
    setState((current) => ({ ...current, order: current.order ? advance(current.order) : null, orders: current.orders.map(advance) }));
  }, []);

  const createReturnRequest = useCallback((note: string, photoName: string, orderId?: string) => {
    setState((current) => ({
      ...current,
      returnRequests: [{ id: "RR" + Date.now().toString().slice(-6), orderId: orderId ?? current.order?.id ?? "", note, photoName, createdAt: new Date().toISOString(), status: "Received in this preview" }, ...current.returnRequests],
    }));
  }, []);

  const saveSubscription = useCallback((subscription: SubscriptionPreference | null) => {
    setState((current) => ({ ...current, subscription }));
  }, []);

  const setRecipeEmailOptIn = useCallback((enabled: boolean) => {
    setState((current) => ({ ...current, recipeEmailOptIn: enabled }));
  }, []);

  const refreshFromStorage = useCallback(() => {
    const loaded = readState();
    setState({ ...loaded, couponDiscount: loaded.couponDiscount ?? 0 });
  }, []);

  const getProductRating = useCallback(
    (productName: string) => productRatings[productName.trim().toLowerCase()] ?? { average: 0, count: 0 },
    [productRatings]
  );

  const value = useMemo(
    () => ({
      items: state.items,
      products,
      getProduct,
      itemCount,
      subtotal,
      discount,
      shipping,
      total,
      coupon: state.coupon,
      order: state.order,
      orders: state.orders,
      review: state.review,
      reviews: state.reviews,
      servicePin: state.servicePin,
      wishlist: state.wishlist,
      profile: state.profile,
      subscription: state.subscription,
      recipeEmailOptIn: state.recipeEmailOptIn,
      returnRequests: state.returnRequests,
      hydrated,
      isAuthenticated: state.isAuthenticated,
      loginModalOpen,
      openLoginModal,
      closeLoginModal,
      login,
      logout,
      addToCart,
      setQuantity,
      removeFromCart,
      applyCoupon,
      clearCoupon,
      placeOrder,
      saveReview,
      saveProfile,
      saveServicePin,
      toggleWishlist,
      advanceTracking,
      createReturnRequest,
      saveSubscription,
      setRecipeEmailOptIn,
      getProductRating,
      refreshFromStorage,
    }),
    [state, products, getProduct, itemCount, subtotal, discount, shipping, total, hydrated, loginModalOpen, openLoginModal, closeLoginModal, login, logout, addToCart, setQuantity, removeFromCart, applyCoupon, clearCoupon, placeOrder, saveReview, saveProfile, saveServicePin, toggleWishlist, advanceTracking, createReturnRequest, saveSubscription, setRecipeEmailOptIn, getProductRating, refreshFromStorage],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error("useShop must be used inside ShopProvider.");
  return context;
}
