"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { SiteHeader } from "../components/site-header";
import { CartDrawer, openCartOrNavigate } from "../components/cart-drawer";
import { resizeProfilePhoto } from "../lib/profile-photo";
import { SiteFooter } from "../components/site-footer";
import {
  formatFirebaseAuthError,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from "@/app/lib/firebase-client";
import { Suspense, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { categories, formatPrice, productById, products, type PantryProduct } from "./data";
import { useShop } from "./shop-context";
import styles from "./shop.module.css";

function ShopIcon({ name }: { name: "search" | "bag" | "user" | "arrow" | "check" | "pin" | "heart" }) {
  const paths = {
    search: <><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 4.2 4.2" /></>,
    bag: <><path d="M5 8h14l1 12H4L5 8Z" /><path d="M9 8a3 3 0 0 1 6 0" /></>,
    user: <><circle cx="12" cy="8" r="3.4" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
    arrow: <><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.2" /></>,
    heart: <><path d="M20.5 8.7c0 4.1-8.5 10-8.5 10s-8.5-5.9-8.5-10A4.6 4.6 0 0 1 12 6.1a4.6 4.6 0 0 1 8.5 2.6Z" /></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

type AnimatedSelectOption = { value: string; label: string };

function AnimatedSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: AnimatedSelectOption[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const selectedOption = options[selectedIndex];
  const listId = `${id}-options`;

  useEffect(() => {
    if (!open) return;
    function closeWhenOutside(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeWhenOutside);
    return () => document.removeEventListener("pointerdown", closeWhenOutside);
  }, [open]);

  function choose(option: AnimatedSelectOption) {
    onChange(option.value);
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setActiveIndex(selectedIndex);
        setOpen(true);
      } else {
        const direction = event.key === "ArrowDown" ? 1 : -1;
        setActiveIndex((current) => (current + direction + options.length) % options.length);
      }
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setActiveIndex(event.key === "Home" ? 0 : options.length - 1);
      setOpen(true);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) choose(options[activeIndex] ?? options[selectedIndex]);
      else {
        setActiveIndex(selectedIndex);
        setOpen(true);
      }
    }
  }

  return (
    <div className={styles.animatedSelect} data-open={open ? "true" : undefined} ref={rootRef}>
      <button
        className={styles.animatedSelectTrigger}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
        onClick={() => {
          if (open) setOpen(false);
          else {
            setActiveIndex(selectedIndex);
            setOpen(true);
          }
        }}
        onKeyDown={handleKeyDown}
      >
        <span>{selectedOption?.label}</span>
        <svg className={styles.animatedSelectChevron} viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
      </button>
      <div className={styles.animatedSelectPanel} id={listId} role="listbox" aria-label={label} aria-hidden={!open}>
        {options.map((option, index) => (
          <div
            className={styles.animatedSelectOption}
            id={`${id}-option-${index}`}
            key={option.value}
            role="option"
            aria-selected={option.value === value}
            data-active={index === activeIndex ? "true" : undefined}
            style={{ "--option-index": index } as CSSProperties}
            onClick={() => choose(option)}
            onMouseEnter={() => setActiveIndex(index)}
          >
            <span>{option.label}</span>
            {option.value === value && <span className={styles.animatedSelectCheck} aria-hidden="true">✓</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

const subscribeToHydration = () => () => {};

export function ShopHeader({ homeHref }: { homeHref?: string }) {
  const shop = useShop();
  // The provider can restore browser data before this header's Suspense boundary hydrates.
  const ready = useSyncExternalStore(subscribeToHydration, () => shop.hydrated, () => false);
  const { openLoginModal, profile } = shop;
  const itemCount = ready ? shop.itemCount : 0;
  const wishlist = ready ? shop.wishlist : [];
  const isAuthenticated = ready && shop.isAuthenticated;
  const router = useRouter();
  const shopHomeHref = homeHref ?? "/";
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartBumping, setCartBumping] = useState(false);
  const prevCountRef = useRef(itemCount);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (itemCount > prevCountRef.current) {
      setCartBumping(true);
      const timer = window.setTimeout(() => setCartBumping(false), 500);
      prevCountRef.current = itemCount;
      return () => window.clearTimeout(timer);
    }
    prevCountRef.current = itemCount;
  }, [itemCount]);

  useEffect(() => {
    if (!searchExpanded) return;
    function handleClickOutside(event: MouseEvent | PointerEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
        if (!query.trim()) {
          setSearchExpanded(false);
        }
      }
    }
    document.addEventListener("pointerdown", handleClickOutside);
    return () => document.removeEventListener("pointerdown", handleClickOutside);
  }, [searchExpanded, query]);

  const suggestions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const matches = normalized
      ? products.filter((product) => `${product.name} ${product.shortName} ${product.category} ${product.ingredients}`.toLowerCase().includes(normalized))
      : products;
    return matches.slice(0, 4);
  }, [query]);

  function openSearch() {
    setSearchExpanded(true);
    setSearchOpen(true);
    window.setTimeout(() => searchInputRef.current?.focus(), 80);
  }

  function closeSearch() {
    setSearchExpanded(false);
    setSearchOpen(false);
    setQuery("");
  }

  function submitSearch(event?: React.SyntheticEvent) {
    if (event) event.preventDefault();
    const value = query.trim();
    router.push(value ? "/shop/all?q=" + encodeURIComponent(value) : "/shop/all");
    setMenuOpen(false);
    setSearchOpen(false);
    setSearchExpanded(false);
  }

  return (
    <>
      <div className={styles.announcement}>
        <span>Small-batch flavours, made with a pinch of love.</span>
        <span className={styles.announcementNote}>Free delivery on orders over ₹499</span>
      </div>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <button className={styles.menuButton} type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-label="Toggle shop menu">
            <span />
            <span />
            <span />
          </button>
          <Link className={styles.logo} href={shopHomeHref} aria-label="Amma’s Recipes shop home">
            <Image src="/figma/a278e.svg" alt="Amma’s Recipes" width={92} height={58} priority />
          </Link>
          <nav className={styles.nav} aria-label="Shop navigation">
            <Link href="/shop/all">Shop all</Link>
            <Link href="/collections/spice-powders">Spice powders</Link>
            <Link href="/collections/chutney-powders">Chutney powders</Link>
            {/* <Link href="/about">Our story</Link> */}
            {/* <Link href="/recipes">Recipes & stories</Link> */}
          </nav>

          <div className={styles.headerActions}>
            {/* Expandable Search Component */}
            <div
              className={`${styles.searchWrapper} ${searchExpanded ? styles.searchWrapperExpanded : ""}`}
              ref={searchContainerRef}
            >
              {!searchExpanded ? (
                <button
                  type="button"
                  className={styles.searchIconButton}
                  onClick={openSearch}
                  aria-label="Open search"
                  title="Search pantry & recipes"
                >
                  <ShopIcon name="search" />
                </button>
              ) : (
                <form className={styles.searchFormExpanded} onSubmit={submitSearch} role="search">
                  <span className={styles.searchFormIcon} aria-hidden="true">
                    <ShopIcon name="search" />
                  </span>
                  <input
                    ref={searchInputRef}
                    aria-label="Search Amma’s Recipes"
                    placeholder="What are you cooking?"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={searchOpen}
                    aria-controls="shop-search-suggestions"
                    value={query}
                    onFocus={() => setSearchOpen(true)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") closeSearch();
                    }}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setSearchOpen(true);
                    }}
                  />
                  {query && (
                    <button
                      type="button"
                      className={styles.searchInlineClear}
                      onClick={() => {
                        setQuery("");
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Clear search input"
                    >
                      ✕
                    </button>
                  )}
                  <button type="submit" className={styles.searchSubmitBtn} aria-label="Submit search">
                    <ShopIcon name="arrow" />
                  </button>
                  <button
                    type="button"
                    className={styles.searchCloseBtn}
                    onClick={closeSearch}
                    aria-label="Close search"
                    title="Close search"
                  >
                    ✕
                  </button>
                </form>
              )}

              {searchExpanded && searchOpen && (
                <div className={styles.searchSuggestions} id="shop-search-suggestions" role="listbox" aria-label="Product suggestions">
                  {/* <div className={styles.searchSuggestionsHeader}>
                    <span className={styles.suggestionHeading}>
                      {query.trim() ? "Matching pantry favourites" : "Popular in the pantry"}
                    </span>
                    <button
                      type="button"
                      className={styles.searchDropdownClose}
                      onClick={closeSearch}
                      aria-label="Close search suggestions"
                      title="Close dropdown"
                    >
                      ✕
                    </button>
                  </div> */}
                  {suggestions.length ? (
                    suggestions.map((product) => (
                      <Link
                        className={styles.searchSuggestion}
                        href={`/products/${product.id}`}
                        key={product.id}
                        role="option"
                        aria-selected="false"
                        onClick={() => {
                          setQuery("");
                          closeSearch();
                        }}
                      >
                        <Image src={product.image} alt="" width={40} height={40} />
                        <span><strong>{product.name}</strong><small>{product.category}</small></span>
                        <b>{formatPrice(product.price)}</b>
                      </Link>
                    ))
                  ) : (
                    <div className={styles.noSuggestions}>No match yet. Press Enter to search the whole pantry.</div>
                  )}
                  {query.trim() && (
                    <button className={styles.searchAll} type="submit" onClick={submitSearch}>
                      Search all for “{query.trim()}”
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Saved Favourites */}
            <Link
              href="/saved"
              className={`${styles.headerIcon} ${styles.savedAction}`}
              aria-label={`Saved favourites, ${wishlist.length} items`}
              title="Saved favourites"
            >
              <ShopIcon name="heart" />
              {wishlist.length > 0 && <span className={styles.cartCount}>{wishlist.length}</span>}
            </Link>

            {/* Enhanced Profile / Account Button */}
            {isAuthenticated ? (
              <Link
                href="/account"
                className={`${styles.headerProfileBtn} ${styles.headerProfileLoggedIn}`}
                aria-label={`Your account (${profile.name || "Signed in"})`}
                title={profile.name || "Your account"}
              >
                <span className={styles.profileAvatarInitial}>
                  {profile.photoURL ? (
                    <img src={profile.photoURL} alt={profile.name || "Account"} className={styles.profileAvatarImg} referrerPolicy="no-referrer" />
                  ) : (
                    (profile.name || "A").trim().charAt(0).toUpperCase()
                  )}
                  <span className={styles.userActiveDot} aria-hidden="true" />
                </span>
                <span className={styles.profileBtnText}>
                  {profile.name ? profile.name.split(" ")[0] : "Account"}
                </span>
              </Link>
            ) : (
              <button
                type="button"
                className={styles.headerProfileBtn}
                aria-label="Sign in to your account"
                onClick={openLoginModal}
                title="Sign in to your account"
              >
                <span className={styles.profileAvatarIcon}>
                  <ShopIcon name="user" />
                </span>
                <span className={styles.profileBtnText}>Sign In</span>
              </button>
            )}

            {/* Cart Bag */}
            <Link
              href="/cart"
              className={styles.headerIcon}
              aria-label={"Shopping bag, " + itemCount + " items"}
              title="Shopping bag"
              onClick={(e) => {
                if (window.innerWidth >= 768) {
                  e.preventDefault();
                  openCartOrNavigate((href) => router.push(href));
                }
              }}
            >
              <ShopIcon name="bag" />
              {itemCount > 0 && <span className={`${styles.cartCount} ${cartBumping ? styles.cartCountBump : ""}`}>{itemCount}</span>}
            </Link>
          </div>
        </div>
        {menuOpen && (
          <nav className={styles.mobileMenu} aria-label="Mobile shop navigation">
            <Link href="/shop/all" onClick={() => setMenuOpen(false)}>Shop all</Link>
            <Link href="/collections/spice-powders" onClick={() => setMenuOpen(false)}>Spice powders</Link>
            <Link href="/collections/chutney-powders" onClick={() => setMenuOpen(false)}>Chutney powders</Link>
            {/* <Link href="/shop/about" onClick={() => setMenuOpen(false)}>Our story</Link> */}
            {/* <Link href="/recipes" onClick={() => setMenuOpen(false)}>Recipes & stories</Link> */}
            <Link href="/saved" onClick={() => setMenuOpen(false)}>Saved favourites{wishlist.length > 0 ? ` (${wishlist.length})` : ""}</Link>
            {isAuthenticated ? (
              <Link href="/account" onClick={() => setMenuOpen(false)}>Your account ({profile.name || "Signed in"})</Link>
            ) : (
              <button type="button" className={styles.mobileAccountTrigger} onClick={() => { setMenuOpen(false); openLoginModal(); }}>
                Sign in to your account
              </button>
            )}
          </nav>
        )}
      </header>
    </>
  );
}

export function ShopFooter({ homeHref }: { homeHref?: string }) {
  const { setRecipeEmailOptIn, profile, saveProfile } = useShop();
  const shopHomeHref = homeHref ?? "/";
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  function submitNewsletter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (email.trim()) {
      setRecipeEmailOptIn(true);
      saveProfile({ ...profile, email: email.trim() });
      setSubscribed(true);
    }
  }

  return (
    <footer className={styles.footer}>
      <div className={styles.footerMain}>
        <div className={styles.footerBrand}>
          <Link href={shopHomeHref} aria-label="Amma’s Recipes shop home">
            <Image src="/figma/logo-black.svg" alt="Amma’s Recipes" width={116} height={79} />
          </Link>
          <p>Family recipes, rooted in tradition and made for everyday cooking.</p>
          <span className={styles.footerSeal}>From our kitchen to yours <span aria-hidden="true">♥</span></span>
        </div>
        <div className={styles.footerColumn}>
          <h2>Come browse</h2>
          <Link href="/shop/all">All products</Link>
          <Link href="/collections/spice-powders">Spice powders</Link>
          <Link href="/collections/chutney-powders">Chutney powders</Link>
          <Link href="/collections/kitchen-staples">Kitchen staples</Link>
          {/* <Link href="/recipes">Recipes & stories</Link> */}
        </div>
        <div className={styles.footerColumn}>
          <h2>Here to help</h2>
          <Link href="/account">Orders & tracking</Link>
          <Link href="/help">Delivery & returns</Link>
          <Link href="/terms">Terms of service</Link>
          {/* <Link href="/about">Our story</Link> */}
          <div className={styles.footerSocials}>
            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">Instagram <span aria-hidden="true">↗</span></a>
            <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">Facebook <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <div className={styles.footerNewsletter}>
          <h2>A little note from Amma</h2>
          <p>Recipes, kitchen stories and the occasional good thing for your pantry.</p>
          <form onSubmit={submitNewsletter}>
            <label className="sr-only" htmlFor="shop-newsletter-email">Email address</label>
            <input id="shop-newsletter-email" type="email" placeholder="Your email address" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <button type="submit" aria-label="Join our email list"><ShopIcon name="arrow" /></button>
          </form>
          {subscribed && <span className={styles.formSuccess} role="status">A little note from us is on its way.</span>}
        </div>
      </div>
      <div className={styles.footerBottom}>
        <span>© 2026 Amma’s Recipes</span>
        <span>Made with care in the home-kitchen spirit.</span>
      </div>
    </footer>
  );
}

export function LoginModal({ open, onClose }: { open?: boolean; onClose?: () => void } = {}) {
  const { loginModalOpen, closeLoginModal, isAuthenticated } = useShop();
  const isOpen = open !== undefined ? open : loginModalOpen;

  function handleClose() {
    closeLoginModal();
    onClose?.();
  }

  useEffect(() => {
    function onKeyDown(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        closeLoginModal();
        onClose?.();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeLoginModal, onClose]);

  if (!isOpen || (open === undefined && isAuthenticated)) return null;

  return (
    <div className={styles.loginModalOverlay} onClick={handleClose}>
      <div
        className={styles.loginModal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <aside className={styles.loginModalAside}>
          <div className={styles.loginModalAsideTop}>
            <div className={styles.loginModalBrand}>
              <Image
                src="/figma/logo-black.svg"
                alt="Amma’s Recipes"
                width={116}
                height={79}
                className={styles.loginModalLogo}
                priority
              />
            </div>
            {/* <span className={styles.loginModalPill}>Small-batch &bull; 100% Natural</span> */}
          </div>

          <div className={styles.loginModalAsideCopy}>
            {/* <span className={styles.loginModalEyebrow}>From our kitchen to yours</span> */}
            <h3>Traditional taste, made with love.</h3>
            <p>
              Hand-roasted spice &amp; chutney powders crafted from cherished family recipes.
            </p>
            <ul className={styles.loginModalPerks}>
              <li>Save your pantry favourites</li>
              <li>Track orders &amp; refill reminders</li>
              <li>Faster one-tap checkout</li>
            </ul>
          </div>

          <div className={styles.loginModalAsideFoot}>
            <span>No artificial colours or preservatives</span>
          </div>
        </aside>

        <div className={styles.loginModalBody}>
          <button
            className={styles.loginModalClose}
            type="button"
            onClick={handleClose}
            aria-label="Close sign in dialog"
          >
            ✕
          </button>

          <EmailAuthForm onSuccess={onClose} />
        </div>
      </div>
    </div>
  );
}

export function EmailAuthForm({ page = false, onSuccess }: { page?: boolean; onSuccess?: () => void }) {
  const { login } = useShop();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [resetNotice, setResetNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (page) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, [page]);

  async function handlePhotoPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const resized = await resizeProfilePhoto(file);
      setPhotoURL(resized);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load photo.");
    }
  }

  async function handleEmailAuth(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const user =
        mode === "signup"
          ? await signUpWithEmail(email, password, name)
          : await signInWithEmail(email, password);
      login({
        identifier: user.email || email,
        name: user.displayName || name || undefined,
        photoURL: photoURL || user.photoURL || undefined,
      });
      if (onSuccess) {
        window.setTimeout(() => onSuccess(), 0);
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      setError("Enter your email address above first so we can send a reset link.");
      setResetNotice("");
      inputRef.current?.focus();
      return;
    }
    setError("");
    setResetNotice("");
    setLoading(true);
    try {
      await sendPasswordReset(email);
      setResetNotice(`Password reset link sent to ${email.trim()}.`);
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleAuth() {
    setError("");
    setLoading(true);
    try {
      const user = await signInWithGoogle();
      login({
        identifier: user.email || "Google User",
        name: user.displayName || undefined,
      });
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {page ? (
        <header>
          <h1>{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
          <p>{mode === "signin" ? "Sign in to track your orders and revisit your favourites." : "Save your favourite spices and keep track of your orders."}</p>
        </header>
      ) : (
        <div className={styles.loginModalHeader}>
          <h2 id="login-modal-title">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h2>
          <p>
            {mode === "signin"
              ? "Sign in to access your saved favourites, bag, and orders."
              : "Set up your pantry profile in a few seconds."}
          </p>
        </div>
      )}

      {!page && (
        <div className={styles.loginModeTabs} role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signin"}
            className={`${styles.loginModeTab} ${mode === "signin" ? styles.loginModeTabActive : ""}`}
            onClick={() => {
              setMode("signin");
              setPassword("");
              setError("");
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            className={`${styles.loginModeTab} ${mode === "signup" ? styles.loginModeTabActive : ""}`}
            onClick={() => {
              setMode("signup");
              setPassword("");
              setError("");
            }}
          >
            Create account
          </button>
        </div>
      )}

      <div className={styles.loginModalForm}>
        {/* <button
          type="button"
          className={styles.googleAuthBtn}
          onClick={handleGoogleAuth}
          disabled={loading}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
            <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z" />
            <path fill="#FBBC05" d="M5.2 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V6.7H1.2C.4 8.3 0 10.1 0 12s.4 3.7 1.2 5.3l4-3.1z" />
            <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.7l4 3.1c.9-2.9 3.6-5 6.8-5z" />
          </svg>
          <span>Continue with Google</span>
        </button> */}

        {/* <div className={styles.authDivider}><span>or with email</span></div> */}

        <form className={styles.loginModalForm} onSubmit={handleEmailAuth}>
          {mode === "signup" && (
            <>
              <div className={styles.loginPhotoRow}>
                <div className={styles.loginPhotoPreview}>
                  {photoURL ? (
                    <img src={photoURL} alt="Profile preview" />
                  ) : (
                    <span>{(name || email || "A").trim().charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className={styles.loginPhotoActions}>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoPick}
                    hidden
                  />
                  <button
                    type="button"
                    className={styles.loginPhotoBtn}
                    onClick={() => photoInputRef.current?.click()}
                  >
                    {photoURL ? "Change photo" : "Add profile photo"}
                  </button>
                  {photoURL ? (
                    <button
                      type="button"
                      className={styles.loginPhotoRemove}
                      onClick={() => setPhotoURL("")}
                    >
                      Remove
                    </button>
                  ) : (
                    <small>Optional</small>
                  )}
                </div>
              </div>
              <label className={styles.loginLabel}>
                <span>Your name</span>
                <input
                  type="text"
                  autoComplete="name"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            </>
          )}

          <label className={styles.loginLabel}>
            <span>Email address</span>
            <input
              ref={inputRef}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              required
            />
          </label>

          <label className={styles.loginLabel}>
            <span className={styles.loginLabelRow}>
              <span>Password</span>
              {mode === "signin" && (
                <button
                  type="button"
                  className={styles.loginForgotBtn}
                  onClick={handleForgotPassword}
                  disabled={loading}
                >
                  Forgot password?
                </button>
              )}
            </span>
            <div className={styles.loginPasswordWrap}>
              <input
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                placeholder={mode === "signup" ? "At least 6 characters" : "Enter your password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                required
              />
              <button
                type="button"
                className={styles.loginPasswordToggle}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          {error && <p className={styles.loginError} role="alert">{error}</p>}
          {resetNotice && <p className={styles.loginResetNotice} role="status">{resetNotice}</p>}

          <button
            type="submit"
            className={`${styles.buttonPrimary} ${styles.loginSubmitBtn}`}
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : mode === "signin"
              ? page ? "Sign in" : "Sign in with Email"
              : "Create Account"} <ShopIcon name="arrow" />
          </button>

          <button
            type="button"
            disabled={loading}
            className={styles.loginBackLink}
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setPassword("");
              setError("");
            }}
          >
            {mode === "signin"
              ? <>New to Amma’s? <span>Create an account</span></>
              : <>Already have an account? <span>Sign in</span></>}
          </button>
        </form>
      </div>
    </>
  );
}

function ChromeHeader() {
  return <SiteHeader />;
}

function ChromeFooter() {
  return <SiteFooter />;
}

export function ShopChrome({ children, homeHref }: { children: ReactNode; homeHref?: string }) {
  void homeHref;
  return (
    <div className={styles.shopRoot}>
      <Suspense fallback={<header className="site-header" aria-hidden="true" />}>
        <ChromeHeader />
      </Suspense>
      <main className={styles.shopMain}>{children}</main>
      <ChromeFooter />
      <CartDrawer />
      <LoginModal />
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
      <Link href="/shop/all">Shop</Link>
      {items.map((item, index) => (
        <span className={styles.breadcrumbPart} key={item.label + index}>
          <span aria-hidden="true">/</span>
          {item.href ? <Link href={item.href}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function ProductCard({
  product,
  compact = false,
  preferredPackLabel,
}: {
  product: PantryProduct;
  compact?: boolean;
  preferredPackLabel?: string;
}) {
  const { items, addToCart, wishlist, toggleWishlist, getProductRating, isAuthenticated } = useShop();
  const rating = getProductRating(product.name);
  const router = useRouter();
  const firstPack =
    (preferredPackLabel ? product.packSizes.find((pack) => pack.label === preferredPackLabel) : undefined) ??
    product.packSizes[1] ??
    product.packSizes[0];
  const isSaved = wishlist.includes(product.id);
  const isInCart = items.some((item) => item.productId === product.id && item.packSize === firstPack.label);
  const [activeIndex, setActiveIndex] = useState(0);
  const [addPhase, setAddPhase] = useState<"idle" | "adding" | "just-added">("idle");
  const addTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      addTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const photos = useMemo(
    () =>
      Array.from(
        new Set(
          [
            product.image,
            ...(Array.isArray(product.images) ? product.images : []),
            product.secondaryImage,
          ].filter((u): u is string => Boolean(u && u.trim()))
        )
      ),
    [product.image, product.images, product.secondaryImage]
  );

  function prevSlide(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (e.detail > 0) e.currentTarget.blur();
    setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length);
  }

  function nextSlide(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (e.detail > 0) e.currentTarget.blur();
    setActiveIndex((prev) => (prev + 1) % photos.length);
  }

  function handleAdd(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (e.detail > 0) e.currentTarget.blur();
    if (addPhase !== "idle") return;
    if (isInCart) {
      openCartOrNavigate((href) => router.push(href));
      return;
    }
    if (!isAuthenticated) {
      addToCart(product.id, firstPack.label);
      return;
    }
    setAddPhase("adding");
    const addTimer = window.setTimeout(() => {
      addToCart(product.id, firstPack.label);
      setAddPhase("just-added");
      const settleTimer = window.setTimeout(() => {
        setAddPhase("idle");
      }, 900);
      addTimersRef.current.push(settleTimer);
    }, 450);
    addTimersRef.current.push(addTimer);
  }

  return (
    <article
      className={`${styles.productCard} ${photos.length > 1 ? styles.productCardHasCarousel : ""} ${compact ? styles.productCardCompact : ""}`}
      onClick={() => router.push("/products/" + product.id)}
    >
      <div className={styles.productCardImage}>
        <Link href={"/products/" + product.id} aria-label={"View " + product.name}>
          <div
            className={styles.productCarouselTrack}
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {photos.map((src, idx) => (
              <div key={src + idx} className={styles.productCarouselSlide}>
                <Image
                  src={src}
                  alt={idx === 0 ? product.imageAlt : `${product.name} view ${idx + 1}`}
                  fill
                  sizes="(max-width: 640px) 46vw, (max-width: 1000px) 30vw, 270px"
                  className={styles.productImgSlide}
                />
              </div>
            ))}
          </div>
        </Link>
        {photos.length > 1 && (
          <>
            <button
              type="button"
              className={`${styles.productCarouselArrow} ${styles.productCarouselPrev}`}
              onClick={prevSlide}
              aria-label={`Previous image for ${product.name}`}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className={`${styles.productCarouselArrow} ${styles.productCarouselNext}`}
              onClick={nextSlide}
              aria-label={`Next image for ${product.name}`}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <div className={styles.carouselDots} aria-hidden="true">
              {photos.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  tabIndex={-1}
                  className={`${styles.carouselDot} ${idx === activeIndex ? styles.carouselDotActive : ""}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (e.detail > 0) e.currentTarget.blur();
                    setActiveIndex(idx);
                  }}
                />
              ))}
            </div>
          </>
        )}
        <span className={styles.pouchStamp} aria-hidden="true">
          <svg width="56" height="56" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="28" cy="28" r="27.5" fill="#FAF4EE" />
            <path d="M26.8287 0.130499C30.8582 0.0537314 34.5561 0.781282 38.2802 2.27651C41.2847 3.48212 44.0963 5.36467 46.4342 7.59443C51.2566 12.1944 54.4059 18.3864 55.0113 25.053C55.9142 34.9814 51.3884 44.6218 43.2091 50.2852C41.4774 51.4838 39.5827 52.5455 37.6007 53.2696C34.612 54.3609 31.5299 55.0788 28.3309 55.1504C24.4646 55.2359 20.471 54.5581 16.9274 52.9887C11.3504 50.5199 6.56725 46.4355 3.5925 41.0626C-2.47565 30.1014 -0.485795 16.0633 8.82667 7.54296C11.2231 5.35072 13.9256 3.53882 16.9266 2.28174C20.0557 0.969712 23.4257 0.195054 26.8287 0.130499ZM28.2742 2.16223C27.8939 2.16223 27.5135 2.16223 27.1332 2.16223C27.7002 3.8267 28.2681 5.49117 28.836 7.15563C29.1911 7.18791 29.547 7.22019 29.9021 7.25246C30.1498 6.99163 30.2903 6.59296 30.4639 6.27629C30.9027 5.47459 31.3231 4.66242 31.7471 3.85287C31.9635 3.43762 32.3517 2.96044 32.3805 2.49286C32.028 2.49286 31.6765 2.49286 31.324 2.49286C30.9201 3.05902 30.4892 3.9907 30.1673 4.63189C30.0085 4.94856 29.8044 5.5531 29.5095 5.73281C29.0978 4.54291 28.686 3.35213 28.2742 2.16223ZM25.4914 5.68745C25.5647 5.56095 25.6668 5.50338 25.7714 5.40131C26.0183 5.16054 26.1771 4.79066 26.2216 4.45305C26.2504 4.2402 26.2163 4.04043 26.1649 3.83542C25.7365 2.13344 24.0189 2.47715 22.7068 2.72054C22.3998 2.77725 22.0482 2.77376 21.7629 2.90112C21.6984 3.32858 21.8598 3.87119 21.9357 4.30039C22.0613 5.00788 22.1607 5.71885 22.275 6.42808C22.3378 6.81628 22.3125 7.38768 22.5385 7.70871C22.8787 7.64677 23.2189 7.58571 23.5591 7.52464C23.5731 7.08933 23.3437 6.61477 23.4431 6.19255C23.7816 6.15242 24.1192 6.11316 24.4577 6.07303C24.8319 6.45425 25.2061 6.83548 25.5804 7.21757C25.9538 7.15651 26.3271 7.09544 26.7014 7.03525C26.2975 6.58598 25.8944 6.13671 25.4914 5.68745ZM35.0106 3.34603C34.6966 3.60512 34.4471 3.9593 34.1714 4.25939C33.6428 4.83515 33.1237 5.41963 32.6012 6.00063C32.2915 6.34346 31.6442 6.90526 31.495 7.31528C31.8431 7.41996 32.192 7.52377 32.5401 7.62758C32.7835 7.36151 33.0269 7.09457 33.2703 6.8285C33.6332 6.86514 35.1633 7.32749 35.4224 7.54034C35.466 7.8954 35.5105 8.25132 35.5541 8.60637C35.9153 8.71891 36.2756 8.83144 36.6367 8.9431C36.45 7.18442 36.2625 5.42574 36.0758 3.66706C35.7207 3.55976 35.3657 3.45333 35.0106 3.34603ZM19.9109 3.41233C18.7699 3.87119 17.6279 4.33005 16.4869 4.78891C17.1045 6.29461 17.7222 7.80031 18.3389 9.30601C19.4913 8.8297 20.6437 8.35339 21.7961 7.87708C21.6914 7.61101 21.5867 7.34493 21.4829 7.07886C20.8435 7.28387 19.5829 7.9931 19.0124 8.01578C18.8841 7.68865 18.755 7.36151 18.6259 7.03525C19.2994 6.73515 19.9728 6.43593 20.6463 6.13671C20.6472 5.87588 20.5085 5.58625 20.3602 5.36903C19.6675 5.629 18.9757 5.88809 18.2831 6.14805C18.1522 5.83051 18.0214 5.51297 17.8905 5.19543C18.4506 4.8334 19.8219 4.58391 20.225 4.17215C20.1203 3.91917 20.0156 3.66618 19.9109 3.41233ZM23.2425 5.23818C23.1613 4.70778 23.0793 4.17652 22.9982 3.64525C23.1901 3.53009 23.4195 3.53271 23.6411 3.49782C24.2806 3.39837 24.9697 3.41582 25.0727 4.20356C25.1678 4.92936 24.4524 5.11256 23.8959 5.19631C23.6682 5.23033 23.4675 5.29227 23.2425 5.23818ZM35.179 4.5874C35.2968 4.966 35.4363 6.17335 35.3125 6.52928C35.0298 6.51706 34.133 6.2318 33.9437 6.0425C34.3555 5.55747 34.7672 5.07243 35.179 4.5874ZM38.6588 4.62404C38.5079 4.88487 38.357 5.14571 38.2061 5.40742C38.6379 5.66738 39.0697 5.92735 39.5007 6.18644C39.4518 6.46734 39.2163 6.73341 39.0784 6.97941C38.7243 7.61275 38.3457 8.23213 37.9889 8.86459C37.8502 9.10972 37.6172 9.39586 37.5832 9.67327C37.8859 9.83989 38.1878 10.0065 38.4905 10.174C39.1639 9.04866 39.8374 7.92418 40.5109 6.79971C40.9793 7.03263 41.4469 7.26642 41.9145 7.50022C42.0419 7.25159 42.1692 7.00297 42.2957 6.75435C41.084 6.04424 39.8714 5.33414 38.6588 4.62404ZM15.0274 5.94043C14.1106 5.96835 13.0934 6.5476 12.5892 7.32138C12.1748 7.95821 12.2481 8.84714 12.9076 9.29379C13.5688 9.74393 14.4211 9.3252 15.0841 9.09053C15.3694 8.98934 15.871 8.75031 16.1022 9.07308C16.3081 9.36096 16.0777 9.6724 15.8693 9.86955C15.5194 10.2002 15.0431 10.393 14.5782 10.4924C14.3819 10.5352 14.1934 10.5238 14.0172 10.6215C14.06 10.885 14.1027 11.1493 14.1455 11.4128C14.5223 11.5384 15.0074 11.3709 15.3676 11.2208C16.418 10.7847 17.8539 9.57295 16.9615 8.33158C16.3831 7.52813 15.3964 7.91284 14.6479 8.19985C14.3461 8.315 13.7285 8.60812 13.4755 8.27924C13.2644 8.00531 13.4406 7.68865 13.6526 7.48451C14.0888 7.06578 14.6523 6.92446 15.2246 6.81018C15.1592 6.52055 15.0929 6.23006 15.0274 5.94043ZM43.2614 7.57786C42.2521 8.83755 41.2419 10.0972 40.2326 11.3569C40.5126 11.5733 40.7926 11.7905 41.0727 12.0068C42.0864 10.7611 43.1 9.51537 44.1129 8.26964C43.989 8.01316 43.5319 7.66858 43.2614 7.57786ZM10.5932 8.76252C9.74963 9.64623 8.90693 10.5299 8.06335 11.4128C9.22447 12.5364 10.3856 13.66 11.5476 14.7836C12.4199 13.8658 13.2923 12.9481 14.1655 12.0304C13.9658 11.8472 13.7669 11.6631 13.568 11.4791C12.9503 12.0984 12.3327 12.7169 11.7159 13.3354C11.4438 13.0877 11.1725 12.8399 10.9011 12.5922C11.3975 12.0304 11.8948 11.4695 12.3911 10.9077C12.2036 10.7271 12.016 10.5456 11.8276 10.3642C11.3042 10.8806 10.7799 11.3979 10.2565 11.9144C9.96074 11.8123 9.69205 11.4825 9.48705 11.2444C10.0576 10.6084 10.629 9.97249 11.2004 9.33654C10.998 9.14462 10.7956 8.95357 10.5932 8.76252ZM45.1143 8.93612C44.3597 10.5291 43.6051 12.122 42.8505 13.7149C43.0809 13.9854 43.312 14.2558 43.5423 14.5262C44.0326 14.5315 44.5499 14.2479 45.014 14.0979C46.1908 13.7184 47.4418 13.4183 48.5767 12.9289C48.5026 12.6262 48.151 12.3104 47.9207 12.0949C46.7256 12.4666 45.5304 12.8373 44.3353 13.209C44.8474 12.0679 45.3586 10.9269 45.8698 9.78493C45.6177 9.50229 45.3664 9.21964 45.1143 8.93612ZM26.7101 9.10972C24.3617 9.21179 22.0866 9.79802 19.9423 10.741C10.8497 14.74 6.68241 25.6235 10.4693 34.7493C12.4836 39.6023 16.3935 43.1894 21.2596 45.0572C23.5399 45.9321 26.1021 46.2977 28.5403 46.1598C31.8675 45.9705 34.9496 44.9097 37.7743 43.1694C38.2602 42.8701 38.706 42.4881 39.1552 42.1391C43.565 38.7081 46.1917 33.1538 46.1629 27.5794C46.1481 24.7049 45.438 21.9465 44.2114 19.3635C43.2274 17.2907 41.7392 15.4082 40.0407 13.8763C38.3247 12.3305 36.2982 11.0298 34.1112 10.2647C31.7087 9.42377 29.267 8.99893 26.7101 9.10972ZM30.5755 12.7876C30.9777 13.5326 31.1635 14.4154 31.4025 15.2215C32.2697 18.1518 32.5383 21.5601 31.2429 24.3996C30.8015 25.3679 30.1498 26.3537 29.2618 26.9644C28.9433 27.1842 28.4444 27.4564 28.05 27.4023C27.8538 26.7463 28.0309 25.3854 28.0771 24.6605C28.1765 23.0841 28.3222 21.5104 28.5386 19.9453C28.6153 19.3931 28.6686 18.8287 28.7793 18.2835C28.8265 18.0506 28.8936 17.8255 28.9058 17.5873C28.5804 18.1282 28.5141 18.8854 28.317 19.5039C28.0902 20.2123 27.9558 20.959 27.7979 21.6848C27.558 22.7805 27.2937 23.8884 27.1314 24.9972C27.0521 25.5372 27.005 26.6782 26.8148 27.1196C26.3917 26.9774 26.0244 26.5378 25.7775 26.1766C25.1311 25.2319 24.8432 24.1144 24.8188 22.9759C24.7516 19.7421 26.2085 16.7193 28.5019 14.4756C28.9399 14.0473 29.3787 13.6294 29.8619 13.2534C30.0861 13.079 30.2946 12.8443 30.5755 12.7876ZM9.30211 15.3332C9.18783 14.9441 9.24279 14.5733 9.00114 14.2096C8.5196 13.4811 7.44572 13.1915 6.69636 13.6643C6.05256 14.0691 5.74462 14.7356 5.36427 15.3628C5.16013 15.7004 4.89232 16.0372 4.76146 16.4088C6.14852 17.2506 7.53645 18.0924 8.9235 18.9351C9.10932 18.635 9.29513 18.3358 9.48007 18.0366C9.10757 17.7749 8.73507 17.5132 8.36257 17.2506C8.4847 17.029 8.66354 16.5431 8.8825 16.4105C9.07878 16.2928 10.2251 16.2805 10.5365 16.2456C10.7275 15.9072 10.9186 15.5687 11.1096 15.2302C10.5068 15.2642 9.90491 15.2991 9.30211 15.3332ZM49.3243 14.0613C48.8123 14.1651 48.2522 14.5916 47.7986 14.8551C47.167 15.2215 46.5118 15.5495 45.875 15.9054C45.5967 16.0616 45.2522 16.1811 45.028 16.4088C45.629 17.494 46.2301 18.5792 46.8311 19.6644C47.0841 19.5336 47.3371 19.4027 47.5901 19.2719C47.1862 18.4859 46.7814 17.6999 46.3775 16.9139C46.6863 16.7499 46.9951 16.585 47.3031 16.421C47.6695 16.6932 48.1388 17.8813 48.4258 18.3315C48.6727 18.2146 48.9187 18.0977 49.1656 17.9808C48.8271 17.3073 48.4895 16.633 48.151 15.9595C48.4485 15.7981 48.746 15.6359 49.0434 15.4745C49.4552 16.1994 49.867 16.9235 50.2778 17.6484C50.543 17.6397 50.8676 17.4382 51.0586 17.2506C50.4802 16.1881 49.9018 15.1247 49.3243 14.0613ZM7.56175 16.7691C7.08631 16.4995 6.61087 16.2299 6.13543 15.9595C6.16335 15.744 6.29595 15.5792 6.40761 15.3916C6.70596 14.8891 7.12382 14.2942 7.78769 14.637C8.65918 15.0872 8.07557 16.2614 7.56175 16.7691ZM6.49572 22.0172C6.47478 21.1379 7.17529 20.5987 6.76179 19.4873C6.36399 18.4196 4.85655 18.0645 4.02868 18.8531C3.36045 19.49 2.95218 21.0716 2.73409 21.9701C2.97312 22.2318 3.75825 22.3522 4.11679 22.4691C4.7667 22.6819 5.42708 22.8695 6.07611 23.0893C6.48263 23.2272 6.93365 23.4418 7.3611 23.481C7.47102 23.1443 7.58007 22.8076 7.68998 22.4708C7.29131 22.3199 6.89352 22.1681 6.49572 22.0172ZM52.4108 22.3417C52.5704 22.0774 52.5181 21.6525 52.4963 21.3481C52.4116 20.173 51.5306 18.5766 50.1226 19.148C49.2258 19.5118 49.3575 20.6249 49.4029 21.4048C49.4212 21.7232 49.4814 22.3653 49.0408 22.4351C48.684 22.4926 48.4851 22.1524 48.377 21.8689C48.2103 21.4301 48.1798 20.973 48.2173 20.5063C48.2348 20.2864 48.2897 20.1224 48.2574 19.9026C47.9713 19.9026 47.6852 19.9026 47.3982 19.9026C46.8189 21.2164 47.8928 24.322 49.7544 23.3763C50.5465 22.9742 50.4209 21.9116 50.379 21.1797C50.3625 20.891 50.2805 20.2986 50.6364 20.166C50.9661 20.0439 51.227 20.296 51.3631 20.5682C51.6562 21.1597 51.4791 21.7319 51.5689 22.3417C51.8498 22.3417 52.1307 22.3417 52.4108 22.3417ZM5.54136 21.7162C5.20026 21.6613 4.18134 21.4048 3.9554 21.1797C4.05136 20.7287 4.1857 20.0814 4.53814 19.7543C4.93681 19.3853 5.75159 19.5702 5.89553 20.1198C6.01854 20.5883 5.76381 21.3027 5.54136 21.7162ZM13.7922 20.5185C14.5982 20.6205 15.3964 20.8875 16.1685 21.1265C18.974 21.9963 21.7036 23.4828 23.7353 25.6349C24.2143 26.1417 24.7412 26.6939 24.9994 27.3508C25.4635 28.532 24.9383 30.0525 23.8959 30.76C23.4989 30.5524 22.4102 29.2281 22.0124 28.8181C20.7309 27.4982 19.418 26.2072 18.0772 24.9492C17.5494 24.4537 17.0007 23.8186 16.3744 23.454C16.4328 23.7026 16.766 23.9294 16.9423 24.1196C17.4543 24.6744 17.9786 25.2205 18.4741 25.791C20.1116 27.6745 21.7193 29.5884 23.2468 31.5643C23.1727 31.9141 22.6205 32.612 22.4216 32.981C22.1921 33.4059 22.0875 33.9398 21.8196 34.3323C20.6489 34.2407 19.2819 33.3396 18.4148 32.5824C16.0367 30.5096 14.6872 27.6719 14.0923 24.6064C13.9091 23.6616 13.7869 22.7064 13.752 21.7415C13.7381 21.3542 13.6657 20.8814 13.7922 20.5185ZM5.31105 24.267C5.14094 24.2295 4.97083 24.1929 4.80072 24.1554C4.62799 24.5601 4.63235 25.0626 4.59223 25.4979C4.50586 26.434 4.46312 27.3683 4.48144 28.3087C4.54861 31.7693 5.39131 35.1349 6.93016 38.2309C7.31748 39.0082 8.20032 40.7329 8.79701 41.2947C8.98195 41.251 9.12676 41.1498 9.23668 40.9946C9.0151 40.5148 8.63388 40.0681 8.34774 39.6197C7.97176 39.0317 7.64375 38.3993 7.33231 37.7747C6.23924 35.5807 5.58497 33.1956 5.22905 30.7783C5.0319 29.4384 4.98741 28.0321 5.07377 26.6808C5.10954 26.1199 5.1453 25.5555 5.21771 24.9972C5.24911 24.7538 5.32152 24.5148 5.31105 24.267ZM50.6154 24.1554C50.4471 24.1859 50.2778 24.2173 50.1095 24.2487C50.085 24.5662 50.1793 24.9004 50.215 25.2188C50.2822 25.8163 50.3311 26.4156 50.3616 27.0176C50.4314 28.4134 50.3293 29.8414 50.1182 31.2206C49.7326 33.7348 48.9292 36.1381 47.7637 38.3975C47.4776 38.9524 47.1513 39.5037 46.8102 40.0262C46.6017 40.3464 46.3391 40.6491 46.1751 40.9946C46.2781 41.1568 46.4482 41.2563 46.6296 41.3016C47.4217 40.3385 48.0463 39.1539 48.5837 38.0355C50.0214 35.0459 50.8623 31.8034 50.9347 28.477C50.9609 27.2828 50.994 25.272 50.6154 24.1554ZM40.5676 25.5381C40.6016 25.8198 40.5501 26.1164 40.5379 26.3999C40.4899 27.5087 40.3425 28.621 40.1445 29.7123C39.43 33.6493 37.8537 37.3472 34.1836 39.3563C32.2583 40.4101 30.0853 40.8995 27.9654 41.3889C27.2152 41.5616 26.4562 41.771 25.7243 42.01C25.3379 42.1356 24.8302 42.4645 24.4324 42.454C24.6478 41.8512 25.023 41.2798 25.3361 40.7224C25.8569 39.7959 26.4083 38.8904 27.0015 38.0085C28.6991 35.483 30.5476 33.0142 32.6867 30.8411C33.3374 30.1799 34.0048 29.5378 34.7105 28.9359C35.0508 28.6472 35.5201 28.3863 35.7957 28.0548C35.4023 28.1412 35.0333 28.4762 34.6992 28.6986C33.8591 29.2596 33.0766 29.9156 32.3229 30.5882C30.2641 32.4271 28.3536 34.4859 26.7084 36.706C26.1561 37.4502 25.6179 38.2065 25.1058 38.9794C24.7892 39.4575 24.5336 40.0018 24.1768 40.4493C23.7851 40.1091 23.4815 39.6084 23.2355 39.1574C21.8755 36.6607 22.7112 34.075 24.2718 31.9133C26.977 28.1673 31.6747 26.1609 36.1334 25.5747C37.175 25.4377 38.2253 25.3836 39.2765 25.4107C39.6699 25.4203 40.2082 25.3758 40.5676 25.5381ZM11.5476 40.4171C10.3987 41.545 9.24977 42.673 8.10087 43.801C8.35123 44.0513 8.60248 44.3008 8.85284 44.5512C9.5455 43.8926 10.2373 43.2339 10.9299 42.5753C11.0154 43.0943 10.7433 44.7579 10.663 45.3712C10.5705 46.0787 10.4379 46.6082 11.2108 46.979C12.3702 45.8449 13.5296 44.7108 14.6898 43.5768C14.4464 43.336 14.2039 43.0952 13.9605 42.8544C13.6822 42.9748 13.4511 43.2784 13.233 43.4939C12.7889 43.9309 12.3501 44.3811 11.8843 44.7946C11.7439 44.559 11.8747 44.1325 11.9079 43.8577C11.9829 43.24 12.037 42.6206 12.1198 42.0048C12.1556 41.7378 12.2856 41.3409 12.2184 41.0783C12.1626 40.8611 11.7456 40.4886 11.5476 40.4171ZM44.0474 47.1386C44.5133 46.8525 44.9023 46.3038 45.2949 45.9173C45.8183 45.4035 46.3287 44.8164 46.4665 44.0688C46.7038 42.7768 45.7407 41.4412 44.4409 41.2397C43.1646 41.0425 42.3315 41.9463 41.5141 42.755C41.2157 43.049 40.7778 43.3709 40.5929 43.7451C41.7444 44.8766 42.8959 46.0072 44.0474 47.1386ZM44.16 45.6861C43.4507 44.983 42.7415 44.2799 42.0331 43.5768C42.3018 43.1798 42.7982 42.6756 43.2291 42.4523C44.1224 41.9891 45.3036 42.6337 45.4284 43.6326C45.5174 44.3523 44.7767 45.3607 44.16 45.6861ZM40.0625 44.1028C39.0261 44.751 37.9906 45.3982 36.9542 46.0464C37.8118 47.4125 38.6693 48.7778 39.5268 50.1439C39.8444 50.0968 40.1794 49.7784 40.4559 49.6109C40.9287 49.3247 42.4065 48.5126 42.7005 48.1706C42.5505 47.9333 42.4013 47.696 42.2512 47.4588C41.5027 47.9002 40.7543 48.3407 40.0058 48.7821C39.7798 48.5763 39.4876 48.1444 39.4361 47.8426C40.0511 47.45 40.6661 47.0566 41.2812 46.664C41.1364 46.4172 40.9924 46.1703 40.8485 45.9243C40.2055 46.302 39.5626 46.6789 38.9197 47.0566C38.7365 46.7766 38.5533 46.4957 38.3701 46.2148C39.0837 45.7481 39.7973 45.2805 40.5109 44.8129C40.3617 44.5765 40.2117 44.3392 40.0625 44.1028ZM15.4906 44.8068C15.1251 44.8678 14.7867 44.9778 14.4822 45.1941C11.9995 46.9554 14.0914 50.6298 16.8384 49.9127C18.3066 49.5298 19.1336 47.7667 18.4654 46.3954C17.949 45.3363 16.6631 44.6096 15.4906 44.8068ZM15.8187 45.817C16.4808 45.7585 17.2005 46.0761 17.477 46.7146C17.8556 47.5888 17.2807 48.7708 16.3185 48.9479C15.9347 49.0186 15.5613 48.9278 15.2289 48.7368C14.0181 48.0398 14.3627 45.9452 15.8187 45.817ZM33.4386 52.4984C35.2802 52.0404 38.1346 51.2326 37.3739 48.7001C37.0354 47.5748 36.0077 46.897 34.8423 46.9781C34.3119 47.0147 33.8338 47.218 33.3383 47.3837C32.9213 47.5242 32.2287 47.5966 31.9102 47.8984C32.4197 49.432 32.9292 50.9657 33.4386 52.4984ZM23.2791 47.6734C22.2506 49.1328 21.2229 50.5932 20.1953 52.0526C20.5495 52.1207 20.9037 52.1887 21.2578 52.2559C21.4829 51.9514 21.7071 51.6479 21.9313 51.3434C22.6615 51.4891 23.3908 51.6356 24.1209 51.7813C24.2047 52.1338 24.2884 52.4862 24.3722 52.8386C24.6531 53.0079 25.1904 53.1082 25.5089 53.0628C25.1084 51.3417 24.708 49.6205 24.3076 47.8984C23.9648 47.8234 23.6219 47.7484 23.2791 47.6734ZM34.2246 51.2387C33.9071 50.2939 33.5904 49.3492 33.2738 48.4044C33.5904 48.2195 34.0065 48.0982 34.3651 48.0118C35.6152 47.71 36.778 48.8214 36.2546 50.0732C35.9545 50.7903 34.9443 51.1733 34.2246 51.2387ZM26.8715 53.1326C27.2649 53.1727 27.6575 53.1125 28.05 53.082C28.8709 53.0175 29.6779 53.0515 30.4333 52.6668C31.9242 51.9061 32.0498 49.6493 30.7509 48.6504C29.9029 47.997 28.8797 48.1235 27.8817 48.1732C27.4638 48.1933 26.9849 48.1549 26.5871 48.2919C26.6822 49.9049 26.7764 51.5187 26.8715 53.1326ZM23.5591 48.9278C23.7423 49.3221 23.9508 50.3925 23.9116 50.8174C23.4387 50.7258 22.9659 50.6333 22.4931 50.5417C22.8482 50.0034 23.2041 49.4652 23.5591 48.9278ZM27.9445 52.1085C27.886 51.1349 27.8276 50.1613 27.7691 49.1878C27.9646 49.0482 28.2551 49.0814 28.4993 49.0639C28.9678 49.0299 29.513 49.0264 29.9082 49.3248C30.757 49.9668 30.7046 51.4184 29.7293 51.9078C29.4484 52.0491 29.1501 52.105 28.836 52.1242C28.556 52.1407 28.2018 52.2219 27.9445 52.1085Z" fillRule="evenodd" clipRule="evenodd" fill="#3A491D" strokeWidth="0.25" strokeLinejoin="round" stroke="#3A491D" />
          </svg>
        </span>
        <button
          className={styles.wishButton + (isSaved ? " " + styles.wishButtonSaved : "")}
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.detail > 0) e.currentTarget.blur();
            toggleWishlist(product.id);
          }}
          aria-label={(isSaved ? "Remove " : "Save ") + product.name + (isSaved ? " from saved favourites" : " to saved favourites")}
          aria-pressed={isSaved}
        >
          <ShopIcon name="heart" />
        </button>
      </div>
      <div className={styles.productCardInfo}>
        <div className={styles.productCardTitleRow}>
          <Link className={styles.productCardName} href={"/products/" + product.id}>
            {product.name}
          </Link>
          <span className={styles.vegBadge} aria-label="Vegetarian" title="Vegetarian">
            <span className={styles.vegBadgeDot} />
          </span>
        </div>
        <span className={styles.productCardSize}>{firstPack.label}</span>
        <div className={styles.productCardRating} aria-label={rating.count > 0 ? `Rated ${rating.average.toFixed(1)} out of 5 from ${rating.count} reviews` : "No reviews yet"}>
          <span className={styles.productCardStars} aria-hidden="true">
            {rating.count > 0 ? "★" : "☆"}
          </span>
          <span>
            {rating.count > 0
              ? `${rating.average.toFixed(1)} (${rating.count})`
              : "No reviews"}
          </span>
        </div>
        <span className={styles.productCardPrice}>{formatPrice(firstPack.price)}</span>
        <button
          className={`${styles.pantryAddBtn} ${isInCart ? styles.pantryAddBtnAdded : ""} ${addPhase === "adding" ? styles.pantryAddBtnAdding : ""} ${addPhase === "just-added" ? styles.pantryAddBtnJustAdded : ""}`}
          type="button"
          onClick={handleAdd}
          disabled={addPhase === "adding"}
          aria-busy={addPhase === "adding"}
          aria-label={isInCart ? `Go to cart for ${product.name}` : `Add ${product.name} to bag`}
        >
          {addPhase === "adding" ? (
            <span className={styles.btnAddContent}>
              <span className={styles.btnSpinner} aria-hidden="true" />
              Adding…
            </span>
          ) : addPhase === "just-added" ? (
            <span className={`${styles.btnAddContent} ${styles.btnCheckPop}`}>
              <span aria-hidden="true">✓</span> Added
            </span>
          ) : isInCart ? (
            "Go to cart →"
          ) : (
            "Add to cart"
          )}
        </button>
      </div>
    </article>
  );
}

function SectionHeading({ eyebrow, title, copy, href, linkLabel }: { eyebrow: string; title: string; copy?: string; href?: string; linkLabel?: string }) {
  return (
    <div className={styles.sectionHeading}>
      <div>
        <span className={styles.eyebrow}>{eyebrow}</span>
        <h2>{title}</h2>
        {copy && <p>{copy}</p>}
      </div>
      {href && <Link className={styles.textLink} href={href}>{linkLabel ?? "Explore all"} <ShopIcon name="arrow" /></Link>}
    </div>
  );
}

const categoryImages: Record<string, string> = {
  "spice-powders": "/shop/category-spice-powders.jpg",
  "chutney-powders": "/shop/category-chutney-powders.jpg",
  "kitchen-staples": "/shop/category-kitchen-staples.jpg",
};

export function ShopHomePage() {
  return (
    <>
      <section className={styles.shopHomeHero}>
        <div className={styles.shopHomeHeroVisual}>
          <Image src="/shop/shop-hero.jpg" alt="Artisanal spice pantry with stone-ground masalas and traditional cookware" fill priority sizes="100vw" />
          <div className={styles.shopHomeHeroOverlay} />
        </div>
        <div className={styles.shopHomeHeroCopy}>
          <span className={styles.eyebrow}>The Amma's Recipes pantry</span>
          <h1>Bring the taste of home to your everyday table.</h1>
          <p>Small-batch handcrafted spices and pantry staples made for everyday cooking.</p>
          <div className={styles.shopHomeHeroActions}>
            <Link className={styles.buttonPrimary} href="#best-sellers">Shop our favourites <ShopIcon name="arrow" /></Link>
            <Link className={styles.buttonText} href="/shop/all">Shop all products</Link>
          </div>
          <div className={styles.shopHomeHeroNote}><ShopIcon name="check" /> No artificial colours, flavours or preservatives</div>
        </div>
      </section>

      <section className={styles.shopHomeCategories}>
        <div className={styles.contentWidth}>
          <SectionHeading eyebrow="Find your flavour" title="Shop by category" copy="A little something for every meal." />
          <div className={styles.shopHomeCategoryGrid}>
            {categories.slice(1).map((category) => {
              const catImage = categoryImages[category.slug] ?? "/shop/category-spice-powders.jpg";
              return (
                <Link className={styles.shopHomeCategoryCard} href={`/collections/${category.slug}`} key={category.slug}>
                  <div className={styles.shopHomeCategoryImage}><Image src={catImage} alt={category.name + " ingredients"} fill sizes="(max-width: 700px) 90vw, 30vw" /></div>
                  <div className={styles.shopHomeCategoryCopy}><span>Explore the pantry</span><strong>{category.name}</strong><small>{category.description}</small><b>Shop category <ShopIcon name="arrow" /></b></div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className={styles.shopHomeFeatured} id="best-sellers">
        <div className={styles.contentWidth}>
          <SectionHeading eyebrow="From Amma's pantry" title="Everyday favourites" copy="Small-batch staples for the dishes that bring everyone to the table." href="/shop/all" linkLabel="View all products" />
          <div className={styles.shopHomeProductGrid}>{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        </div>
      </section>

      <section className={styles.shopHomeFeatureStory}>
        <div className={styles.shopHomeStoryImage}>
          <Image src="/shop/category-spice-powders.jpg" alt="Amma's authentic hand-ground spices and pantry essentials" fill sizes="(max-width: 700px) 100vw, 48vw" />
        </div>
        <div className={styles.shopHomeStoryCopy}>
          <span className={styles.eyebrow}>Pure &amp; traditional</span>
          <h2>Crafted without shortcuts, full of honest flavour.</h2>
          <p>Every spice blend and chutney powder is ground in small batches with sun-dried ingredients and time-tested methods-free from artificial additives.</p>
          <div className={styles.shopHomeStoryActions}>
            <Link className={styles.buttonPrimary} href="/shop/all">Explore all products <ShopIcon name="arrow" /></Link>
            <Link className={styles.buttonText} href="/collections/spice-powders">Browse spice powders</Link>
          </div>
        </div>
      </section>

      <section className={styles.shopHomeBenefits} aria-label="Shopping benefits">
        <div><span aria-hidden="true">✳</span><strong>Made with care</strong><small>Handcrafted with thoughtfully chosen ingredients</small></div>
        <div><ShopIcon name="bag" /><strong>Free delivery over ₹499</strong><small>A little extra goodness for bigger baskets</small></div>
        <div><ShopIcon name="check" /><strong>Easy to order</strong><small>Browse, add to bag and check out</small></div>
      </section>
    </>
  );
}

export function CatalogPage({ slug, query = "" }: { slug: string; query?: string }) {
  const { products: liveProducts } = useShop();
  const [liveQuery, setLiveQuery] = useState(query);
  const [sort, setSort] = useState("featured");

  useEffect(() => {
    setLiveQuery(query);
  }, [query]);

  useEffect(() => {
    function handleHeaderSearch(event: Event) {
      const detail = (event as CustomEvent<{ query?: string }>).detail;
      if (typeof detail?.query === "string") {
        setLiveQuery(detail.query);
      }
    }
    window.addEventListener("ammas-header-search", handleHeaderSearch);
    return () => window.removeEventListener("ammas-header-search", handleHeaderSearch);
  }, []);
  const [activeCategory, setActiveCategory] = useState("All");
  const [priceBand, setPriceBand] = useState("any");
  const [packFilters, setPackFilters] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const collection = categories.find((item) => item.slug === slug) ?? categories[0];
  const hasActiveFilters = activeCategory !== "All" || priceBand !== "any" || packFilters.length > 0;

  function toggleValue(list: string[], value: string, setter: (next: string[]) => void) {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  function clearAllFilters() {
    setActiveCategory("All");
    setPriceBand("any");
    setPackFilters([]);
    setSort("featured");
  }

  const visibleProducts = useMemo(() => {
    const normalizedQuery = liveQuery.trim().toLowerCase();
    const selected = liveProducts.filter((product) => {
      const matchesCollection = slug === "all" || product.category.toLowerCase() === collection.name.toLowerCase();
      const matchesCategory = activeCategory === "All" || product.category === activeCategory;
      const matchesQuery = !normalizedQuery || (product.name + " " + product.shortName + " " + product.description + " " + product.category + " " + product.ingredients).toLowerCase().includes(normalizedQuery);
      const matchesPrice = priceBand === "any"
        || (priceBand === "under-100" && product.price < 100)
        || (priceBand === "100-149" && product.price >= 100 && product.price < 150)
        || (priceBand === "150-plus" && product.price >= 150);
      const matchesPack = packFilters.length === 0 || packFilters.some((label) => product.packSizes.some((pack) => pack.label === label));
      return matchesCollection && matchesCategory && matchesQuery && matchesPrice && matchesPack;
    });
    if (sort === "price-low") return selected.sort((a, b) => a.price - b.price);
    if (sort === "price-high") return selected.sort((a, b) => b.price - a.price);
    return selected;
  }, [slug, collection.name, activeCategory, priceBand, packFilters, liveQuery, sort, liveProducts]);
  const heading = liveQuery ? "A few good things for “" + liveQuery + "”" : collection.name;
  const priceLabels: Record<string, string> = { "under-100": "Under ₹100", "100-149": "₹100–₹149", "150-plus": "₹150 & above" };

  return (
    <div className={styles.catalogPage}>
      <div className={styles.contentWidth}>
        <Breadcrumbs items={[{ label: query ? "Search" : collection.name }]} />
        <div className={styles.catalogIntro}>
          <h1>{heading}</h1>
          <p>{query ? "Thoughtful pantry favourites, chosen for the way you cook." : collection.description}</p>
        </div>
        <div className={styles.catalogToolbar}>
          <span>{visibleProducts.length} {visibleProducts.length === 1 ? "pantry favourite" : "pantry favourites"}</span>
          <div className={styles.catalogControls}>
            <button className={styles.filterToggle} type="button" onClick={() => setFiltersOpen((open) => !open)}>{filtersOpen ? "Hide filters" : "Filters"}</button>
            <div className={styles.sortControl}>
              <span>Sort by</span>
              <AnimatedSelect label="Sort by" value={sort} onChange={setSort} options={[
                { value: "featured", label: "Recommended" },
                { value: "price-low", label: "Price: low to high" },
                { value: "price-high", label: "Price: high to low" },
              ]} />
            </div>
          </div>
        </div>
        <div className={styles.catalogLayout}>
          <aside className={styles.filterPanel + (filtersOpen ? " " + styles.filterPanelOpen : "")}>
            <div className={styles.filterHeader}>
              <h2>Filters</h2>
              {hasActiveFilters && (
                <button className={styles.filterClearAll} type="button" onClick={clearAllFilters}>
                  CLEAR ALL
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <div className={styles.filterChips}>
                {activeCategory !== "All" && (
                  <button type="button" onClick={() => setActiveCategory("All")}>
                    <span>×</span> {activeCategory}
                  </button>
                )}
                {priceBand !== "any" && (
                  <button type="button" onClick={() => setPriceBand("any")}>
                    <span>×</span> {priceLabels[priceBand]}
                  </button>
                )}
                {packFilters.map((pack) => (
                  <button key={pack} type="button" onClick={() => toggleValue(packFilters, pack, setPackFilters)}>
                    <span>×</span> {pack}
                  </button>
                ))}
              </div>
            )}

            <details className={styles.filterGroup} open>
              <summary>CATEGORIES</summary>
              <div className={styles.filterCategoryTree}>
                <button
                  className={activeCategory === "All" ? styles.filterCategoryActive : styles.filterCategoryParent}
                  type="button"
                  onClick={() => setActiveCategory("All")}
                >
                  All pantry favourites
                </button>
                <div className={styles.filterCategoryChildren}>
                  {categories.slice(1).filter((category) => category.name !== "Kitchen Staples").map((category) => (
                    <button
                      className={activeCategory === category.name ? styles.filterCategoryActive : ""}
                      type="button"
                      key={category.slug}
                      onClick={() => setActiveCategory(category.name)}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
              </div>
            </details>

            <details className={styles.filterGroup} open>
              <summary>PRICE</summary>
              <div className={styles.filterCheckList}>
                {[
                  { value: "under-100", label: "Under ₹100" },
                  { value: "100-149", label: "₹100 – ₹149" },
                  { value: "150-plus", label: "₹150 & above" },
                ].map((option) => {
                  const checked = priceBand === option.value;
                  return (
                    <label key={option.value} className={styles.filterCheckItem}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setPriceBand(checked ? "any" : option.value)}
                      />
                      <span>{option.label}</span>
                    </label>
                  );
                })}
              </div>
            </details>

            <details className={styles.filterGroup} open>
              <summary>PACK SIZE</summary>
              <div className={styles.filterCheckList}>
                {["250 g", "500 g", "1 kg"].map((size) => (
                  <label key={size} className={styles.filterCheckItem}>
                    <input
                      type="checkbox"
                      checked={packFilters.includes(size)}
                      onChange={() => toggleValue(packFilters, size, setPackFilters)}
                    />
                    <span>{size}</span>
                  </label>
                ))}
              </div>
            </details>
          </aside>
          <div className={styles.catalogResults}>
            {visibleProducts.length > 0 ? (
              <div className={styles.productGrid}>
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    preferredPackLabel={packFilters.length === 1 ? packFilters[0] : undefined}
                  />
                ))}
              </div>
            ) : (
              <div className={styles.emptySearch}><span aria-hidden="true">✳</span><h2>Nothing on this shelf just yet.</h2><p>Try a different word or browse all the good things.</p><Link className={styles.buttonPrimary} href="/shop/all">Browse the pantry</Link></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductAccordionItem({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className={`${styles.productAccordion} ${open ? styles.productAccordionOpen : ""}`}>
      <button
        type="button"
        className={styles.accordionTrigger}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={styles.accordionHeading}>
          <span className={styles.accordionTitle}>{title}</span>
          <small className={styles.accordionSub}>{subtitle}</small>
        </span>
        <span className={styles.accordionChevron} aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      <div className={styles.accordionBodyWrap}>
        <div className={styles.accordionBody}>{children}</div>
      </div>
    </div>
  );
}

function CompareDropdown({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: string;
  options: PantryProduct[];
  onChange: (id: string) => void;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const selected = options.find((item) => item.id === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleEsc(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className={`${styles.compareDropdown} ${open ? styles.compareDropdownOpen : ""}`}>
      <button
        type="button"
        className={styles.compareSelectBtn}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={styles.compareSelectText}>{selected?.name}</span>
        <span className={styles.compareSelectChevron} aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      <div className={styles.compareMenu} role="listbox" aria-label={ariaLabel}>
        {options.map((item) => {
          const isSelected = item.id === value;
          return (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={`${styles.compareOption} ${isSelected ? styles.compareOptionActive : ""}`}
              onClick={() => {
                onChange(item.id);
                setOpen(false);
              }}
            >
              <span>{item.name}</span>
              {isSelected && <ShopIcon name="check" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ProductPage({ productId }: { productId: string }) {
  const { items, addToCart, wishlist, toggleWishlist, servicePin, saveServicePin, getProduct, products: liveProducts, isAuthenticated } = useShop();
  const product = getProduct(productId);
  const router = useRouter();
  const [packSize, setPackSize] = useState(product?.packSizes[1].label ?? "500 g");
  const [quantity, setQuantity] = useState(1);
  const [image, setImage] = useState(product?.image ?? "");
  const [guideOpen, setGuideOpen] = useState(false);
  const [guidePlaying, setGuidePlaying] = useState(false);
  const [guideStep, setGuideStep] = useState(0);
  const [originOpen, setOriginOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [animatingAdd, setAnimatingAdd] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [detectedPlace, setDetectedPlace] = useState("");
  const [productReviews, setProductReviews] = useState<Array<{
    id: string;
    author_name: string;
    location?: string;
    rating: number;
    quote: string;
    created_at?: string;
  }>>([]);
  const [reviewsLoaded, setReviewsLoaded] = useState(false);

  const guideSteps = product ? [
    { title: "Gather your favourites", copy: `Set out ${product.shortName.toLowerCase()} and the ingredients for the dish you love.` },
    { title: "Let the flavour bloom", copy: "Warm your pan, then add a small spoonful at the right moment." },
    { title: "Taste, finish and share", copy: "Bring everything together, taste as you go and serve while warm." },
  ] : [];

  useEffect(() => {
    if (!product || !guideOpen || !guidePlaying) return;
    const interval = window.setInterval(() => setGuideStep((step) => (step + 1) % guideSteps.length), 4500);
    return () => window.clearInterval(interval);
  }, [guideOpen, guidePlaying, guideSteps.length, product]);

  useEffect(() => {
    if (!product) return;
    let cancelled = false;
    setReviewsLoaded(false);
    fetch(`/api/reviews?product=${encodeURIComponent(product.name)}`)
      .then((r) => (r.ok ? r.json() : { reviews: [] }))
      .then((data: { reviews?: typeof productReviews }) => {
        if (!cancelled && Array.isArray(data.reviews)) {
          setProductReviews(data.reviews);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReviewsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [product]);

  if (!product) return null;
  const selectedPack = product.packSizes.find((pack) => pack.label === packSize) ?? product.packSizes[1];
  const isProductInCart = items.some((item) => item.productId === productId && item.packSize === selectedPack.label);
  const reviewCount = productReviews.length;
  const averageRating = reviewCount > 0
    ? Number((productReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / reviewCount).toFixed(1))
    : 0;
  const filledStars = Math.round(averageRating);
  const starDisplay = reviewCount > 0
    ? "★".repeat(filledStars) + "☆".repeat(Math.max(0, 5 - filledStars))
    : "☆☆☆☆☆";

  const deliveryEstimate = useMemo(() => {
    if (!/^[1-9]\d{5}$/.test(servicePin)) return null;
    const prefix3 = servicePin.slice(0, 3);
    const prefix2 = Number(servicePin.slice(0, 2));
    let minDays = 4;
    let maxDays = 6;
    if (prefix3 === "574" || prefix3 === "575") {
      minDays = 1;
      maxDays = 2;
    } else if (prefix2 >= 56 && prefix2 <= 59) {
      minDays = 2;
      maxDays = 3;
    } else if (prefix2 >= 60 && prefix2 <= 69) {
      minDays = 2;
      maxDays = 4;
    } else if ((prefix2 >= 40 && prefix2 <= 44) || (prefix2 >= 50 && prefix2 <= 53)) {
      minDays = 3;
      maxDays = 5;
    }

    const addBusinessDays = (start: Date, count: number) => {
      const d = new Date(start);
      let remaining = count;
      while (remaining > 0) {
        d.setDate(d.getDate() + 1);
        if (d.getDay() !== 0 && d.getDay() !== 6) remaining--;
      }
      return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    };

    const now = new Date();
    const earliest = addBusinessDays(now, minDays);
    const latest = addBusinessDays(now, maxDays);
    return {
      window: `${minDays}–${maxDays} business days`,
      dateRange: `${earliest} – ${latest}`,
    };
  }, [servicePin]);

  function detectCurrentLocation() {
    if (locating) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError("Geolocation is not supported in this browser.");
      return;
    }
    setLocating(true);
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&addressdetails=1`
          );
          if (!res.ok) throw new Error("Reverse geocode failed");
          const data = (await res.json()) as {
            address?: {
              postcode?: string;
              city?: string;
              town?: string;
              village?: string;
              state_district?: string;
              state?: string;
            };
          };
          const rawPostcode = data.address?.postcode?.replace(/\D/g, "").slice(0, 6) ?? "";
          const place =
            data.address?.city ||
            data.address?.town ||
            data.address?.village ||
            data.address?.state_district ||
            data.address?.state ||
            "";
          if (/^[1-9]\d{5}$/.test(rawPostcode)) {
            saveServicePin(rawPostcode);
            setDetectedPlace(place);
          } else {
            setLocationError("Couldn’t find a 6-digit PIN for your location. Please enter it manually.");
          }
        } catch {
          setLocationError("Unable to fetch address details. Please enter your 6-digit PIN.");
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError("Location access denied. Please allow location or enter your 6-digit PIN.");
        } else {
          setLocationError("Unable to detect your location. Please enter your 6-digit PIN.");
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }
  const related = liveProducts.filter((item) => item.id !== product.id && product.pairsWith.includes(item.name)).slice(0, 3);

  function addAndShowBag(goToCart: boolean) {
    if (!isAuthenticated) {
      addToCart(productId, selectedPack.label, quantity);
      return;
    }
    if (isAdding) return;
    setIsAdding(true);
    window.setTimeout(() => {
      addToCart(productId, selectedPack.label, quantity);
      setIsAdding(false);
      setAdded(true);
      setAnimatingAdd(true);
      window.setTimeout(() => setAnimatingAdd(false), 1200);
      if (goToCart) router.push("/cart");
    }, 450);
  }

  return (
    <div className={styles.productPage}>
      <div className={styles.contentWidth}>
        <Breadcrumbs items={[{ label: product.category, href: "/collections/" + product.category.toLowerCase().replaceAll(" ", "-") }, { label: product.name }]} />
        <section className={styles.productDetail}>
          <div className={styles.gallery}>
            <div className={styles.galleryMain}>
              {/* <span className={styles.galleryLabel}>{product.label}</span> */}
              <Image src={image} alt={product.imageAlt} fill priority sizes="(max-width: 800px) 100vw, 50vw" />
              {/* <span className={styles.galleryDoodle} aria-hidden="true">✳</span> */}
            </div>
            <div className={styles.galleryThumbs}>
              {Array.from(
                new Set(
                  [
                    product.image,
                    ...(Array.isArray(product.images) ? product.images : []),
                    product.secondaryImage,
                  ].filter((u): u is string => Boolean(u && u.trim()))
                )
              ).map((thumbUrl, idx) => (
                <button
                  key={thumbUrl + idx}
                  className={image === thumbUrl ? styles.thumbSelected : ""}
                  type="button"
                  onClick={() => setImage(thumbUrl)}
                  aria-label={`View ${product.name} photo ${idx + 1}`}
                >
                  <Image src={thumbUrl} alt="" fill sizes="84px" />
                </button>
              ))}
            </div>
          </div>
          <div className={styles.productCopy}>
            <span className={styles.eyebrow}>{product.category}</span>
            <div className={styles.productTitleRow}>
              <h1>{product.name}</h1>
              <button
                className={`${styles.productSaveButton} ${wishlist.includes(product.id) ? styles.productSaveButtonSaved : ""}`}
                type="button"
                aria-label={wishlist.includes(product.id) ? "Remove from favourites" : "Save to favourites"}
                title={wishlist.includes(product.id) ? "Saved to favourites" : "Save to favourites"}
                aria-pressed={wishlist.includes(product.id)}
                onClick={() => toggleWishlist(product.id)}
              >
                <ShopIcon name="heart" />
              </button>
            </div>
            <p className={styles.productDescription}>{product.description}</p>
            <div className={styles.reviewLine}>
              <span aria-hidden="true">{starDisplay}</span>
              <span>
                {!reviewsLoaded
                  ? "Loading reviews…"
                  : reviewCount > 0
                    ? `${averageRating.toFixed(1)} · ${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}`
                    : "No reviews yet"}
              </span>
            </div>
            <div className={styles.detailPrice}>{formatPrice(selectedPack.price)} <span> / {selectedPack.label}</span></div>
            <p className={styles.taxNote}>Inclusive of all taxes</p>
            <div className={styles.packSelector}>
              <span>Choose your pack</span>
              <div>{product.packSizes.map((pack) => <button className={packSize === pack.label ? styles.packSelected : ""} key={pack.label} type="button" onClick={() => { setPackSize(pack.label); setAdded(false); }}><strong>{pack.label}</strong><small>{formatPrice(pack.price)}</small></button>)}</div>
            </div>

            <div className={styles.deliveryDetailsCard}>
              <h2 className={styles.deliveryDetailsTitle}>Delivery details</h2>
              <div className={styles.deliveryRows}>
                <div className={styles.deliveryRow}>
                  <ShopIcon name="pin" />
                  <div className={styles.deliveryRowBody}>
                    <div className={styles.deliveryPinLine}>
                      <span>
                        {servicePin.length === 6
                          ? `Delivering to ${detectedPlace ? `${detectedPlace} (${servicePin})` : servicePin}`
                          : "Check delivery location"}
                      </span>
                      <div className={styles.deliveryPinActions}>
                        <input
                          className={styles.deliveryPinInput}
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="Enter 6-digit PIN"
                          aria-label="Enter 6-digit delivery PIN code"
                          value={servicePin}
                          onChange={(event) => {
                            setDetectedPlace("");
                            setLocationError("");
                            saveServicePin(event.target.value.replace(/\D/g, ""));
                          }}
                        />
                        <button
                          type="button"
                          className={styles.deliveryLocateBtn}
                          onClick={detectCurrentLocation}
                          disabled={locating}
                        >
                          {locating ? "Detecting…" : "Use current location"}
                        </button>
                      </div>
                    </div>
                    {locationError ? (
                      <p className={styles.deliveryErrorLine} role="alert">{locationError}</p>
                    ) : deliveryEstimate ? (
                      <p className={styles.deliveryEstimateLine} role="status">
                        Estimated delivery in <strong>{deliveryEstimate.window}</strong> ({deliveryEstimate.dateRange})
                      </p>
                    ) : (
                      <p className={styles.deliveryHintLine}>
                        Enter your 6-digit PIN or use your current location to see the estimated delivery time.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.productTrust}>
              <div><span className={styles.trustBadge}>FSSAI</span><span>Food safety details on pack</span></div>
              <button type="button" onClick={() => setOriginOpen((open) => !open)} aria-expanded={originOpen}><ShopIcon name="pin" /><span>Trace product origin</span></button>
              <div><ShopIcon name="check" /><span>Cash on Delivery available</span></div>
            </div>
            {originOpen && <div className={styles.tracePanel} role="region" aria-label="Product origin details"><span className={styles.eyebrow}>From a thoughtful kitchen</span><h3>{product.origin}</h3><p><strong>Ingredients:</strong> {product.ingredients}</p><p>For this preview, the lot record is illustrative. Check the printed batch code on your pack for its live traceability details.</p></div>}

            <ProductAccordionItem
              title="Product highlights"
              subtitle="Key features, pack specs and storage"
            >
              <ul className={styles.accordionList}>
                <li><strong>Category:</strong> {product.category}</li>
                <li><strong>Selected pack:</strong> {selectedPack.label}</li>
                <li><strong>Origin:</strong> {product.origin}</li>
                <li><strong>Purity:</strong> No artificial colours, flavours or preservatives</li>
                <li><strong>Storage:</strong> Keep in a cool, dry place and seal well after use</li>
              </ul>
            </ProductAccordionItem>

            <ProductAccordionItem
              title="All details"
              subtitle="Ingredients, description and FSSAI details"
            >
              <p>{product.description}</p>
              <p><strong>What’s inside:</strong> {product.ingredients}.</p>
              <p>FSSAI licence (21220204000647) and complete batch details are printed on the sealed pack.</p>
            </ProductAccordionItem>

            <ProductAccordionItem
              title="Ratings and reviews"
              subtitle={
                reviewCount > 0
                  ? `${averageRating.toFixed(1)} ★ based on ${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}`
                  : "No customer reviews yet"
              }
            >
              {reviewCount > 0 ? (
                <>
                  <p><strong>{averageRating.toFixed(1)} / 5 ★</strong> — {reviewCount} verified {reviewCount === 1 ? "review" : "reviews"} for {product.name}.</p>
                  {productReviews.map((rev) => (
                    <p key={rev.id}>
                      “{rev.quote}” — <strong>{rev.author_name}</strong>{rev.location ? `, ${rev.location}` : ""} ({rev.rating} ★)
                    </p>
                  ))}
                </>
              ) : (
                <p>No reviews for {product.name} yet. Order and share your experience from your account.</p>
              )}
            </ProductAccordionItem>

            <ProductAccordionItem
              title="Delivery & returns"
              subtitle="Shipping timeline and return policy"
            >
              <p>Delivery availability and timing are confirmed at checkout. If anything does not feel right, visit your account to start a return request.</p>
            </ProductAccordionItem>

            <div className={styles.stickyPurchaseBar}>
              <div className={styles.purchaseRow}>
                <div className={styles.quantityControl} aria-label="Quantity">
                  <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity">−</button>
                  <span aria-live="polite">{quantity}</span>
                  <button type="button" onClick={() => setQuantity((value) => Math.min(10, value + 1))} aria-label="Increase quantity">+</button>
                </div>
                {added || isProductInCart ? (
                  <button
                    className={`${styles.buttonOutline} ${animatingAdd ? styles.buttonAdded : ""}`}
                    type="button"
                    onClick={() => openCartOrNavigate((href) => router.push(href))}
                  >
                    {animatingAdd ? (
                      <span className={`${styles.btnAddContent} ${styles.btnCheckPop}`}>
                        <span aria-hidden="true">✓</span> Added
                      </span>
                    ) : (
                      <>
                        Go to cart <ShopIcon name="arrow" />
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    className={styles.buttonOutline}
                    type="button"
                    disabled={isAdding}
                    aria-busy={isAdding}
                    onClick={() => addAndShowBag(false)}
                  >
                    {isAdding ? (
                      <span className={styles.btnAddContent}>
                        <span className={styles.btnSpinner} aria-hidden="true" />
                        Adding…
                      </span>
                    ) : (
                      <>
                        Add to cart <ShopIcon name="bag" />
                      </>
                    )}
                  </button>
                )}
                <button
                  className={styles.buttonPrimary}
                  type="button"
                  onClick={() => {
                    if (!isAuthenticated) {
                      addToCart(productId, selectedPack.label, quantity);
                      return;
                    }
                    if (!isProductInCart) {
                      addToCart(productId, selectedPack.label, quantity);
                    }
                    router.push("/checkout");
                  }}
                >
                  Buy now <ShopIcon name="arrow" />
                </button>
              </div>
              {added && <p className={styles.successLine} role="status"><ShopIcon name="check" /> Added to your bag. <Link href="/cart">View bag</Link></p>}
            </div>
          </div>
        </section>

        <section className={styles.ammasTip}>
          <div className={styles.tipMark}>“</div>
          <div><span className={styles.eyebrow}>A little tip from Amma</span><p>{product.ammaTip}</p></div>
          <span className={styles.tipLeaf} aria-hidden="true">✿</span>
        </section>

        {/* <section className={styles.howTo}>
          <div className={styles.howToArt}><div className={styles.howToProduct}><Image src={product.secondaryImage} alt="" fill sizes="(max-width: 700px) 80vw, 360px" /></div><span className={styles.playMark} aria-hidden="true">▶</span></div>
          <div className={styles.howToCopy}>
            <span className={styles.eyebrow}>Made for your kitchen</span>
            <h2>A little inspiration for your next meal.</h2>
            <p>See how this pantry favourite brings a little more flavour to the dishes you already love.</p>
            <button className={styles.buttonOutline} type="button" onClick={() => { setGuideOpen((open) => !open); setGuidePlaying(false); }}>{guideOpen ? "Close cooking guide" : "Play Amma’s cooking guide"} <ShopIcon name="arrow" /></button>
            {guideOpen && (
              <div className={styles.cookingGuide} role="region" aria-label="Interactive cooking guide">
                <div className={styles.guideVisual}>
                  <span className={styles.guideCounter}>0{guideStep + 1} / 03</span>
                  <div className={styles.guideSteam} aria-hidden="true"><i /><i /><i /></div>
                  <div className={styles.guidePan} aria-hidden="true"><span>✳</span><span>⌁</span></div>
                  <div className={styles.guidePack}><Image src={product.image} alt="" fill sizes="92px" /></div>
                  <p className={styles.guideCaption} aria-live="polite"><strong>{guideSteps[guideStep].title}</strong><span>{guideSteps[guideStep].copy}</span></p>
                </div>
                <div className={styles.guideControls}>
                  <button type="button" aria-label="Previous cooking step" onClick={() => { setGuidePlaying(false); setGuideStep((step) => (step + guideSteps.length - 1) % guideSteps.length); }}>←</button>
                  <button type="button" className={styles.guidePlay} onClick={() => setGuidePlaying((playing) => !playing)}>{guidePlaying ? "Pause" : "Play"}</button>
                  <button type="button" aria-label="Next cooking step" onClick={() => { setGuidePlaying(false); setGuideStep((step) => (step + 1) % guideSteps.length); }}>→</button>
                  <div className={styles.guideProgress} aria-label={`Step ${guideStep + 1} of ${guideSteps.length}`}>{guideSteps.map((step, index) => <button type="button" key={step.title} className={index === guideStep ? styles.guideProgressActive : ""} aria-label={`Go to step ${index + 1}`} onClick={() => { setGuidePlaying(false); setGuideStep(index); }} />)}</div>
                </div>
                <small className={styles.guideNote}>A little interactive cooking walkthrough for this preview.</small>
              </div>
            )}
          </div>
        </section> */}

        <section className={styles.faqSection}>
          <SectionHeading eyebrow="" title="Questions from the kitchen" />
          <div className={styles.faqList}>
            <details><summary>How should I store this product?</summary><p>Keep it in a cool, dry place and close the pack well after each use. Follow the storage notes printed on your pack.</p></details>
            <details><summary>How much should I use?</summary><p>Start with a small spoonful and adjust to suit your taste. Amma’s tip above is a good place to begin.</p></details>
            <details><summary>Can I see the full ingredient information?</summary><p>Yes. The complete ingredient and product information is available on the product pack.</p></details>
          </div>
        </section>

        <section className={styles.relatedSection}>
          <SectionHeading eyebrow="" title="A few things that go well with it" href="/shop/all" />
          <div className={styles.productGrid}>{related.map((item) => <ProductCard key={item.id} product={item} compact />)}</div>
        </section>
      </div>
    </div>
  );
}

export function TrustStrip() {
  return <div className={styles.trustStrip}><span><ShopIcon name="check" /> Family recipes</span><span><ShopIcon name="check" /> Thoughtful ingredients</span><span><ShopIcon name="check" /> Tracked delivery</span></div>;
}
