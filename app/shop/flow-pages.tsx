"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { categories, formatPrice, productById, products } from "./data";
import { useShop } from "./shop-context";
import styles from "./shop.module.css";
import { Breadcrumbs, ProductCard, TrustStrip } from "./components";

export function CartPage() {
  const { items, itemCount, subtotal, discount, shipping, total, coupon, setQuantity, removeFromCart, applyCoupon, clearCoupon, addToCart, hydrated, getProduct } = useShop();
  const [couponInput, setCouponInput] = useState(coupon);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState(false);

  async function submitCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const res = await applyCoupon(couponInput);
    setCouponMessage(res.message);
    setCouponError(!res.ok);
  }

  const deliveryProgress = Math.min(100, Math.round((Math.max(0, subtotal - discount) / 499) * 100));
  const remaining = Math.max(0, 499 - Math.max(0, subtotal - discount));
  const cartProductIds = new Set(items.map((item) => item.productId));
  const pairings = [...new Set(items.flatMap((item) => productById(item.productId)?.pairsWith ?? []))]
    .map((name) => products.find((product) => product.name === name))
    .filter((product): product is NonNullable<typeof product> => Boolean(product && !cartProductIds.has(product.id)))
    .slice(0, 3);
  const bundle = pairings.slice(0, 2);

  return (
    <div className={styles.flowPage}>
      <div className={styles.contentWidth}>
        <Breadcrumbs items={[{ label: "Your bag" }]} />
        <div className={styles.flowHeading}>
          <div><span className={styles.eyebrow}>A little good is on its way</span><h1>Your shopping bag</h1></div>
          <span>{itemCount} {itemCount === 1 ? "item" : "items"}</span>
        </div>
        {!hydrated ? <div className={styles.loadingBox}>Opening your bag…</div> : items.length === 0 ? (
          <div className={styles.emptyBag}>
            <span className={styles.emptyMark} aria-hidden="true">✳</span>
            <h2>Your bag is waiting for a little something.</h2>
            <p>Take a look around the pantry and find a flavour for the next meal.</p>
            <Link className={styles.buttonPrimary} href="/shop/all">Browse the pantry</Link>
          </div>
        ) : (
          <div className={styles.cartLayout}>
            <section className={styles.cartItems} aria-label="Items in your bag">
              <div className={styles.deliveryProgress}>
                <div className={styles.progressCopy}>
                  <span>{remaining === 0 ? "You’ve unlocked free delivery." : "Add " + formatPrice(remaining) + " for free delivery."}</span>
                  <span>{deliveryProgress}%</span>
                </div>
                <div className={styles.progressTrack}><span style={{ width: deliveryProgress + "%" }} /></div>
              </div>
              {items.map((item) => {
                const product = getProduct(item.productId);
                const pack = product?.packSizes.find((option) => option.label === item.packSize);
                if (!product || !pack) return null;
                return (
                  <article className={styles.cartItem} key={item.productId + item.packSize}>
                    <Link className={styles.cartItemImage} href={"/products/" + product.id}><Image src={product.image} alt={product.imageAlt} fill sizes="128px" /></Link>
                    <div className={styles.cartItemCopy}>
                      <span className={styles.productCategory}>{product.category}</span>
                      <Link className={styles.cartItemName} href={"/products/" + product.id}>{product.name}</Link>
                      <span className={styles.cartItemPack}>{item.packSize} pack</span>
                      <button className={styles.removeButton} type="button" onClick={() => removeFromCart(item.productId, item.packSize)}>Remove</button>
                    </div>
                    <div className={styles.cartItemControls}>
                      <div className={styles.quantityControl}>
                        <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(item.productId, item.packSize, item.quantity - 1)}>−</button>
                        <span>{item.quantity}</span>
                        <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(item.productId, item.packSize, item.quantity + 1)}>+</button>
                      </div>
                      <strong>{formatPrice(pack.price * item.quantity)}</strong>
                    </div>
                  </article>
                );
              })}
              <Link className={styles.continueLink} href="/shop/all">← Keep browsing</Link>
              <div className={styles.bagPromise}><TrustStrip /></div>
            </section>
            <aside className={styles.summaryCard}>
              <span className={styles.eyebrow}>Your little bundle</span>
              <h2>Order summary</h2>
              <form className={styles.couponForm} onSubmit={submitCoupon}>
                <label htmlFor="coupon">Have a code?</label>
                <div><input id="coupon" value={couponInput} onChange={(event) => setCouponInput(event.target.value)} placeholder="Enter offer code" /><button type="submit">{coupon ? "Applied" : "Apply"}</button></div>
                {couponMessage && <span className={couponError ? styles.formError : styles.formSuccess} role="status">{couponMessage}</span>}
                {coupon && <button className={styles.removeCoupon} type="button" onClick={() => { clearCoupon(); setCouponInput(""); setCouponMessage("Offer code removed."); setCouponError(false); }}>Remove {coupon}</button>}
                {!coupon && <small>Try AMMA10 for a little 10% thank-you.</small>}
              </form>
              <div className={styles.summaryRows}>
                <div><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
                {discount > 0 && <div><span>{coupon || "Offer"} savings</span><span>−{formatPrice(discount)}</span></div>}
                <div><span>Delivery</span><span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span></div>
              </div>
              <div className={styles.summaryTotal}><span>Total</span><strong>{formatPrice(total)}</strong></div>
              <p className={styles.summaryTax}>All prices include applicable taxes.</p>
              <Link className={styles.buttonPrimary + " " + styles.fullButton} href="/checkout">Continue to checkout <span aria-hidden="true">→</span></Link>
              <div className={styles.paymentNote}><span aria-hidden="true">♧</span> Secure checkout, with delivery updates along the way.</div>
            </aside>
          </div>
        )}
  
      </div>
    </div>
  );
}

type RazorpayPaymentResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayInstance = {
  open: () => void;
  on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutPage() {
  const { items, subtotal, discount, shipping, total, placeOrder, hydrated, profile, saveProfile, servicePin, saveServicePin } = useShop();
  const router = useRouter();
  const [loginMode, setLoginMode] = useState<"guest" | "otp" | "google">("guest");
  const [name, setName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Razorpay");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [deliverySlot, setDeliverySlot] = useState("Any time, please");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpFeedback, setOtpFeedback] = useState("");
  const [pin, setPin] = useState("");
  const [pinTouched, setPinTouched] = useState(false);
  const [pinChecked, setPinChecked] = useState(false);
  const [pinMessage, setPinMessage] = useState("");
  const [notifications, setNotifications] = useState({ sms: true, email: true, whatsapp: false });

  const effectivePhone = phoneTouched ? phone : (phone || profile.phone);
  const effectiveName = nameTouched ? name : (name || profile.name);
  const effectiveEmail = emailTouched ? email : (email || profile.email);
  const effectivePin = pinTouched ? pin : (pin || profile.pincode || servicePin);

  async function handleSendCheckoutOtp() {
    if (!effectivePhone.trim()) return;
    setOtpLoading(true);
    setOtpFeedback("");
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: effectivePhone }),
      });
      const data = await res.json();
      if (data.success) {
        setOtpSent(true);
        setOtpFeedback(data.message || "Verification code sent.");
        if (data.verificationCode) {
          setOtp(data.verificationCode);
        }
      } else {
        setOtpFeedback(data.error || "Failed to send code.");
      }
    } catch {
      setOtpFeedback("Network error while sending verification code.");
    } finally {
      setOtpLoading(false);
    }
  }

  async function handleVerifyCheckoutOtp() {
    if (!otp.trim()) return;
    setOtpLoading(true);
    setOtpFeedback("");
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: effectivePhone, code: otp, name: effectiveName }),
      });
      const data = await res.json();
      if (data.success) {
        setOtpVerified(true);
        setOtpFeedback("✓ Phone number verified successfully.");
      } else {
        setOtpVerified(false);
        setOtpFeedback(data.error || "Invalid or expired code.");
      }
    } catch {
      setOtpFeedback("Network error while verifying code.");
    } finally {
      setOtpLoading(false);
    }
  }

  function checkPin() {
    if (!/^[1-9][0-9]{5}$/.test(effectivePin)) {
      setPinChecked(false);
      setPinMessage("Please enter a valid 6-digit PIN code.");
      return;
    }
    saveServicePin(effectivePin);
    setPinChecked(true);
    setPinMessage("PIN confirmed. Fast express courier coverage available.");
  }

  function finalizeOrder(form: FormData, resolvedPaymentMethod: string) {
    const order = placeOrder({
      customerName: effectiveName || String(form.get("name") ?? ""),
      phone: effectivePhone || String(form.get("phone") ?? ""),
      email: effectiveEmail || String(form.get("email") ?? ""),
      address: String(form.get("address") ?? ""),
      landmark: String(form.get("landmark") ?? ""),
      city: String(form.get("city") ?? ""),
      state: String(form.get("state") ?? ""),
      pincode: effectivePin,
      deliverySlot,
      paymentMethod: resolvedPaymentMethod,
      notifications,
    });
    if (order) {
      fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          orderData: {
            id: order.id,
            placed_at: order.placedAt,
            customer_name: order.customerName,
            phone: order.phone,
            email: order.email,
            address: order.address,
            landmark: order.landmark,
            city: order.city,
            state: order.state,
            pincode: order.pincode,
            delivery_slot: order.deliverySlot,
            payment_method: order.paymentMethod,
            tracking_step: order.trackingStep,
            tracking_status: "Order received",
            subtotal: order.subtotal,
            discount: order.discount,
            shipping: order.shipping,
            total: order.total,
            items: order.items,
            notifications: order.notifications,
          },
        }),
      }).catch((e) => console.warn("Admin order sync error:", e));

      router.push("/order-confirmation");
    }
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPaymentError("");
    if (loginMode === "otp" && !otpVerified) {
      setOtpFeedback("Please verify your phone number using the OTP code before placing the order.");
      return;
    }
    if (!pinChecked) {
      setPinMessage("Check the delivery PIN before placing your order.");
      return;
    }

    const form = new FormData(event.currentTarget);

    if (paymentMethod === "Cash on delivery") {
      finalizeOrder(form, "Cash on delivery");
      return;
    }

    setPaymentLoading(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setPaymentError("Unable to load Razorpay Checkout. Please check your connection and try again.");
        setPaymentLoading(false);
        return;
      }

      const orderRes = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: total,
          currency: "INR",
          notes: {
            customer_name: effectiveName || String(form.get("name") ?? ""),
            phone: effectivePhone || String(form.get("phone") ?? ""),
          },
        }),
      });
      const orderData = (await orderRes.json()) as {
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        error?: string;
      };

      if (!orderRes.ok || !orderData.orderId || !orderData.keyId) {
        setPaymentError(orderData.error || "Could not start Razorpay payment.");
        setPaymentLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "Amma’s Recipes",
        description: "Pantry Order",
        order_id: orderData.orderId,
        prefill: {
          name: effectiveName || String(form.get("name") ?? ""),
          email: effectiveEmail || String(form.get("email") ?? ""),
          contact: effectivePhone || String(form.get("phone") ?? ""),
        },
        theme: { color: "#3a491d" },
        modal: {
          ondismiss: () => {
            setPaymentLoading(false);
            setPaymentError("Payment cancelled. You can try again or choose Cash on delivery.");
          },
        },
        handler: async (response: RazorpayPaymentResponse) => {
          try {
            const verifyRes = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyData = (await verifyRes.json()) as { verified?: boolean; error?: string };
            if (!verifyRes.ok || !verifyData.verified) {
              setPaymentError(verifyData.error || "Payment verification failed.");
              setPaymentLoading(false);
              return;
            }
            setPaymentLoading(false);
            finalizeOrder(form, `Razorpay (${response.razorpay_payment_id})`);
          } catch {
            setPaymentError("Could not verify payment. Please contact support if charged.");
            setPaymentLoading(false);
          }
        },
      });

      rzp.on("payment.failed", (failure) => {
        setPaymentLoading(false);
        setPaymentError(failure?.error?.description || "Payment failed. Please try again.");
      });

      rzp.open();
    } catch {
      setPaymentLoading(false);
      setPaymentError("Network error while starting Razorpay payment.");
    }
  }

  if (!hydrated) return <div className={styles.flowPage}><div className={styles.contentWidth}><div className={styles.loadingBox}>Getting checkout ready…</div></div></div>;
  if (items.length === 0) {
    return <div className={styles.flowPage}><div className={styles.contentWidth}><Breadcrumbs items={[{ label: "Checkout" }]} /><div className={styles.emptyBag}><h2>Your bag is ready when you are.</h2><p>Add a pantry favourite before continuing to checkout.</p><Link className={styles.buttonPrimary} href="/shop/all">Browse the pantry</Link></div></div></div>;
  }

  return (
    <div className={styles.flowPage}>
      <div className={styles.contentWidth}>
        <Breadcrumbs items={[{ label: "Your bag", href: "/cart" }, { label: "Checkout" }]} />
        <div className={styles.flowHeading}><div><h1>Let’s get it to your home.</h1></div><span className={styles.checkoutSteps}>Bag <b>›</b> Delivery <b>›</b> Payment</span></div>
        <form className={styles.checkoutLayout} onSubmit={submitOrder}>
          <div className={styles.checkoutForms}>
            <section className={styles.checkoutCard}>
              <div className={styles.checkoutSectionTitle}><span>01</span><div><h2>Your details</h2><p>Choose a quick sign-in or continue as a guest.</p></div></div>
              <div className={styles.checkoutAuthModes} role="group" aria-label="Choose checkout sign-in">
                <button type="button" className={loginMode === "guest" ? styles.optionSelected : ""} onClick={() => setLoginMode("guest")}>Continue as guest</button>
                <button type="button" className={loginMode === "otp" ? styles.optionSelected : ""} onClick={() => setLoginMode("otp")}>Phone OTP</button>
                <button type="button" className={loginMode === "google" ? styles.optionSelected : ""} onClick={() => setLoginMode("google")}>Google sign-in</button>
              </div>
              {loginMode === "otp" && (
                <div className={styles.otpPanel}>
                  <div className={styles.otpRow}><label>Mobile number<input type="tel" inputMode="tel" autoComplete="tel" value={effectivePhone} onChange={(event) => { setPhone(event.target.value); setPhoneTouched(true); setOtpVerified(false); }} placeholder="+91 98765 43210" pattern="[+0-9 ()-]{8,18}" required /></label><button className={styles.buttonOutline} type="button" onClick={handleSendCheckoutOtp} disabled={otpLoading || !/^[+0-9 ()-]{8,18}$/.test(effectivePhone)}>{otpLoading ? "Sending..." : "Send code"}</button></div>
                  {otpSent && <div className={styles.otpRow}><label>One-time code<input inputMode="numeric" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} placeholder="6-digit code" /></label><button className={styles.buttonOutline} type="button" onClick={handleVerifyCheckoutOtp} disabled={otpLoading || !otp}>{otpLoading ? "Verifying..." : otpVerified ? "Verified ✓" : "Verify code"}</button></div>}
                  <p className={otpVerified ? styles.formSuccess : styles.formHint} role="status">{otpFeedback || (otpVerified ? "Phone verified successfully." : "Enter phone number and click Send code.")}</p>
                </div>
              )}
              {loginMode === "google" && <p className={styles.formHint} role="status">Google sign-in is shown as a preview here. Continue with the profile details below; OAuth is not connected.</p>}
              <div className={styles.formGrid}>
                <label>Full name<input name="name" autoComplete="name" value={effectiveName} onChange={(event) => { setName(event.target.value); setNameTouched(true); }} placeholder="Your name" required /></label>
                <label>Mobile number<input name="phone" type="tel" autoComplete="tel" inputMode="tel" value={effectivePhone} onChange={(event) => { setPhone(event.target.value); setPhoneTouched(true); setOtpVerified(false); }} placeholder="+91 98765 43210" pattern="[+0-9 ()-]{8,18}" required /></label>
                <label className={styles.formWide}>Email address<input name="email" type="email" autoComplete="email" value={effectiveEmail} onChange={(event) => { setEmail(event.target.value); setEmailTouched(true); }} placeholder="you@example.com" required /></label>
              </div>
              <p className={styles.guestNote}>{loginMode === "guest" ? "Checking out as a guest is easy. Your order history stays in this browser preview." : "Your details are saved to this browser preview for order updates."}</p>
            </section>
            <section className={styles.checkoutCard}>
              <div className={styles.checkoutSectionTitle}><span>02</span><div><h2>Where should we bring it?</h2><p>We’ll confirm serviceability and timing for your PIN code.</p></div></div>
              <div className={styles.formGrid}>
                <label className={styles.formWide}>Street address<input name="address" autoComplete="street-address" value={profile.address} onChange={(event) => saveProfile({ ...profile, address: event.target.value })} placeholder="House number and street" required /></label>
                <label className={styles.formWide}>Apartment or landmark <small>Optional</small><input name="landmark" value={profile.landmark} onChange={(event) => saveProfile({ ...profile, landmark: event.target.value })} placeholder="Apartment, suite or nearby landmark" /></label>
                <label>City<input name="city" autoComplete="address-level2" value={profile.city} onChange={(event) => saveProfile({ ...profile, city: event.target.value })} placeholder="City" required /></label>
                <label>State<input name="state" autoComplete="address-level1" value={profile.state} onChange={(event) => saveProfile({ ...profile, state: event.target.value })} placeholder="State" required /></label>
                <label>PIN code<input name="pincode" autoComplete="postal-code" inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}" value={effectivePin} onChange={(event) => { setPin(event.target.value.replace(/\D/g, "")); setPinTouched(true); setPinChecked(false); }} placeholder="6-digit PIN code" required /></label>
                <div className={styles.pinCheckRow}><button type="button" className={styles.buttonOutline} onClick={checkPin}>Check PIN</button><span role="status" className={pinChecked ? styles.formSuccess : styles.formHint}>{pinMessage || "Check delivery availability for this address."}</span></div>
              </div>
            </section>
            <section className={styles.checkoutCard}>
              <div className={styles.checkoutSectionTitle}><span>03</span><div><h2>When works for you?</h2><p>Choose a delivery window that suits your day.</p></div></div>
              <div className={styles.slotOptions}>
                {["Tomorrow · 9 am–1 pm", "Tomorrow · 1 pm–5 pm", "Any time, please"].map((slot) => <label className={deliverySlot === slot ? styles.optionSelected : ""} key={slot}><input type="radio" name="slot" checked={deliverySlot === slot} onChange={() => setDeliverySlot(slot)} />{slot}</label>)}
              </div>
            </section>
            <section className={styles.checkoutCard}>
              <div className={styles.checkoutSectionTitle}><span>04</span><div><h2>Choose how to pay</h2><p>Pay securely online with Razorpay or choose Cash on delivery.</p></div></div>
              <div className={styles.paymentOptions}>
                {[
                  { id: "Razorpay", label: "Razorpay (UPI, Cards, NetBanking, Wallets)" },
                  { id: "Cash on delivery", label: "Cash on delivery" },
                ].map((method) => (
                  <label className={paymentMethod === method.id ? styles.optionSelected : ""} key={method.id}>
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === method.id}
                      onChange={() => {
                        setPaymentMethod(method.id);
                        setPaymentError("");
                      }}
                    />
                    <span>{method.label}</span>
                    {paymentMethod === method.id && <small>Selected</small>}
                  </label>
                ))}
              </div>
              {paymentError && <p className={styles.formHint} style={{ color: "#962314", fontWeight: 600 }} role="alert">{paymentError}</p>}
              <p className={styles.paymentFineprint}>
                {paymentMethod === "Razorpay"
                  ? "Secured by Razorpay. Supports Google Pay, PhonePe, Paytm, Visa, Mastercard, RuPay & NetBanking."
                  : "Pay with cash or UPI at your doorstep when your order arrives."}
              </p>
            </section>
            <section className={styles.checkoutCard}>
              <div className={styles.checkoutSectionTitle}><span>05</span><div><h2>Delivery updates</h2><p>Choose where this preview should show your order updates.</p></div></div>
              <div className={styles.notificationOptions}>
                {([ ["sms", "SMS", effectivePhone], ["email", "Email", effectiveEmail], ["whatsapp", "WhatsApp", effectivePhone] ] as const).map(([key, label, target]) => <label key={key}><input type="checkbox" checked={notifications[key]} onChange={(event) => setNotifications((current) => ({ ...current, [key]: event.target.checked }))} /><span><strong>{label}</strong><small>{target || "Add contact details above"}</small></span></label>)}
              </div>
              <p className={styles.formHint}>No external messages are sent in this local preview.</p>
            </section>
          </div>
          <aside className={styles.summaryCard + " " + styles.checkoutSummary}>
            <span className={styles.eyebrow}>Nearly home</span>
            <h2>Your order</h2>
            <div className={styles.checkoutMiniItems}>{items.map((item) => {
              const product = productById(item.productId);
              const pack = product?.packSizes.find((option) => option.label === item.packSize);
              if (!product || !pack) return null;
              return <div className={styles.checkoutMiniItem} key={item.productId + item.packSize}><span>{item.quantity} × {product.name}<small>{item.packSize}</small></span><strong>{formatPrice(pack.price * item.quantity)}</strong></div>;
            })}</div>
            <div className={styles.summaryRows}><div><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>{discount > 0 && <div><span>Offer savings</span><span>−{formatPrice(discount)}</span></div>}<div><span>Delivery</span><span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span></div></div>
            <div className={styles.summaryTotal}><span>Total</span><strong>{formatPrice(total)}</strong></div>
            <button className={styles.buttonPrimary + " " + styles.fullButton} type="submit" disabled={paymentLoading || (loginMode === "otp" && !otpVerified) || !pinChecked}>
              {paymentLoading
                ? "Opening Razorpay…"
                : paymentMethod === "Razorpay"
                ? `Pay ${formatPrice(total)} with Razorpay →`
                : "Place my order →"}
            </button>
            <p className={styles.checkoutLegal}>By placing your order, you agree to our <Link href="/terms">terms of service</Link>.</p>
            <div className={styles.checkoutEco}><span aria-hidden="true">✳</span> Packed thoughtfully, with less waste in mind.</div>
          </aside>
        </form>
      </div>
    </div>
  );
}

