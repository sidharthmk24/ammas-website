"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { products as fallbackProducts, type PantryProduct } from "../shop/data";
import { Icon } from "./site-icons";
import { useSite } from "./providers";
import { openCartOrNavigate } from "./cart-drawer";
import { ShopProvider } from "../shop/shop-context";
import { LoginModal } from "../shop/components";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop/all" },
  // { label: "Reciepies", href: "/categories" },
  { label: "Our Story", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [catalogProducts, setCatalogProducts] = useState<PantryProduct[]>(fallbackProducts);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const accountWrapRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount, wishlistCount, account, signOutAccount } = useSite();

  const isCatalogPage =
    pathname === "/shop/all" || pathname.startsWith("/collections") || pathname.startsWith("/categories");

  useEffect(() => {
    if (!searchOpen) return;
    searchInputRef.current?.focus();
    fetch("/api/admin/products")
      .then((r) => r.json())
      .then((data: { products?: PantryProduct[] }) => {
        if (Array.isArray(data.products) && data.products.length > 0) {
          setCatalogProducts(data.products);
        }
      })
      .catch(() => {});
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    function handleOutside(event: MouseEvent) {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    }
    function handleEsc(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [searchOpen]);

  useEffect(() => {
    if (!accountOpen) return;
    function handleOutside(event: MouseEvent) {
      if (accountWrapRef.current && !accountWrapRef.current.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    }
    function handleEsc(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [accountOpen]);

  function updateSearch(nextValue: string) {
    setSearchTerm(nextValue);
    window.dispatchEvent(new CustomEvent("ammas-header-search", { detail: { query: nextValue } }));
  }

  const matchedProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    return catalogProducts
      .filter((p) =>
        `${p.name} ${p.shortName || ""} ${p.category || ""} ${p.description || ""}`.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [catalogProducts, searchTerm]);

  const isCurrent = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <header className={`site-header ${pathname === "/" ? "site-header-home" : ""}`}>
      <div className="site-header-inner">
        <Link className="brand-mark" href="/" aria-label="Amma’s Recipes home">
          <Image src="/figma/a278e.svg" alt="Amma’s Recipes" width={116} height={79} priority />
        </Link>

        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <Link
              key={item.href}
              className={isCurrent(item.href) ? "nav-active" : ""}
              href={item.href}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <div ref={searchWrapRef} className={`header-search-wrap ${searchOpen ? "header-search-open" : ""}`}>
            <button
              type="button"
              className="header-icon"
              aria-label="Search products"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((open) => !open)}
            >
              <Icon name="search" />
            </button>
            <div className="header-search-field">
              <input
                ref={searchInputRef}
                type="search"
                value={searchTerm}
                onChange={(e) => updateSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !isCatalogPage && searchTerm.trim()) {
                    setSearchOpen(false);
                    router.push(`/shop/all?q=${encodeURIComponent(searchTerm.trim())}`);
                  }
                }}
                placeholder="Search spices, blends…"
                aria-label="Search products"
              />
              {searchTerm && (
                <button
                  type="button"
                  className="header-search-clear"
                  aria-label="Clear search"
                  onClick={() => updateSearch("")}
                >
                  ×
                </button>
              )}
            </div>
            {searchOpen && !isCatalogPage && searchTerm.trim().length > 0 && (
              <div className="header-search-results" role="listbox" aria-label="Matching products">
                {matchedProducts.length > 0 ? (
                  matchedProducts.map((item) => (
                    <Link
                      key={item.id}
                      href={`/products/${item.id}`}
                      className="header-search-item"
                      onClick={() => setSearchOpen(false)}
                    >
                      <img src={item.image || "/shop/delivery-parcel.jpg"} alt="" />
                      <span>
                        <strong>{item.name}</strong>
                        <small>₹{item.price}</small>
                      </span>
                    </Link>
                  ))
                ) : (
                  <div className="header-search-empty">No products match “{searchTerm}”.</div>
                )}
              </div>
            )}
          </div>
          <Link className="header-icon favorites-link" href="/favorites" aria-label={`Favorites, ${wishlistCount} items`}>
            <Icon name="heart" />
            {wishlistCount > 0 && <span className="cart-count">{wishlistCount}</span>}
          </Link>
          <Link
            className="header-icon cart-link"
            href="/cart"
            aria-label={`Shopping bag, ${cartCount} items`}
            onClick={(e) => {
              if (window.innerWidth >= 768) {
                e.preventDefault();
                openCartOrNavigate((href) => router.push(href));
              }
            }}
          >
            <Icon name="cart" />
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </Link>
          <div ref={accountWrapRef} className="header-account-wrap">
            <button
              type="button"
              className="header-icon header-account-btn"
              aria-label={account.isAuthenticated ? `Account menu for ${account.name || "user"}` : "Account and sign in"}
              aria-expanded={accountOpen}
              onClick={() => setAccountOpen((open) => !open)}
            >
              {account.isAuthenticated && account.photoURL ? (
                <img
                  src={account.photoURL}
                  alt={account.name || "Profile"}
                  className="header-avatar-img"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Icon name="user" />
              )}
              {account.isAuthenticated && <span className="header-account-dot" aria-hidden="true" />}
            </button>

            {accountOpen && (
              <div className="header-account-dropdown" role="dialog" aria-label="Account details">
                {account.isAuthenticated ? (
                  <>
                    <div className="header-account-summary">
                      {account.photoURL ? (
                        <img
                          src={account.photoURL}
                          alt={account.name || "Profile"}
                          className="header-account-avatar-lg"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="header-account-initial" aria-hidden="true">
                          {(account.name || account.email || "A").trim().charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div>
                        <strong>{account.name || "Pantry Friend"}</strong>
                        <small>{account.email || account.phone || "Signed in"}</small>
                      </div>
                    </div>
                    <div className="header-account-links">
                      <Link href="/account" onClick={() => setAccountOpen(false)}>
                        My Account &amp; Orders
                      </Link>
                      <Link href="/favorites" onClick={() => setAccountOpen(false)}>
                        Saved Favourites ({wishlistCount})
                      </Link>
                    </div>
                    <button
                      type="button"
                      className="header-account-signout"
                      onClick={() => {
                        signOutAccount();
                        setAccountOpen(false);
                      }}
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <div className="header-account-guest">
                    <strong>Welcome to Amma’s Recipes</strong>
                    <p>Sign in to view your orders, saved favourites, and profile details.</p>
                    <button
                      type="button"
                      className="header-account-signin-link"
                      onClick={() => {
                        setAccountOpen(false);
                        setLoginModalOpen(true);
                      }}
                    >
                      Sign in / Create account →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation">
          {navigation.map((item) => (
            <Link
              key={item.href}
              className={isCurrent(item.href) ? "nav-active" : ""}
              href={item.href}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/favorites" onClick={() => setMenuOpen(false)}>
            Favorites ({wishlistCount})
          </Link>
          <Link href="/cart" onClick={() => setMenuOpen(false)}>
            Shopping Bag ({cartCount})
          </Link>
          {account.isAuthenticated ? (
            <Link href="/account" onClick={() => setMenuOpen(false)}>
              {`Account (${account.name || "Signed in"})`}
            </Link>
          ) : (
            <button
              type="button"
              className="mobile-nav-signin"
              onClick={() => {
                setMenuOpen(false);
                setLoginModalOpen(true);
              }}
            >
              Sign in / Create account
            </button>
          )}
        </nav>
      )}
      {loginModalOpen && !account.isAuthenticated && (
        <ShopProvider>
          <LoginModal open={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
        </ShopProvider>
      )}
    </header>
  );
}
