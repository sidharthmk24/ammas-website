"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { SiteHeader } from "../components/site-header";
import { SiteFooter } from "../components/site-footer";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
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

export function ShopHeader({ homeHref }: { homeHref?: string }) {
  const { itemCount, wishlist, isAuthenticated, openLoginModal, profile } = useShop();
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
                  {(profile.name || "A").trim().charAt(0).toUpperCase()}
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

export function LoginModal() {
  const { loginModalOpen, closeLoginModal, login, isAuthenticated } = useShop();
  const [identifier, setIdentifier] = useState("");
  const [name, setName] = useState("");
  const [step, setStep] = useState<"id" | "otp">("id");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (loginModalOpen) {
      setStep("id");
      setOtp("");
      setError("");
      const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(timer);
    }
  }, [loginModalOpen]);

  useEffect(() => {
    function onKeyDown(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape" && loginModalOpen) {
        closeLoginModal();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [loginModalOpen, closeLoginModal]);

  if (!loginModalOpen || isAuthenticated) return null;

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    const clean = identifier.trim();
    if (!clean) {
      setError("Please enter your mobile number or email address.");
      return;
    }
    const isEmail = clean.includes("@");
    const isPhone = clean.replace(/\D/g, "").length >= 10;
    if (!isEmail && !isPhone) {
      setError("Please enter a valid 10-digit mobile number or email address.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: clean }),
      });
      const data = await res.json();
      if (data.success) {
        setStep("otp");
        if (data.verificationCode) {
          setOtp(data.verificationCode);
        }
      } else {
        setError(data.error || "Failed to send verification code.");
      }
    } catch {
      setError("Network error while sending verification code.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    if (!otp.trim()) {
      setError("Please enter the verification code.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: identifier, code: otp, name }),
      });
      const data = await res.json();
      if (data.success) {
        login({ identifier, name });
      } else {
        setError(data.error || "Invalid or expired verification code.");
      }
    } catch {
      setError("Failed to verify code.");
    } finally {
      setLoading(false);
    }
  }

  function handleQuickDemo(demoName: string, demoId: string) {
    login({ identifier: demoId, name: demoName });
  }

  return (
    <div className={styles.loginModalOverlay} onClick={closeLoginModal}>
      <div
        className={styles.loginModal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className={styles.loginModalClose}
          type="button"
          onClick={closeLoginModal}
          aria-label="Close sign in dialog"
        >
          ✕
        </button>

        <div className={styles.loginModalHeader}>
          <span className={styles.loginModalBadge}>From Amma’s kitchen</span>
          <h2 id="login-modal-title">
            {step === "id" ? "Sign in to your kitchen" : "Enter verification code"}
          </h2>
          <p>
            {step === "id"
              ? "Access your live spice dispatches, previous orders, and kitchen pantry favourites."
              : `We sent a quick 4-digit code to ${identifier}. Enter it below to step into your pantry.`}
          </p>
        </div>

        {step === "id" ? (
          <form className={styles.loginModalForm} onSubmit={handleSendOtp}>
            <label className={styles.loginLabel}>
              <span>Mobile number or Email address</span>
              <input
                ref={inputRef}
                type="text"
                autoComplete="username"
                placeholder="e.g. 98765 43210 or name@gmail.com"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setError("");
                }}
                required
              />
            </label>

            <label className={styles.loginLabel}>
              <span>Your name <small>(optional)</small></span>
              <input
                type="text"
                autoComplete="name"
                placeholder="How shall Amma call you?"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            {error && <p className={styles.loginError} role="alert">{error}</p>}

            <button
              type="submit"
              className={styles.buttonPrimary}
              disabled={loading}
              style={{ width: "100%", justifyContent: "center" }}
            >
              {loading ? "Sending code..." : "Continue to Amma’s kitchen"} <ShopIcon name="arrow" />
            </button>

            <div className={styles.loginDemoSection}>
              <span className={styles.loginDemoLabel}>Quick preview sign-in:</span>
              <div className={styles.loginDemoChips}>
                <button
                  type="button"
                  className={styles.loginDemoChip}
                  onClick={() => handleQuickDemo("Priya Raman", "98401 23456")}
                >
                  Sign in as Priya
                </button>
                <button
                  type="button"
                  className={styles.loginDemoChip}
                  onClick={() => handleQuickDemo("Karthik S.", "karthik@example.com")}
                >
                  Sign in as Karthik
                </button>
              </div>
            </div>

            <p className={styles.loginTrustNote}>
              <span>🔒</span> We keep your details private for delivery updates and recipes only.
            </p>
          </form>
        ) : (
          <form className={styles.loginModalForm} onSubmit={handleVerifyOtp}>
            <label className={styles.loginLabel}>
              <span>4-digit verification code</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 4-digit OTP"
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value);
                  setError("");
                }}
                autoFocus
                required
              />
              <small className={styles.loginOtpHint}>
                Test code is pre-filled: <strong>1234</strong>
              </small>
            </label>

            {error && <p className={styles.loginError} role="alert">{error}</p>}

            <button
              type="submit"
              className={styles.buttonPrimary}
              style={{ width: "100%", justifyContent: "center" }}
            >
              Verify & Sign in <ShopIcon name="check" />
            </button>

            <button
              type="button"
              className={styles.loginBackLink}
              onClick={() => {
                setStep("id");
                setError("");
              }}
            >
              ← Use a different mobile or email
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ShopChrome({ children, homeHref }: { children: ReactNode; homeHref?: string }) {
  const pathname = usePathname();
  const useMainSiteChrome = pathname === "/shop/all";

  return (
    <div className={styles.shopRoot}>
      {useMainSiteChrome ? <SiteHeader /> : <ShopHeader homeHref={homeHref} />}
      <main className={styles.shopMain}>{children}</main>
      {useMainSiteChrome ? <SiteFooter /> : <ShopFooter homeHref={homeHref} />}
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

export function ProductCard({ product, compact = false }: { product: PantryProduct; compact?: boolean }) {
  const { addToCart, wishlist, toggleWishlist } = useShop();
  const firstPack = product.packSizes[1];
  const isSaved = wishlist.includes(product.id);
  const [justAdded, setJustAdded] = useState(false);

  function handleAdd() {
    addToCart(product.id, firstPack.label);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  }

  return (
    <article className={styles.productCard}>
      <div className={styles.productCardImage}>
        <Link href={"/products/" + product.id} aria-label={"View " + product.name}>
          <Image src={product.image} alt={product.imageAlt} fill sizes="(max-width: 640px) 46vw, (max-width: 1000px) 30vw, 270px" />
        </Link>
        {/* <span className={styles.productLabel}>{product.label}</span> */}
        <button className={styles.wishButton + (isSaved ? " " + styles.wishButtonSaved : "")} type="button" onClick={() => toggleWishlist(product.id)} aria-label={(isSaved ? "Remove " : "Save ") + product.name + (isSaved ? " from saved favourites" : " to saved favourites")} aria-pressed={isSaved}><ShopIcon name="heart" /></button>
      </div>
      <div className={styles.productCardInfo}>
        <span className={styles.productCategory}>{product.category}</span>
        <Link className={styles.productCardName} href={"/products/" + product.id}>{product.name}</Link>
        <div className={styles.productPriceRow}>
          <span>{formatPrice(firstPack.price)} <small>/ {firstPack.label}</small></span>
          <button
            className={`${styles.addSmall} ${justAdded ? styles.addSmallAdded : ""}`}
            type="button"
            onClick={handleAdd}
            aria-label={"Add " + product.name + " to bag"}
          >
            {justAdded ? (
              <>Added <span aria-hidden="true">✓</span></>
            ) : (
              <>Add <span aria-hidden="true">+</span></>
            )}
          </button>
        </div>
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
  const { servicePin, saveServicePin } = useShop();
  const [sort, setSort] = useState("featured");
  const [activeCategory, setActiveCategory] = useState("All");
  const [priceBand, setPriceBand] = useState("any");
  const [packFilters, setPackFilters] = useState<string[]>([]);
  const [originFilters, setOriginFilters] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const collection = categories.find((item) => item.slug === slug) ?? categories[0];
  const hasActiveFilters = activeCategory !== "All" || priceBand !== "any" || packFilters.length > 0 || originFilters.length > 0;

  function toggleValue(list: string[], value: string, setter: (next: string[]) => void) {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  function clearAllFilters() {
    setActiveCategory("All");
    setPriceBand("any");
    setPackFilters([]);
    setOriginFilters([]);
    setSort("featured");
  }

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const selected = products.filter((product) => {
      const matchesCollection = slug === "all" || product.category.toLowerCase() === collection.name.toLowerCase();
      const matchesCategory = activeCategory === "All" || product.category === activeCategory;
      const matchesQuery = !normalizedQuery || (product.name + " " + product.shortName + " " + product.description + " " + product.category + " " + product.ingredients).toLowerCase().includes(normalizedQuery);
      const matchesPrice = priceBand === "any"
        || (priceBand === "under-100" && product.price < 100)
        || (priceBand === "100-149" && product.price >= 100 && product.price < 150)
        || (priceBand === "150-plus" && product.price >= 150);
      const matchesPack = packFilters.length === 0 || packFilters.some((label) => product.packSizes.some((pack) => pack.label === label));
      const matchesOrigin = originFilters.length === 0 || originFilters.some((origin) =>
        (origin === "coastal" && product.origin.toLowerCase().includes("coastal karnataka"))
        || (origin === "everyday" && product.origin.toLowerCase().includes("everyday home"))
      );
      return matchesCollection && matchesCategory && matchesQuery && matchesPrice && matchesPack && matchesOrigin;
    });
    if (sort === "price-low") return selected.sort((a, b) => a.price - b.price);
    if (sort === "price-high") return selected.sort((a, b) => b.price - a.price);
    return selected;
  }, [slug, collection.name, activeCategory, priceBand, packFilters, originFilters, query, sort]);
  const heading = query ? "A few good things for “" + query + "”" : collection.name;
  const priceLabels: Record<string, string> = { "under-100": "Under ₹100", "100-149": "₹100–₹149", "150-plus": "₹150 & above" };
  const originLabels: Record<string, string> = { coastal: "Coastal Karnataka", everyday: "Everyday kitchen" };

  return (
    <div className={styles.catalogPage}>
      <div className={styles.contentWidth}>
        <Breadcrumbs items={[{ label: query ? "Search" : collection.name }]} />
        <div className={styles.catalogIntro}>
          <h1>{heading}</h1>
          <p>{query ? "Thoughtful pantry favourites, chosen for the way you cook." : collection.description}</p>
        </div>
        <div className={styles.catalogToolbar}>
          <span>{visibleProducts.length} pantry favourites</span>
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
                {originFilters.map((origin) => (
                  <button key={origin} type="button" onClick={() => toggleValue(originFilters, origin, setOriginFilters)}>
                    <span>×</span> {originLabels[origin]}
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
                  {categories.slice(1).map((category) => (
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

            <details className={styles.filterGroup} open>
              <summary>FROM THE KITCHEN</summary>
              <div className={styles.filterCheckList}>
                {[
                  { value: "coastal", label: "Coastal Karnataka" },
                  { value: "everyday", label: "Everyday kitchen" },
                ].map((origin) => (
                  <label key={origin.value} className={styles.filterCheckItem}>
                    <input
                      type="checkbox"
                      checked={originFilters.includes(origin.value)}
                      onChange={() => toggleValue(originFilters, origin.value, setOriginFilters)}
                    />
                    <span>{origin.label}</span>
                  </label>
                ))}
              </div>
            </details>

            <details className={styles.filterGroup} open>
              <summary>DELIVERY PIN</summary>
              <div className={styles.filterPinWrap}>
                <input
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit PIN"
                  aria-label="Delivery PIN"
                  value={servicePin}
                  onChange={(event) => saveServicePin(event.target.value.replace(/\D/g, ""))}
                />
              </div>
            </details>

            <div className={styles.filterNote}><span>From the coast</span><p>Family recipes and familiar flavours from Karnataka.</p></div>
          </aside>
          <div className={styles.catalogResults}>
            {visibleProducts.length > 0 ? (
              <div className={styles.productGrid}>{visibleProducts.map((product) => <ProductCard key={product.id} product={product} />)}</div>
            ) : (
              <div className={styles.emptySearch}><span aria-hidden="true">✳</span><h2>Nothing on this shelf just yet.</h2><p>Try a different word or browse all the good things.</p><Link className={styles.buttonPrimary} href="/shop/all">Browse the pantry</Link></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductPage({ productId }: { productId: string }) {
  const product = productById(productId);
  const { addToCart, wishlist, toggleWishlist, servicePin, saveServicePin } = useShop();
  const router = useRouter();
  const [packSize, setPackSize] = useState(product?.packSizes[1].label ?? "500 g");
  const [quantity, setQuantity] = useState(1);
  const [image, setImage] = useState(product?.image ?? "");
  const [guideOpen, setGuideOpen] = useState(false);
  const [guidePlaying, setGuidePlaying] = useState(false);
  const [guideStep, setGuideStep] = useState(0);
  const [originOpen, setOriginOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const [animatingAdd, setAnimatingAdd] = useState(false);
  const otherProducts = products.filter((item) => item.id !== productId);
  const initialRelated = product ? products.filter((item) => item.id !== product.id && product.pairsWith.includes(item.name)) : [];
  const [compareTwoId, setCompareTwoId] = useState(initialRelated[0]?.id ?? otherProducts[0]?.id ?? productId);
  const [compareThreeId, setCompareThreeId] = useState(initialRelated[1]?.id ?? otherProducts[1]?.id ?? otherProducts[0]?.id ?? productId);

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

  if (!product) return null;
  const selectedPack = product.packSizes.find((pack) => pack.label === packSize) ?? product.packSizes[1];
  const related = products.filter((item) => item.id !== product.id && product.pairsWith.includes(item.name)).slice(0, 3);
  const compareTwo = productById(compareTwoId) ?? product;
  const compareThree = productById(compareThreeId) ?? product;
  const compareColumns = [product, compareTwo, compareThree];
  const packLabels = ["250 g", "500 g", "1 kg"];

  function addAndShowBag(goToCart: boolean) {
    addToCart(productId, selectedPack.label, quantity);
    setAdded(true);
    setAnimatingAdd(true);
    window.setTimeout(() => setAnimatingAdd(false), 1200);
    if (goToCart) router.push("/cart");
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
              <button className={image === product.image ? styles.thumbSelected : ""} type="button" onClick={() => setImage(product.image)} aria-label="View product pack"><Image src={product.image} alt="" fill sizes="84px" /></button>
              <button className={image === product.secondaryImage ? styles.thumbSelected : ""} type="button" onClick={() => setImage(product.secondaryImage)} aria-label="View product ingredients"><Image src={product.secondaryImage} alt="" fill sizes="84px" /></button>
            </div>
          </div>
          <div className={styles.productCopy}>
            <span className={styles.eyebrow}>{product.category}</span>
            <h1>{product.name}</h1>
            <p className={styles.productDescription}>{product.description}</p>
            <div className={styles.reviewLine}><span aria-hidden="true">★★★★★</span><span>Made with care, loved at home</span></div>
            <div className={styles.detailPrice}>{formatPrice(selectedPack.price)} <span> / {selectedPack.label}</span></div>
            <p className={styles.taxNote}>Inclusive of all taxes</p>
            <button className={`${styles.productSaveButton} ${wishlist.includes(product.id) ? styles.productSaveButtonSaved : ""}`} type="button" aria-pressed={wishlist.includes(product.id)} onClick={() => toggleWishlist(product.id)}>
              <ShopIcon name="heart" /> {wishlist.includes(product.id) ? "Saved to favourites" : "Save for later"}
            </button>
            <div className={styles.packSelector}>
              <span>Choose your pack</span>
              <div>{product.packSizes.map((pack) => <button className={packSize === pack.label ? styles.packSelected : ""} key={pack.label} type="button" onClick={() => setPackSize(pack.label)}><strong>{pack.label}</strong><small>{formatPrice(pack.price)}</small></button>)}</div>
            </div>
            <div className={styles.purchaseRow}>
              <div className={styles.quantityControl} aria-label="Quantity">
                <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity">−</button>
                <span aria-live="polite">{quantity}</span>
                <button type="button" onClick={() => setQuantity((value) => Math.min(10, value + 1))} aria-label="Increase quantity">+</button>
              </div>
              <button
                className={`${styles.buttonPrimary} ${animatingAdd ? styles.buttonAdded : ""}`}
                type="button"
                onClick={() => addAndShowBag(false)}
              >
                {animatingAdd ? (
                  <>Added to bag <ShopIcon name="check" /></>
                ) : (
                  <>Add to bag <ShopIcon name="bag" /></>
                )}
              </button>
            </div>
            <button className={styles.buyNow} type="button" onClick={() => addAndShowBag(true)}>Buy it now</button>
            {added && <p className={styles.successLine} role="status"><ShopIcon name="check" /> Added to your bag. <Link href="/cart">View bag</Link></p>}

            <div className={styles.deliveryDetailsCard}>
              <h2 className={styles.deliveryDetailsTitle}>Delivery details</h2>
              <div className={styles.deliveryRows}>
                <div className={styles.deliveryRow}>
                  <ShopIcon name="pin" />
                  <div className={styles.deliveryRowBody}>
                    <div className={styles.deliveryPinLine}>
                      <span>{servicePin.length === 6 ? `Delivering to ${servicePin}` : "Check delivery location"}</span>
                      <input
                        className={styles.deliveryPinInput}
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="Enter 6-digit PIN"
                        aria-label="Enter 6-digit delivery PIN code"
                        value={servicePin}
                        onChange={(event) => saveServicePin(event.target.value.replace(/\D/g, ""))}
                      />
                    </div>
                  </div>
                </div>
                <div className={styles.deliveryRow}>
                  <ShopIcon name="bag" />
                  <div className={styles.deliveryRowBody}>
                    <strong>Estimated delivery in 2–4 business days</strong>
                    <small>Freshly packed to order; dispatch within 24 hours</small>
                  </div>
                </div>
                <div className={styles.deliveryRow}>
                  <ShopIcon name="check" />
                  <div className={styles.deliveryRowBody}>
                    <strong>Fulfilled by Amma’s Recipes Kitchen</strong>
                    <small>Vagmi Creations, Mangalore • Small-batch direct dispatch</small>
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

            <details className={styles.productAccordion}>
              <summary>
                <span>Product highlights</span>
                <small className={styles.accordionSub}>Key features, pack specs and storage</small>
              </summary>
              <ul className={styles.accordionList}>
                <li><strong>Category:</strong> {product.category}</li>
                <li><strong>Selected pack:</strong> {selectedPack.label}</li>
                <li><strong>Origin:</strong> {product.origin}</li>
                <li><strong>Purity:</strong> No artificial colours, flavours or preservatives</li>
                <li><strong>Storage:</strong> Keep in a cool, dry place and seal well after use</li>
              </ul>
            </details>

            <details className={styles.productAccordion}>
              <summary>
                <span>All details</span>
                <small className={styles.accordionSub}>Ingredients, description and FSSAI details</small>
              </summary>
              <p>{product.description}</p>
              <p><strong>What’s inside:</strong> {product.ingredients}.</p>
              <p>FSSAI licence (21220204000647) and complete batch details are printed on the sealed pack.</p>
            </details>

            <details className={styles.productAccordion}>
              <summary>
                <span>Ratings and reviews</span>
                <small className={styles.accordionSub}>4.9 ★ based on family kitchen reviews</small>
              </summary>
              <p><strong>4.9 / 5 ★</strong> - Loved by home cooks for its authentic aroma, clean ingredients, and consistent small-batch roast.</p>
              <p>“Tastes just like homemade - fresh aroma the moment you open the pack.”</p>
            </details>

            {/* <details className={styles.productAccordion}>
              <summary>
                <span>Questions and Answers</span>
                <small className={styles.accordionSub}>Common questions from home cooks</small>
              </summary>
              <p><strong>Q: How should I store this product?</strong><br />Keep it in a cool, dry place and close the pack well after each use.</p>
              <p><strong>Q: How much should I use?</strong><br />Start with a small spoonful and adjust to taste. {product.ammaTip}</p>
            </details> */}

            <details className={styles.productAccordion}>
              <summary>
                <span>Delivery & returns</span>
                <small className={styles.accordionSub}>Shipping timeline and return policy</small>
              </summary>
              <p>Delivery availability and timing are confirmed at checkout. If anything does not feel right, visit your account to start a return request.</p>
            </details>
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

        {products.length > 1 && <section className={styles.productCompare} aria-label="Compare pantry favourites">
          <h2>A quick pantry comparison</h2>
          <div className={styles.compareScroll} role="region" aria-label="Product and pack size comparison" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Pantry favourite</th>
                  <th scope="col" className={styles.compareCurrentCol}>
                    <span className={styles.compareTag}>Current product</span>
                    <strong className={styles.compareCurrentName}>{product.name}</strong>
                  </th>
                  <th scope="col">
                    <label className={styles.compareSelectLabel}>
                      <span className={styles.compareTag}>Compare with</span>
                      <select
                        className={styles.compareSelect}
                        aria-label="Select second product to compare"
                        value={compareTwo.id}
                        onChange={(event) => setCompareTwoId(event.target.value)}
                      >
                        {products.map((item) => (
                          <option key={item.id} value={item.id}>{item.name}</option>
                        ))}
                      </select>
                    </label>
                  </th>
                  <th scope="col">
                    <label className={styles.compareSelectLabel}>
                      <span className={styles.compareTag}>Compare with</span>
                      <select
                        className={styles.compareSelect}
                        aria-label="Select third product to compare"
                        value={compareThree.id}
                        onChange={(event) => setCompareThreeId(event.target.value)}
                      >
                        {products.map((item) => (
                          <option key={item.id} value={item.id}>{item.name}</option>
                        ))}
                      </select>
                    </label>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Category</th>
                  {compareColumns.map((entry, idx) => (
                    <td key={`cat-${idx}-${entry.id}`} className={idx === 0 ? styles.compareCurrentCol : ""}>
                      <Link href={`/products/${entry.id}`}>{entry.category}</Link>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">What it brings</th>
                  {compareColumns.map((entry, idx) => (
                    <td key={`ing-${idx}-${entry.id}`} className={idx === 0 ? styles.compareCurrentCol : ""}>
                      {entry.ingredients}
                    </td>
                  ))}
                </tr>
                {packLabels.map((label) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {compareColumns.map((entry, idx) => {
                      const pack = entry.packSizes.find((p) => p.label === label);
                      return (
                        <td key={`${label}-${idx}-${entry.id}`} className={idx === 0 ? styles.compareCurrentCol : ""}>
                          {pack ? formatPrice(pack.price) : "-"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>Pack prices are shown together so you can choose a size that fits your pantry.</p>
        </section>}

        <section className={styles.relatedSection}>
          <SectionHeading eyebrow="" title="A few things that go well with it" href="/shop/all" />
          <div className={styles.productGrid}>{related.map((item) => <ProductCard key={item.id} product={item} compact />)}</div>
        </section>
        <section className={styles.faqSection}>
          <SectionHeading eyebrow="" title="Questions from the kitchen" />
          <div className={styles.faqList}>
            <details><summary>How should I store this product?</summary><p>Keep it in a cool, dry place and close the pack well after each use. Follow the storage notes printed on your pack.</p></details>
            <details><summary>How much should I use?</summary><p>Start with a small spoonful and adjust to suit your taste. Amma’s tip above is a good place to begin.</p></details>
            <details><summary>Can I see the full ingredient information?</summary><p>Yes. The complete ingredient and product information is available on the product pack.</p></details>
          </div>
        </section>
      </div>
    </div>
  );
}

export function TrustStrip() {
  return <div className={styles.trustStrip}><span><ShopIcon name="check" /> Family recipes</span><span><ShopIcon name="check" /> Thoughtful ingredients</span><span><ShopIcon name="check" /> Tracked delivery</span></div>;
}