export function OrderConfirmationPage({ orderId = "" }: { orderId?: string }) {
  const { order, orders, advanceTracking } = useShop();
  const activeOrder = orderId ? orders.find((placedOrder) => placedOrder.id === orderId) ?? null : order;
  if (!activeOrder) {
    return <div className={styles.flowPage}><div className={styles.contentWidth}><div className={styles.emptyBag}><h2>No recent order to show.</h2><p>Your next favourite may still be waiting in the pantry.</p><Link className={styles.buttonPrimary} href="/shop/all">Browse the pantry</Link></div></div></div>;
  }
  const steps = ["Order received", "Being prepared", "On its way", "Out for delivery", "Delivered"];
  const currentStep = Math.max(0, Math.min(4, activeOrder.trackingStep ?? 0));
  const requestedChannels = [activeOrder.notifications.sms && "SMS", activeOrder.notifications.email && "email", activeOrder.notifications.whatsapp && "WhatsApp"].filter(Boolean);
  return (
    <div className={styles.flowPage}>
      <div className={styles.confirmationWrap}>
        <div className={styles.confirmationIcon}><span>✓</span></div>
        <span className={styles.eyebrow}>A good thing is on its way</span>
        <h1>Thank you, {activeOrder.customerName.split(" ")[0]}.</h1>
        <p>Your order is in our hands. The update preferences are saved for <strong>{activeOrder.phone}</strong>.</p>
        <div className={styles.orderNumber}>Order <strong>#{activeOrder.id}</strong><span>{formatPrice(activeOrder.total)}</span></div>
        <p className={styles.formHint}>Updates requested: {requestedChannels.length ? requestedChannels.join(", ") : "none"}. This preview does not send external messages.</p>
        <div className={styles.trackingCard}>
          <div className={styles.trackingHeader}><div><span className={styles.eyebrow}>Your order journey</span><h2>{steps[currentStep]}</h2></div><span className={styles.trackingBadge}>{currentStep === 4 ? "Delivered" : `Step ${currentStep + 1} of ${steps.length}`}</span></div>
          <ol className={styles.trackingSteps}>{steps.map((step, index) => <li className={index < currentStep ? styles.trackingComplete : index === currentStep ? styles.trackingCurrent : ""} key={step}><span>{index < currentStep ? "✓" : String(index + 1).padStart(2, "0")}</span><div><strong>{step}</strong>{index === currentStep && <small>{index === 0 ? "We’ve received your order." : "Your order update is saved in this preview."}</small>}</div></li>)}</ol>
          <button className={styles.buttonOutline} type="button" onClick={() => advanceTracking(activeOrder.id)} disabled={currentStep === steps.length - 1}>{currentStep === steps.length - 1 ? "Your order is delivered" : "Preview next tracking update"}</button>
          <p className={styles.formHint}>Updates are previewed here. SMS, email and WhatsApp delivery need live service connections.</p>
        </div>
        <div className={styles.packagingNote}>
          <div style={{ position: "relative", width: "100%", height: "200px", borderRadius: "4px", overflow: "hidden", marginBottom: "16px" }}>
            <Image src="/shop/delivery-parcel.jpg" alt="Artisanal hand-packed spice parcel from Amma's kitchen" fill style={{ objectFit: "cover" }} sizes="(max-width: 710px) 100vw, 710px" />
          </div>
          <span className={styles.eyebrow}>Packed with care</span>
          <p>Every order is checked, wrapped thoughtfully in eco-friendly kraft packaging, and prepared with the same care we bring to a family kitchen.</p>
        </div>
        <div className={styles.confirmationActions}><Link className={styles.buttonPrimary} href="/account">See your order details</Link><Link className={styles.buttonOutline} href="/shop/all">Back to the pantry</Link></div>
        <p className={styles.ecoNote}>Packed thoughtfully, with care for the little things and the planet.</p>
      </div>
    </div>
  );
}

