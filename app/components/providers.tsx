"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { signOutFirebase, subscribeToAuth } from "../lib/firebase-client";

export type SiteAccount = {
  isAuthenticated: boolean;
  name: string;
  email: string;
  phone: string;
  photoURL: string;
};

const EMPTY_ACCOUNT: SiteAccount = {
  isAuthenticated: false,
  name: "",
  email: "",
  phone: "",
  photoURL: "",
};

type SiteContextValue = {
  favorites: string[];
  toggleFavorite: (slug: string) => void;
  cartCount: number;
  wishlistCount: number;
  account: SiteAccount;
  signOutAccount: () => void;
  addToCart: () => void;
  ready: boolean;
};

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProviders({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [account, setAccount] = useState<SiteAccount>(EMPTY_ACCOUNT);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    window.queueMicrotask(() => {
      if (!active) return;
      let storedFavorites: string[] = [];
      let storedCart = 0;
      let storedWishlist = 0;
      let storedAccount: SiteAccount = EMPTY_ACCOUNT;
      try {
        const saved = window.localStorage.getItem("ammas-favorite-recipes");
        const shopRaw = window.localStorage.getItem("ammas-recipes-shop-v1");
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.every((item): item is string => typeof item === "string")) storedFavorites = parsed;
        }
        if (shopRaw) {
          const shopParsed = JSON.parse(shopRaw) as {
            items?: { quantity?: number }[];
            wishlist?: string[];
            isAuthenticated?: boolean;
            profile?: { name?: string; email?: string; phone?: string; photoURL?: string };
          };
          if (Array.isArray(shopParsed?.items)) {
            storedCart = shopParsed.items.reduce((sum, item) => sum + (Number(item?.quantity) || 0), 0);
          }
          if (Array.isArray(shopParsed?.wishlist)) {
            storedWishlist = shopParsed.wishlist.length;
          }
          if (shopParsed?.isAuthenticated) {
            storedAccount = {
              isAuthenticated: true,
              name: shopParsed.profile?.name || "",
              email: shopParsed.profile?.email || "",
              phone: shopParsed.profile?.phone || "",
              photoURL: shopParsed.profile?.photoURL || "",
            };
          }
        } else {
          const basket = Number(window.localStorage.getItem("ammas-cart-count") ?? 0);
          if (Number.isFinite(basket) && basket > 0) storedCart = basket;
        }
      } catch {
        storedFavorites = [];
        storedCart = 0;
        storedWishlist = 0;
        storedAccount = EMPTY_ACCOUNT;
      }
      setFavorites(storedFavorites);
      setCartCount(storedCart);
      setWishlistCount(storedWishlist);
      setAccount(storedAccount);
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((user) => {
      if (!user) return;
      let storedPhoto = "";
      try {
        const shopRaw = window.localStorage.getItem("ammas-recipes-shop-v1");
        if (shopRaw) {
          const parsed = JSON.parse(shopRaw) as { profile?: { photoURL?: string } };
          storedPhoto = parsed?.profile?.photoURL || "";
        }
      } catch {}
      setAccount((prev) => ({
        isAuthenticated: true,
        name: user.displayName || prev.name || (user.email ? user.email.split("@")[0] : "Pantry Friend"),
        email: user.email || prev.email,
        phone: user.phoneNumber || prev.phone,
        photoURL: user.photoURL || prev.photoURL || storedPhoto,
      }));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    function handleCartSync(event: Event) {
      const detail = (event as CustomEvent<{ count?: number }>).detail;
      if (typeof detail?.count === "number") {
        setCartCount(detail.count);
      }
    }
    function handleWishlistSync(event: Event) {
      const detail = (event as CustomEvent<{ count?: number }>).detail;
      if (typeof detail?.count === "number") {
        setWishlistCount(detail.count);
      }
    }
    function handleProfileSync(event: Event) {
      const detail = (event as CustomEvent<Partial<SiteAccount>>).detail;
      if (detail && typeof detail.isAuthenticated === "boolean") {
        setAccount({
          isAuthenticated: detail.isAuthenticated,
          name: detail.name || "",
          email: detail.email || "",
          phone: detail.phone || "",
          photoURL: detail.photoURL || "",
        });
      }
    }
    window.addEventListener("ammas-cart-sync", handleCartSync);
    window.addEventListener("ammas-wishlist-sync", handleWishlistSync);
    window.addEventListener("ammas-profile-sync", handleProfileSync);
    return () => {
      window.removeEventListener("ammas-cart-sync", handleCartSync);
      window.removeEventListener("ammas-wishlist-sync", handleWishlistSync);
      window.removeEventListener("ammas-profile-sync", handleProfileSync);
    };
  }, []);

  const signOutAccount = useCallback(() => {
    signOutFirebase().catch(() => {});
    try {
      const raw = window.localStorage.getItem("ammas-recipes-shop-v1");
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        parsed.isAuthenticated = false;
        window.localStorage.setItem("ammas-recipes-shop-v1", JSON.stringify(parsed));
      }
    } catch {}
    setAccount(EMPTY_ACCOUNT);
    window.dispatchEvent(new CustomEvent("ammas-profile-sync", { detail: EMPTY_ACCOUNT }));
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem("ammas-favorite-recipes", JSON.stringify(favorites));
  }, [favorites, ready]);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem("ammas-cart-count", String(cartCount));
  }, [cartCount, ready]);

  const value = useMemo<SiteContextValue>(
    () => ({
      favorites,
      toggleFavorite: (slug) =>
        setFavorites((current) =>
          current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug],
        ),
      cartCount,
      wishlistCount,
      account,
      signOutAccount,
      addToCart: () => setCartCount((count) => count + 1),
      ready,
    }),
    [favorites, cartCount, wishlistCount, account, signOutAccount, ready],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const context = useContext(SiteContext);
  if (!context) throw new Error("useSite must be used inside SiteProviders");
  return context;
}
