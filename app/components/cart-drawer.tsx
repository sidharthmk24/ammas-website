"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { formatPrice } from "../shop/data";
import { ShopProvider, useShop } from "../shop/shop-context";

const FREE_DELIVERY_MINIMUM = 499;

export function openCartOrNavigate(navigate: (href: string) => void) {
  if (typeof window !== "undefined" && window.innerWidth >= 768) {
    window.dispatchEvent(new CustomEvent("ammas-open-cart"));
    return;
  }
  navigate("/cart");
}

export function CartDrawer() {
  const {
    items,
    itemCount,
    subtotal,
    discount,
    shipping,
    total,
    coupon,
    setQuantity,
    removeFromCart,
    applyCoupon,
    clearCoupon,
    getProduct,
    refreshFromStorage,
  } = useShop();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState(false);

  useEffect(() => {
    function handleOpen() {
      if (window.innerWidth < 768) {
        router.push("/cart");
        return;
      }
      refreshFromStorage();
      setOpen(true);
    }
    function handleClose() {
      setOpen(false);
    }
    window.addEventListener("ammas-open-cart", handleOpen);
    window.addEventListener("ammas-close-cart", handleClose);
    return () => {
      window.removeEventListener("ammas-open-cart", handleOpen);
      window.removeEventListener("ammas-close-cart", handleClose);
    };
  }, [refreshFromStorage, router]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function submitCoupon(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await applyCoupon(couponInput);
    setCouponMessage(res.message);
    setCouponError(!res.ok);
  }

  if (!open) return null;

  return (
    <div
      className="cart-drawer-overlay"
      onClick={() => setOpen(false)}
      role="presentation"
    >
      <aside
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Your shopping bag"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="cart-drawer-header">
          <div>
            <h2>Your shopping bag</h2>
            <span>{itemCount} {itemCount === 1 ? "item" : "items"}</span>
          </div>
          <button
            type="button"
            className="cart-drawer-close"
            onClick={() => setOpen(false)}
            aria-label="Close shopping bag"
          >
            ✕
          </button>
        </header>

        {items.length === 0 ? (
          <div className="cart-drawer-empty">
            <span className="cart-drawer-empty-icon" aria-hidden="true">♡</span>
            <h3>Your bag is empty</h3>
            <p>Explore Amma’s small-batch spice and chutney powders to fill your pantry.</p>
            <Link
              href="/shop/all"
              className="cart-drawer-cta"
              onClick={() => setOpen(false)}
            >
              Browse the pantry →
            </Link>
          </div>
        ) : (
          <>
            <div className="cart-drawer-delivery-progress">
              <div className="cart-drawer-delivery-copy">
                <span>
                  {subtotal >= FREE_DELIVERY_MINIMUM
                    ? "You’ve unlocked free delivery!"
                    : `Add ${formatPrice(Math.max(0, FREE_DELIVERY_MINIMUM - subtotal))} more for free delivery`}
                </span>
                <span>{Math.min(100, Math.round((subtotal / FREE_DELIVERY_MINIMUM) * 100))}%</span>
              </div>
              <div className="cart-drawer-delivery-track">
                <span style={{ width: `${Math.min(100, Math.round((subtotal / FREE_DELIVERY_MINIMUM) * 100))}%` }} />
              </div>
            </div>
            <div className="cart-drawer-items">
              {items.map((item) => {
                const product = getProduct(item.productId);
                const pack = product?.packSizes.find((p) => p.label === item.packSize);
                if (!product || !pack) return null;
                return (
                  <article className="cart-drawer-item" key={item.productId + item.packSize}>
                    <Link
                      href={`/products/${product.id}`}
                      className="cart-drawer-item-img"
                      onClick={() => setOpen(false)}
                    >
                      <Image src={product.image} alt={product.imageAlt} fill sizes="76px" />
                    </Link>
                    <div className="cart-drawer-item-info">
                      <Link
                        href={`/products/${product.id}`}
                        className="cart-drawer-item-name"
                        onClick={() => setOpen(false)}
                      >
                        {product.name}
                      </Link>
                      <small>{item.packSize} · {formatPrice(pack.price)}</small>
                      <div className="cart-drawer-item-controls">
                        <div className="cart-drawer-qty" aria-label="Quantity">
                          <button
                            type="button"
                            onClick={() => setQuantity(item.productId, item.packSize, item.quantity - 1)}
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => setQuantity(item.productId, item.packSize, item.quantity + 1)}
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          className="cart-drawer-remove"
                          onClick={() => removeFromCart(item.productId, item.packSize)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <strong className="cart-drawer-item-total">
                      {formatPrice(pack.price * item.quantity)}
                    </strong>
                  </article>
                );
              })}
            </div>

            <footer className="cart-drawer-footer">
              <form className="cart-drawer-coupon" onSubmit={submitCoupon}>
                <div>
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Promo code (e.g. AMMA10)"
                    aria-label="Promo code"
                  />
                  <button type="submit">{coupon ? "Applied" : "Apply"}</button>
                </div>
                {couponMessage && (
                  <p className={couponError ? "cart-drawer-msg-error" : "cart-drawer-msg-ok"} role="status">
                    {couponMessage}
                  </p>
                )}
                {coupon && (
                  <button
                    type="button"
                    className="cart-drawer-coupon-clear"
                    onClick={() => {
                      clearCoupon();
                      setCouponInput("");
                      setCouponMessage("Offer code removed.");
                      setCouponError(false);
                    }}
                  >
                    Remove {coupon}
                  </button>
                )}
              </form>

              <div className="cart-drawer-totals">
                <div><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
                {discount > 0 && <div><span>{coupon || "Offer"} savings</span><span>−{formatPrice(discount)}</span></div>}
                <div><span>Delivery</span><span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span></div>
                <div className="cart-drawer-grand"><span>Total</span><strong>{formatPrice(total)}</strong></div>
              </div>

              <button
                type="button"
                className="cart-drawer-cta"
                onClick={() => {
                  setOpen(false);
                  router.push("/checkout");
                }}
              >
                Continue to checkout →
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

export function SiteCartDrawer() {
  return (
    <ShopProvider>
      <CartDrawer />
    </ShopProvider>
  );
}