export function AccountPage() {
  const {
    isAuthenticated,
    login,
    logout,
    openLoginModal,
    order,
    orders,
    profile,
    saveProfile,
    servicePin,
    saveServicePin,
    reviews,
    wishlist,
    returnRequests,
    createReturnRequest,
    subscription,
    saveSubscription,
    recipeEmailOptIn,
    setRecipeEmailOptIn,
  } = useShop();

  const history = orders.length ? orders : order ? [order] : [];
  const latestOrder = order ?? history[0] ?? null;
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [pinMessage, setPinMessage] = useState("");
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnNote, setReturnNote] = useState("");
  const [returnPhoto, setReturnPhoto] = useState("");
  const [returnOrderId, setReturnOrderId] = useState("");
  const [returnMessage, setReturnMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [refillProduct, setRefillProduct] = useState(products[0].id);
  const [refillProductTouched, setRefillProductTouched] = useState(false);
  const [refillFrequency, setRefillFrequency] = useState("30");
  const [refillFrequencyTouched, setRefillFrequencyTouched] = useState(false);
  const [refillMessage, setRefillMessage] = useState("");

  // Login Gate state for unauthenticated users
  const [gateIdentifier, setGateIdentifier] = useState("");
  const [gateName, setGateName] = useState("");
  const [gateError, setGateError] = useState("");

  const rewardPoints = history.reduce((totalPoints, placedOrder) => totalPoints + Math.floor(placedOrder.total / 10), 0);
  const selectedRefillProduct = refillProductTouched ? refillProduct : subscription?.productId ?? refillProduct;
  const selectedRefillFrequency = refillFrequencyTouched ? refillFrequency : String(subscription?.frequencyDays ?? refillFrequency);
  const savedProducts = products.filter((product) => wishlist.includes(product.id));
  const day3 = latestOrder ? new Date(new Date(latestOrder.placedAt).getTime() + 3 * 24 * 60 * 60 * 1000) : null;
  const day30 = latestOrder ? new Date(new Date(latestOrder.placedAt).getTime() + 30 * 24 * 60 * 60 * 1000) : null;

  function handleGateLogin(e: FormEvent) {
    e.preventDefault();
    const clean = gateIdentifier.trim();
    if (!clean) {
      setGateError("Please enter your mobile number or email address.");
      return;
    }
    const isEmail = clean.includes("@");
    const isPhone = clean.replace(/\D/g, "").length >= 10;
    if (!isEmail && !isPhone) {
      setGateError("Please enter a valid 10-digit mobile number or email address.");
      return;
    }
    setGateError("");
    login({ identifier: clean, name: gateName });
  }

  function updateProfile(update: Partial<typeof profile>) {
    saveProfile({ ...profile, ...update });
    setProfileMessage("");
  }

  function saveProfileDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileOpen(false);
    setProfileMessage("Your profile details are saved in this browser.");
  }

  function checkAccountPin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[1-9][0-9]{5}$/.test(servicePin)) {
      setPinMessage("Enter a valid 6-digit PIN code.");
      return;
    }
    setPinMessage("PIN saved for this preview. Live serviceability is confirmed at checkout.");
  }

  function submitReturn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!returnNote.trim()) return;
    createReturnRequest(returnNote, returnPhoto, returnOrderId || latestOrder?.id);
    setReturnMessage("Your return request is saved in this preview.");
    setReturnNote("");
    setReturnPhoto("");
  }

  function submitRefill(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    saveSubscription({
      productId: selectedRefillProduct,
      packSize: products.find((product) => product.id === selectedRefillProduct)?.packSizes[1].label ?? "500 g",
      frequencyDays: Number(selectedRefillFrequency),
      email: profile.email,
      active: true,
    });
    setRecipeEmailOptIn(true);
    setRefillMessage("Your refill reminder is saved in this browser preview.");
  }

  async function copyReferralCode() {
    try {
      await navigator.clipboard.writeText("AMMAHOME");
    } catch {
      // The preview still confirms the code if clipboard access is unavailable.
    }
    setCopied(true);
  }

  // --- UNAUTHENTICATED STATE: Clean, Warm Login Gate ---
  if (!isAuthenticated) {
    return (
      <div className={styles.accountPage}>
        <div className={styles.contentWidth}>
          <Breadcrumbs items={[{ label: "Your account" }]} />

          <div className={styles.accountGate}>
            <div className={styles.accountGateCard}>
              <div className={styles.accountGateHeader}>
                <span className={styles.accountGateBadge}>Amma’s Kitchen Family</span>
                <h1>Sign in to your account</h1>
                <p>
                  To view your orders, live spice tracking, saved delivery addresses, and pantry favourites, please sign in with your mobile number or email.
                </p>
              </div>

              <form className={styles.accountGateForm} onSubmit={handleGateLogin}>
                <label className={styles.loginLabel}>
                  <span>Mobile number or Email address</span>
                  <input
                    type="text"
                    autoComplete="username"
                    placeholder="e.g. 98401 23456 or you@gmail.com"
                    value={gateIdentifier}
                    onChange={(e) => {
                      setGateIdentifier(e.target.value);
                      setGateError("");
                    }}
                    required
                  />
                </label>

                <label className={styles.loginLabel}>
                  <span>Your name <small>(optional)</small></span>
                  <input
                    type="text"
                    autoComplete="name"
                    placeholder="How shall Amma greet you?"
                    value={gateName}
                    onChange={(e) => setGateName(e.target.value)}
                  />
                </label>

                {gateError && <p className={styles.loginError} role="alert">{gateError}</p>}

                <div className={styles.accountGateActions}>
                  <button type="submit" className={styles.buttonPrimary}>
                    Sign in to my kitchen <span aria-hidden="true">→</span>
                  </button>
                  <button type="button" className={styles.buttonOutline} onClick={openLoginModal}>
                    Use quick OTP modal
                  </button>
                </div>

                <div className={styles.loginDemoSection}>
                  <span className={styles.loginDemoLabel}>Quick test sign-in:</span>
                  <div className={styles.loginDemoChips}>
                    <button
                      type="button"
                      className={styles.loginDemoChip}
                      onClick={() => login({ identifier: "98401 23456", name: "Priya Raman" })}
                    >
                      Sign in as Priya Raman
                    </button>
                    <button
                      type="button"
                      className={styles.loginDemoChip}
                      onClick={() => login({ identifier: "karthik@example.com", name: "Karthik S." })}
                    >
                      Sign in as Karthik
                    </button>
                  </div>
                </div>

                <p className={styles.loginTrustNote}>
                  <span>🔒</span> Your information is completely safe with us. We only use it for order updates and dispatch notifications.
                </p>
              </form>
            </div>

            <div className={styles.accountGateFeatures}>
              <div className={styles.accountGateFeature}>
                <span className={styles.accountGateFeatureIcon}>🌿</span>
                <h3>Fresh Small-Batch Spices</h3>
                <p>Track your parcels right from the mortar pestle grind to your kitchen shelf.</p>
              </div>
              <div className={styles.accountGateFeature}>
                <span className={styles.accountGateFeatureIcon}>📦</span>
                <h3>Effortless Reordering</h3>
                <p>Never run out of your favourite chutney powder with automated refill reminders.</p>
              </div>
              <div className={styles.accountGateFeature}>
                <span className={styles.accountGateFeatureIcon}>♡</span>
                <h3>Family Thank-You Points</h3>
                <p>Earn reward points with every purchase to share and redeem on special kitchen blends.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- AUTHENTICATED STATE: Warm, Aesthetic Profile & Order Dashboard ---
  const userInitial = (profile.name || "A").trim().charAt(0).toUpperCase();

  return (
    <div className={styles.accountPage}>
      <div className={styles.contentWidth}>
        <Breadcrumbs items={[{ label: "Your account" }]} />

        {/* Welcoming User Header Banner */}
        <div className={styles.accountWelcomeBar}>
          <div className={styles.accountWelcomeAvatar} aria-hidden="true">
            {userInitial}
          </div>
          <div className={styles.accountWelcomeInfo}>
            <span className={styles.accountWelcomeBadge}>Amma’s Kitchen Family Member</span>
            <h1>Vanakkam, {profile.name || "Friend"}!</h1>
            <p>
              {profile.phone || profile.email ? (
                <>Signed in as <strong>{profile.phone || profile.email}</strong></>
              ) : (
                "Welcome to your kitchen pantry corner."
              )}
            </p>
          </div>
          <div className={styles.accountWelcomeActions}>
            <Link href="/saved" className={styles.buttonOutline}>
              Saved favourites ({wishlist.length})
            </Link>
            <button
              type="button"
              className={styles.accountSignOutBtn}
              onClick={logout}
              title="Sign out of your account"
            >
              Sign out
            </button>
          </div>
        </div>

        <div className={styles.profileLayout}>
          <div className={styles.profileMain}>
            {/* Delivery Details & Profile */}
            <section className={styles.accountCard + " " + styles.accountProfile}>
              <div className={styles.accountCardTitle}>
                <div>
                  <span className={styles.eyebrow}>Your kitchen profile</span>
                  <h2>{profile.name || "Delivery details"}</h2>
                </div>
                <button
                  className={styles.textButton}
                  type="button"
                  onClick={() => setProfileOpen((open) => !open)}
                >
                  {profileOpen ? "Close edit" : "Edit profile details"}
                </button>
              </div>

              {profileOpen ? (
                <form className={styles.profileForm} onSubmit={saveProfileDetails}>
                  <label>
                    Full name
                    <input
                      autoComplete="name"
                      value={profile.name}
                      onChange={(event) => updateProfile({ name: event.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Mobile number
                    <input
                      type="tel"
                      autoComplete="tel"
                      value={profile.phone}
                      onChange={(event) => updateProfile({ phone: event.target.value })}
                    />
                  </label>
                  <label>
                    Email address
                    <input
                      type="email"
                      autoComplete="email"
                      value={profile.email}
                      onChange={(event) => updateProfile({ email: event.target.value })}
                    />
                  </label>
                  <label className={styles.formWide}>
                    Street address
                    <input
                      autoComplete="street-address"
                      value={profile.address}
                      onChange={(event) => updateProfile({ address: event.target.value })}
                    />
                  </label>
                  <label className={styles.formWide}>
                    Apartment, floor or landmark
                    <input
                      value={profile.landmark}
                      onChange={(event) => updateProfile({ landmark: event.target.value })}
                    />
                  </label>
                  <label>
                    City
                    <input
                      autoComplete="address-level2"
                      value={profile.city}
                      onChange={(event) => updateProfile({ city: event.target.value })}
                    />
                  </label>
                  <label>
                    State
                    <input
                      autoComplete="address-level1"
                      value={profile.state}
                      onChange={(event) => updateProfile({ state: event.target.value })}
                    />
                  </label>
                  <label>
                    PIN code
                    <input
                      inputMode="numeric"
                      maxLength={6}
                      value={profile.pincode}
                      onChange={(event) => updateProfile({ pincode: event.target.value.replace(/\D/g, "") })}
                    />
                  </label>
                  <button className={styles.buttonPrimary} type="submit">
                    Save kitchen details
                  </button>
                </form>
              ) : (
                <div className={styles.profileSummary}>
                  <div className={styles.profileDetailRow}>
                    <span className={styles.profileDetailLabel}>Contact</span>
                    <p>
                      {profile.phone || "No phone added"}
                      {profile.email ? ` · ${profile.email}` : ""}
                    </p>
                  </div>
                  <div className={styles.profileDetailRow}>
                    <span className={styles.profileDetailLabel}>Address</span>
                    <p>
                      {[profile.address, profile.landmark, profile.city, profile.state, profile.pincode]
                        .filter(Boolean)
                        .join(", ") || "No saved delivery address yet. Click 'Edit profile details' above to add one."}
                    </p>
                  </div>
                  {profileMessage && <span className={styles.formSuccess} role="status">{profileMessage}</span>}
                </div>
              )}
            </section>

            {/* Orders Section */}
            <section className={styles.accountCard + " " + styles.accountOrders}>
              <div className={styles.accountCardTitle}>
                <div>
                  <span className={styles.eyebrow}>Orders & delivery</span>
                  <h2>Your order history</h2>
                </div>
                <span className={styles.trackingBadge}>{history.length} {history.length === 1 ? "order" : "orders"}</span>
              </div>

              {history.length ? (
                <div className={styles.orderHistoryList}>
                  {history.map((placedOrder) => {
                    const status = ["Order received", "Being prepared", "On its way", "Out for delivery", "Delivered"][
                      Math.max(0, Math.min(4, placedOrder.trackingStep ?? 0))
                    ];
                    return (
                      <article className={styles.orderHistoryItem} key={placedOrder.id}>
                        <div className={styles.orderHistoryHeader}>
                          <div>
                            <span className={styles.eyebrow}>
                              {new Date(placedOrder.placedAt).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })}
                            </span>
                            <h3>Order #{placedOrder.id}</h3>
                          </div>
                          <span className={styles.trackingBadge}>{status}</span>
                        </div>

                        <div className={styles.orderHistoryProducts}>
                          {placedOrder.items.map((item) => (
                            <div key={item.productId + item.packSize} className={styles.orderProductChip}>
                              <span className={styles.orderProductDot}>•</span>
                              <span>
                                <strong>{item.quantity} × {productById(item.productId)?.name}</strong>
                                <small>({item.packSize})</small>
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className={styles.orderHistoryFooter}>
                          <strong>Total: {formatPrice(placedOrder.total)}</strong>
                          <div className={styles.orderActionLinks}>
                            <Link href={`/order-confirmation?order=${placedOrder.id}`} className={styles.textButton}>
                              Track delivery <span aria-hidden="true">→</span>
                            </Link>
                            <Link href={`/review?order=${placedOrder.id}`} className={styles.textButton}>
                              Leave review <span aria-hidden="true">→</span>
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className={styles.accountEmpty}>
                  <div className={styles.emptyMark}>♡</div>
                  <h2>Your pantry journey begins here.</h2>
                  <p>Once you place an order, live delivery updates, cooking tips, and invoices will appear right here.</p>
                  <Link className={styles.buttonPrimary} href="/shop/all">
                    Explore Amma’s Spices
                  </Link>
                </div>
              )}
            </section>

            {/* Delivery Serviceability PIN Check */}
            <section className={styles.accountCard + " " + styles.accountRegionCheck}>
              <div>
                <span className={styles.eyebrow}>Fresh flavour, delivered to your door</span>
                <h2>Check your delivery PIN</h2>
                <p>Keep your delivery location verified for speedy doorstep drop-offs.</p>
              </div>
              <form className={styles.pinForm} onSubmit={checkAccountPin}>
                <label className="sr-only" htmlFor="account-pin">6-digit PIN code</label>
                <input
                  id="account-pin"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit PIN code"
                  value={servicePin}
                  onChange={(event) => saveServicePin(event.target.value.replace(/\D/g, ""))}
                />
                <button type="submit">Verify PIN</button>
              </form>
              {pinMessage && <span className={styles.formHint} role="status">{pinMessage}</span>}
            </section>

            {/* Saved Wishlist Favourites */}
            {savedProducts.length > 0 && (
              <section className={styles.accountSaved}>
                <div className={styles.accountSavedHeader}>
                  <span className={styles.eyebrow}>Saved for later</span>
                  <h2>Your kitchen favourites</h2>
                </div>
                <div className={styles.productGrid}>
                  {savedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} compact />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Aside Column */}
          <aside className={styles.profileAside}>
            {/* Thank-you Points */}
            <section className={styles.rewardCard}>
              <span className={styles.rewardStar}>✳</span>
              <span className={styles.eyebrow}>A little thank-you</span>
              <h2>{rewardPoints} <small>points</small></h2>
              <p>Earn 1 point for every ₹10 in your orders. Your points add up here for kitchen gifts.</p>
              {latestOrder && (
                <Link href={`/review?order=${latestOrder.id}`}>
                  {reviews.some((savedReview) => savedReview.orderId === latestOrder.id)
                    ? "View your review"
                    : "Leave a review"}{" "}
                  <span aria-hidden="true">→</span>
                </Link>
              )}
            </section>

            {/* Referral Code */}
            <section className={styles.accountCard}>
              <span className={styles.eyebrow}>Share a little love</span>
              <h2>Your referral code</h2>
              <p>Know someone who loves traditional cooking? Share this code for ₹50 off their first order.</p>
              <div className={styles.referralCode}>AMMAHOME</div>
              <button className={styles.buttonOutline} type="button" onClick={copyReferralCode}>
                {copied ? "Copied to clipboard" : "Copy referral code"}
              </button>
              <span className={styles.formHint} role="status">
                {copied ? "AMMAHOME is copied and ready to share!" : "Your friend can enter this code at checkout."}
              </span>
            </section>

            {/* Subscribe & Refill */}
            <section className={styles.accountCard}>
              <span className={styles.eyebrow}>A refill when you need it</span>
              <h2>Subscribe & save</h2>
              <p>Choose a pantry favourite and a reminder rhythm that suits your kitchen routine.</p>
              <form className={styles.refillForm} onSubmit={submitRefill}>
                <label>
                  Product
                  <select
                    value={selectedRefillProduct}
                    onChange={(event) => {
                      setRefillProduct(event.target.value);
                      setRefillProductTouched(true);
                    }}
                  >
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Repeat every
                  <select
                    value={selectedRefillFrequency}
                    onChange={(event) => {
                      setRefillFrequency(event.target.value);
                      setRefillFrequencyTouched(true);
                    }}
                  >
                    <option value="30">30 days</option>
                    <option value="45">45 days</option>
                    <option value="60">60 days</option>
                  </select>
                </label>
                <label>
                  Email for reminders
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(event) => updateProfile({ email: event.target.value })}
                    placeholder="you@example.com"
                    required
                  />
                </label>
                <button className={styles.buttonPrimary} type="submit">
                  {subscription?.active ? "Update refill reminder" : "Save refill reminder"}
                </button>
                {subscription?.active && (
                  <button className={styles.removeCoupon} type="button" onClick={() => saveSubscription(null)}>
                    Pause my refill
                  </button>
                )}
                {refillMessage && <span className={styles.formSuccess} role="status">{refillMessage}</span>}
              </form>
              <p className={styles.formHint}>This preview saves a gentle reminder; no unexpected automated charges.</p>
            </section>
          </aside>
        </div>

        {/* Post-Purchase Reassurance Strip */}
        <section className={styles.postPurchaseNudges}>
          <article>
            <span className={styles.eyebrow}>Day-3 check-in</span>
            <h2>How did it taste at home?</h2>
            <p>
              {day3
                ? `Your review reminder is planned for ${day3.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                  })}.`
                : "After your delivery, we would love to hear how your family enjoyed the flavours."}
            </p>
            {latestOrder && (
              <Link className={styles.buttonOutline} href={`/review?order=${latestOrder.id}`}>
                Write a review <span aria-hidden="true">→</span>
              </Link>
            )}
          </article>
          <article>
            <span className={styles.eyebrow}>For another good meal</span>
            <h2>Keep a favourite close by.</h2>
            <p>Stock your pantry with freshly roasted coriander, sun-dried chillies, and stone-ground podis.</p>
            <Link className={styles.buttonPrimary} href="/shop/all">
              Browse the pantry <span aria-hidden="true">→</span>
            </Link>
          </article>
        </section>
      </div>
    </div>
  );
}

export function ReviewPage({ orderId = "" }: { orderId?: string }) {
  const { order, orders, reviews, saveReview } = useShop();
  const activeOrder = orderId ? orders.find((placedOrder) => placedOrder.id === orderId) ?? null : order;
  const existingReview = reviews.find((savedReview) => savedReview.orderId === (activeOrder?.id ?? "")) ?? null;
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState("");
  const [fileName, setFileName] = useState("");
  const [justSubmitted, setJustSubmitted] = useState(false);
  const submitted = Boolean(existingReview) || justSubmitted;
  const displayedRating = existingReview?.rating ?? rating;
  const displayedNote = existingReview?.note ?? note;

  function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rating < 1) return;
    saveReview(rating, note, fileName, activeOrder?.id);
    setJustSubmitted(true);
  }

  return (
    <div className={styles.flowPage}>
      <div className={styles.contentWidth}>
        <Breadcrumbs items={[{ label: "Your account", href: "/account" }, { label: "Share your review" }]} />
        <div className={styles.reviewLayout}>
          <section className={styles.reviewIntro}><span className={styles.eyebrow}>A Day-3 note from your kitchen</span><h1>How did it taste at home?</h1><p>Your words help another home find a new favourite. Share a little about the dish you made.</p>{activeOrder && <div className={styles.reviewOrder}><span className={styles.eyebrow}>For order #{activeOrder.id}</span>{activeOrder.items.map((item) => <span key={item.productId + item.packSize}>{productById(item.productId)?.name} · {item.packSize}</span>)}</div>}<div className={styles.reviewStars} aria-hidden="true">✳　✳　✳</div></section>
          <section className={styles.reviewCard}>
            {submitted ? <div className={styles.reviewThanks}><span className={styles.confirmationIcon}><span>✓</span></span><h2>Thank you for sharing.</h2><p>Your kitchen story has been saved in this preview. We’re glad you made something good.</p><Link className={styles.buttonPrimary} href="/account">Back to your account</Link></div> : (
              <form onSubmit={submitReview}>
                <label className={styles.ratingLabel}>Your rating</label>
                <div className={styles.ratingButtons} role="radiogroup" aria-label="Choose a rating">{[1, 2, 3, 4, 5].map((value) => <button className={value <= displayedRating ? styles.starSelected : ""} type="button" role="radio" aria-checked={displayedRating === value} aria-label={value + " stars"} key={value} onClick={() => setRating(value)}>★</button>)}</div>
                <label className={styles.reviewTextarea}>Tell us a little more<textarea rows={5} value={displayedNote} onChange={(event) => setNote(event.target.value)} placeholder="What did you make? What did everyone think?" required /></label>
                <label className={styles.uploadLabel}>Add a photo, if you like<input type="file" accept="image/*" onChange={(event) => setFileName(event.target.files?.[0]?.name ?? "")} /></label>
                {fileName && <span className={styles.fileName}>{fileName}</span>}
                <button className={styles.buttonPrimary + " " + styles.fullButton} type="submit" disabled={displayedRating === 0}>Share your review <span aria-hidden="true">→</span></button>
              </form>
            )}
          </section>
        </div>
        <section className={styles.subscribeStrip}><div><span className={styles.eyebrow}>A little note for later</span><h2>Keep a good thing on your shelf.</h2><p>Come back to your favourites whenever the pantry needs a refill.</p></div><Link className={styles.buttonLight} href="/shop/all">Shop the pantry <span aria-hidden="true">→</span></Link></section>
      </div>
    </div>
  );
}

export function SavedProductsPage() {
  const { wishlist, products: liveProducts } = useShop();
  const savedProducts = liveProducts.filter((product) => wishlist.includes(product.id));
  return (
    <div className={styles.flowPage}>
      <div className={styles.contentWidth}>
        <Breadcrumbs items={[{ label: "Saved favourites" }]} />
        <div className={styles.flowHeading}><div><span className={styles.eyebrow}>Keep a good thing close</span><h1>Your saved favourites</h1></div><span>{savedProducts.length} saved</span></div>
        {savedProducts.length ? <div className={styles.productGrid}>{savedProducts.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <div className={styles.emptyBag}><span className={styles.emptyMark} aria-hidden="true">♡</span><h2>Save a favourite for later.</h2><p>Tap the heart on a product card to keep it here for your next visit.</p><Link className={styles.buttonPrimary} href="/shop/all">Browse the pantry</Link></div>}
      </div>
    </div>
  );
}

export function EditorialPage({ page }: { page: "about" | "help" | "terms" }) {
  const copy = {
    about: { eyebrow: "Born from home, made for every home", title: "A little love, passed from one kitchen to another.", body: "Amma’s Recipes began with a homemade multipurpose masala and the care of a family kitchen. Today, we bring that same spirit to the flavours people reach for every day.", second: "Good food does not need to be complicated. It needs thoughtful ingredients, recipes with a story, and a little room at the table." },
    help: { eyebrow: "Here whenever you need us", title: "A helping hand for your order.", body: "We want your experience to feel as considered as the food we make. Your order page keeps delivery updates, and the account page is the place to ask about a return.", second: "For this local preview, checkout and order updates are shown in your browser. No messages are sent to a real delivery or support service." },
    terms: { eyebrow: "A few helpful details", title: "Terms of service.", body: "This local shop preview demonstrates a shopping journey for Amma’s Recipes. Product and price information shown here is sample catalogue content based on the current site.", second: "No payment is collected and orders created in this preview are stored only in this browser. For product details, follow the information printed on each pack." },
  }[page];
  return (
    <div className={styles.editorialPage}>
      <div className={styles.contentWidth}><Breadcrumbs items={[{ label: copy.title }]} /><div className={styles.editorialHero}><span className={styles.eyebrow}>{copy.eyebrow}</span><h1>{copy.title}</h1><p>{copy.body}</p><p>{copy.second}</p><Link className={styles.buttonPrimary} href="/shop/all">Browse the pantry <span aria-hidden="true">→</span></Link></div></div>
    </div>
  );
}
