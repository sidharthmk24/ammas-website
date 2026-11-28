"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "./site-icons";
import { useSite } from "./providers";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop/all" },
  { label: "Reciepies", href: "/categories" },
  { label: "Our Story", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const { cartCount } = useSite();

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
          <Link className="header-icon" href="/search" aria-label="Search recipes and pantry">
            <Icon name="search" />
          </Link>
          <Link className="header-icon favorites-link" href="/favorites" aria-label="Favorites">
            <Icon name="heart" />
          </Link>
          <Link className="header-icon cart-link" href="/cart" aria-label={`Shopping bag, ${cartCount} items`}>
            <Icon name="cart" />
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </Link>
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
            Favorites
          </Link>
          <Link href="/cart" onClick={() => setMenuOpen(false)}>
            Shopping Bag ({cartCount})
          </Link>
        </nav>
      )}
    </header>
  );
}
