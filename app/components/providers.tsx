"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type SiteContextValue = {
  favorites: string[];
  toggleFavorite: (slug: string) => void;
  cartCount: number;
  wishlistCount: number;
  addToCart: () => void;
  ready: boolean;
};

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProviders({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    window.queueMicrotask(() => {
      if (!active) return;
      let storedFavorites: string[] = [];
      let storedCart = 0;
      let storedWishlist = 0;
      try {
        const saved = window.localStorage.getItem("ammas-favorite-recipes");
        const shopRaw = window.localStorage.getItem("ammas-recipes-shop-v1");
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.every((item): item is string => typeof item === "string")) storedFavorites = parsed;
        }
        if (shopRaw) {
          const shopParsed = JSON.parse(shopRaw) as { items?: { quantity?: number }[]; wishlist?: string[] };
          if (Array.isArray(shopParsed?.items)) {
            storedCart = shopParsed.items.reduce((sum, item) => sum + (Number(item?.quantity) || 0), 0);
          }
          if (Array.isArray(shopParsed?.wishlist)) {
            storedWishlist = shopParsed.wishlist.length;
          }
        } else {
          const basket = Number(window.localStorage.getItem("ammas-cart-count") ?? 0);
          if (Number.isFinite(basket) && basket > 0) storedCart = basket;
        }
      } catch {
        storedFavorites = [];
        storedCart = 0;
        storedWishlist = 0;
      }
      setFavorites(storedFavorites);
      setCartCount(storedCart);
      setWishlistCount(storedWishlist);
      setReady(true);
    });
    return () => { active = false; };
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
    window.addEventListener("ammas-cart-sync", handleCartSync);
    window.addEventListener("ammas-wishlist-sync", handleWishlistSync);
    return () => {
      window.removeEventListener("ammas-cart-sync", handleCartSync);
      window.removeEventListener("ammas-wishlist-sync", handleWishlistSync);
    };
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
      addToCart: () => setCartCount((count) => count + 1),
      ready,
    }),
    [favorites, cartCount, wishlistCount, ready],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const context = useContext(SiteContext);
  if (!context) throw new Error("useSite must be used inside SiteProviders");
  return context;
}
