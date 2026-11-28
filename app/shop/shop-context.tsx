"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { productById } from "./data";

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
};

export type ShopReview = { rating: number; note: string; photoName: string; orderId: string; createdAt: string };
export type ShopReturnRequest = { id: string; orderId: string; note: string; photoName: string; createdAt: string; status: string };
export type SubscriptionPreference = { productId: string; packSize: string; frequencyDays: number; email: string; active: boolean };

type StoredShopState = {
  items: ShopCartItem[];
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
  isAuthenticated: boolean;
};

type ShopContextValue = {
  items: ShopCartItem[];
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
  login: (credentials: { identifier: string; name?: string }) => void;
  logout: () => void;
  addToCart: (productId: string, packSize: string, quantity?: number) => void;
  setQuantity: (productId: string, packSize: string, quantity: number) => void;
  removeFromCart: (productId: string, packSize: string) => void;
  applyCoupon: (code: string) => boolean;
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
};

const STORAGE_KEY = "ammas-recipes-shop-v1";
const FREE_DELIVERY_MINIMUM = 499;
const EMPTY_PROFILE: ShopperProfile = { name: "", phone: "", email: "", address: "", landmark: "", city: "", state: "", pincode: "" };
const DEFAULT_STATE: StoredShopState = {
  items: [], coupon: "", order: null, orders: [], review: null, reviews: [], servicePin: "", wishlist: [],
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

function priceForItem(item: ShopCartItem) {
  const product = productById(item.productId);
  return product?.packSizes.find((pack) => pack.label === item.packSize)?.price ?? 0;
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredShopState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setState(readState());
      setHydrated(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [hydrated, state]);

  // Sync live tracking step & status from server/database
  useEffect(() => {
    if (!hydrated) return;
    const fetchLatestOrders = () => {
      fetch("/api/admin/orders")
        .then((r) => r.json())
        .then((data) => {
          if (data.success && Array.isArray(data.orders)) {
            setState((curr) => {
              let changed = false;
              const merged = curr.orders.map((local) => {
                const remote = data.orders.find((s: any) => s.id === local.id);
                if (remote && remote.tracking_step !== local.trackingStep) {
                  changed = true;
                  return { ...local, trackingStep: remote.tracking_step };
                }
                return local;
              });
              if (!changed) return curr;
              return {
                ...curr,
                orders: merged,
                order: curr.order
                  ? merged.find((o) => o.id === curr.order?.id) || curr.order
                  : merged[0] || null,
              };
            });
          }
        })
        .catch(() => {});
    };

    fetchLatestOrders();
    const interval = setInterval(fetchLatestOrders, 5000);
    return () => clearInterval(interval);
  }, [hydrated]);

  const subtotal = state.items.reduce((sum, item) => sum + priceForItem(item) * item.quantity, 0);
  const discount = state.coupon === "AMMA10" ? Math.round(subtotal * 0.1) : 0;
  const shipping = subtotal === 0 || subtotal - discount >= FREE_DELIVERY_MINIMUM ? 0 : 35;
  const total = Math.max(0, subtotal - discount) + shipping;
  const itemCount = state.items.reduce((sum, item) => sum + item.quantity, 0);
  const items = state.items;

  const addToCart = useCallback((productId: string, packSize: string, quantity = 1) => {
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
  }, []);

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

  const applyCoupon = useCallback((code: string) => {
    if (code.trim().toUpperCase() !== "AMMA10") return false;
    setState((current) => ({ ...current, coupon: "AMMA10" }));
    return true;
  }, []);

  const clearCoupon = useCallback(() => {
    setState((current) => ({ ...current, coupon: "" }));
  }, []);

  const placeOrder = useCallback((details: Omit<ShopOrder, "id" | "placedAt" | "trackingStep" | "items" | "subtotal" | "discount" | "shipping" | "total">) => {
    if (items.length === 0) return null;
    const created: ShopOrder = {
      ...details,
      id: "AM" + Date.now().toString().slice(-8),
      placedAt: new Date().toISOString(),
      trackingStep: 0,
      items,
      subtotal,
      discount,
      shipping,
      total,
    };
    setState((current) => ({
      ...current,
      items: [],
      coupon: "",
      order: created,
      orders: [created, ...current.orders],
      profile: { ...current.profile, name: created.customerName, phone: created.phone, email: created.email, address: created.address, landmark: created.landmark, city: created.city, state: created.state, pincode: created.pincode },
      servicePin: created.pincode,
      isAuthenticated: true,
    }));
    return created;
  }, [items, subtotal, discount, shipping, total]);

  const openLoginModal = useCallback(() => setLoginModalOpen(true), []);
  const closeLoginModal = useCallback(() => setLoginModalOpen(false), []);

  const login = useCallback(({ identifier, name }: { identifier: string; name?: string }) => {
    setState((current) => {
      const cleanId = identifier.trim();
      const isEmail = cleanId.includes("@");
      const cleanName = name?.trim();
      const derivedName = cleanName || current.profile.name || (isEmail ? cleanId.split("@")[0] : "Pantry Friend");
      return {
        ...current,
        isAuthenticated: true,
        profile: {
          ...current.profile,
          email: isEmail ? cleanId : current.profile.email,
          phone: !isEmail ? cleanId : current.profile.phone,
          name: derivedName,
        },
      };
    });
    setLoginModalOpen(false);
  }, []);

  const logout = useCallback(() => {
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
    setState((current) => ({ ...current, wishlist: current.wishlist.includes(productId) ? current.wishlist.filter((id) => id !== productId) : [...current.wishlist, productId] }));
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

  const value = useMemo(
    () => ({
      items: state.items,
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
    }),
    [state, itemCount, subtotal, discount, shipping, total, hydrated, loginModalOpen, openLoginModal, closeLoginModal, login, logout, addToCart, setQuantity, removeFromCart, applyCoupon, clearCoupon, placeOrder, saveReview, saveProfile, saveServicePin, toggleWishlist, advanceTracking, createReturnRequest, saveSubscription, setRecipeEmailOptIn],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error("useShop must be used inside ShopProvider.");
  return context;
}
