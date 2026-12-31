"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { formatPrice, productById, products } from "./data";
import { useShop } from "./shop-context";
import styles from "./shop.module.css";
import { Breadcrumbs, ProductCard } from "./components";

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
          <div><h1>Your shopping bag</h1></div>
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
            </section>
            <aside className={styles.summaryCard}>
              <span className={styles.eyebrow}>Your little bundle</span>
              <h2>Order summary</h2>
              <form className={styles.couponForm} onSubmit={submitCoupon}>
                <label htmlFor="coupon">Have a code?</label>
                <div><input id="coupon" value={couponInput} onChange={(event) => setCouponInput(event.target.value)} placeholder="Enter offer code" /><button type="submit">{coupon ? "Applied" : "Apply"}</button></div>
                {couponMessage && <span className={couponError ? styles.formError : styles.formSuccess} role="status">{couponMessage}</span>}
                {coupon && <button className={styles.removeCoupon} type="button" onClick={() => { clearCoupon(); setCouponInput(""); setCouponMessage("Offer code removed."); setCouponError(false); }}>Remove {coupon}</button>}
                {!coupon && <small>Try AMMA10 for a little 10% thank you.</small>}
              </form>
              <div className={styles.summaryRows}>
                <div><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
                {discount > 0 && <div><span>{coupon || "Offer"} savings</span><span>−{formatPrice(discount)}</span></div>}
                <div><span>Delivery</span><span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span></div>
              </div>
              <div className={styles.summaryTotal}><span>Total</span><strong>{formatPrice(total)}</strong></div>
              <p className={styles.summaryTax}>All prices include applicable taxes.</p>
              <Link className={`${styles.buttonPrimary} ${styles.fullButton} ${styles.checkoutCtaDesktop}`} href="/checkout">Continue to checkout <span aria-hidden="true">→</span></Link>
              <div className={styles.paymentNote}><span aria-hidden="true">♧</span> Secure checkout, with delivery updates along the way.</div>
            </aside>
          </div>
        )}
      </div>

      {hydrated && items.length > 0 && (
        <div className={styles.mobileCheckoutBar}>
          <div className={styles.mobileCheckoutTotal}>
            <span>Total</span>
            <strong>{formatPrice(total)}</strong>
          </div>
          <Link className={styles.buttonPrimary} href="/checkout">
            Continue to checkout <span aria-hidden="true">→</span>
          </Link>
        </div>
      )}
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
  const { items, subtotal, discount, shipping, total, placeOrder, hydrated, profile, saveProfile, servicePin, saveServicePin, isAuthenticated } = useShop();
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
  const [pinLookupLoading, setPinLookupLoading] = useState(false);
  const [pinPlaces, setPinPlaces] = useState<string[]>([]);
  const [locatingPin, setLocatingPin] = useState(false);
  const [notifications, setNotifications] = useState({ sms: true, email: true, whatsapp: false });
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [stepError, setStepError] = useState("");

  useEffect(() => {
    if (hydrated && isAuthenticated && step === 1) {
      setStep(2);
    }
  }, [hydrated, isAuthenticated, step]);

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

  async function lookupPinDetails(targetPin: string) {
    if (!/^[1-9][0-9]{5}$/.test(targetPin)) {
      setPinChecked(false);
      setPinPlaces([]);
      setPinMessage("Please enter a valid 6-digit PIN code.");
      return;
    }
    saveServicePin(targetPin);
    setPinLookupLoading(true);
    setPinMessage("Looking up places for this PIN…");
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${targetPin}`);
      const data = (await res.json()) as Array<{
        Status?: string;
        PostOffice?: Array<{ Name?: string; Block?: string; District?: string; State?: string; Division?: string }>;
      }>;
      const entry = Array.isArray(data) ? data[0] : undefined;
      const offices = entry?.Status === "Success" && Array.isArray(entry.PostOffice) ? entry.PostOffice : [];
      if (offices.length > 0) {
        const primary = offices[0];
        const resolvedCity =
          (primary.Block && primary.Block !== "NA" ? primary.Block : "") ||
          primary.District ||
          primary.Division ||
          "";
        const resolvedState = primary.State || "";
        const placeNames = Array.from(
          new Set(offices.map((o) => o.Name?.trim()).filter((n): n is string => Boolean(n)))
        ).slice(0, 8);
        setPinPlaces(placeNames);
        saveProfile({
          ...profile,
          pincode: targetPin,
          city: resolvedCity || profile.city,
          state: resolvedState || profile.state,
          landmark: profile.landmark || placeNames[0] || "",
        });
        setPinChecked(true);
        setPinMessage(`Delivering to ${[resolvedCity, resolvedState].filter(Boolean).join(", ")} (${targetPin})`);
      } else {
        setPinPlaces([]);
        setPinChecked(true);
        saveProfile({ ...profile, pincode: targetPin });
        setPinMessage("PIN confirmed. Please verify your city and state below.");
      }
    } catch {
      setPinPlaces([]);
      setPinChecked(true);
      saveProfile({ ...profile, pincode: targetPin });
      setPinMessage("PIN confirmed. Fast express courier coverage available.");
    } finally {
      setPinLookupLoading(false);
    }
  }

  function checkPin() {
    void lookupPinDetails(effectivePin);
  }

  function detectCheckoutLocation() {
    if (locatingPin) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setPinMessage("Geolocation is not supported in this browser.");
      return;
    }
    setLocatingPin(true);
    setPinMessage("Detecting your current location…");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&addressdetails=1`
          );
          if (!res.ok) throw new Error("Reverse geocode failed");
          const data = (await res.json()) as { address?: { postcode?: string } };
          const detected = data.address?.postcode?.replace(/\D/g, "").slice(0, 6) ?? "";
          if (/^[1-9][0-9]{5}$/.test(detected)) {
            setPin(detected);
            setPinTouched(true);
            setLocatingPin(false);
            await lookupPinDetails(detected);
            return;
          }
          setPinMessage("Could not find a 6-digit PIN for your location. Please enter it manually.");
        } catch {
          setPinMessage("Unable to fetch location details. Please enter your 6-digit PIN.");
        } finally {
          setLocatingPin(false);
        }
      },
      () => {
        setLocatingPin(false);
        setPinMessage("Location access unavailable. Please enter your 6-digit PIN.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }

  function goToStep2() {
    setStepError("");
    if (!effectiveName.trim()) {
      setStepError("Please enter your full name.");
      return;
    }
    if (!/^[+0-9 ()-]{8,18}$/.test(effectivePhone.trim())) {
      setStepError("Please enter a valid mobile number.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(effectiveEmail.trim())) {
      setStepError("Please enter a valid email address.");
      return;
    }
    if (loginMode === "otp" && !otpVerified) {
      setStepError("Please verify your phone number with the OTP code to continue.");
      return;
    }
    saveProfile({
      ...profile,
      name: effectiveName.trim(),
      phone: effectivePhone.trim(),
      email: effectiveEmail.trim(),
    });
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goToStep3() {
    setStepError("");
    if (!profile.address.trim()) {
      setStepError("Please enter your street address.");
      return;
    }
    if (!profile.city.trim()) {
      setStepError("Please enter your city.");
      return;
    }
    if (!profile.state.trim()) {
      setStepError("Please enter your state.");
      return;
    }
    if (!/^[1-9][0-9]{5}$/.test(effectivePin)) {
      setStepError("Please enter a valid 6-digit PIN code.");
      return;
    }
    saveServicePin(effectivePin);
    saveProfile({ ...profile, pincode: effectivePin });
    setPinChecked(true);
    setPinMessage("PIN confirmed. Fast express courier coverage available.");
    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function finalizeOrder(resolvedPaymentMethod: string) {
    const order = placeOrder({
      customerName: effectiveName.trim(),
      phone: effectivePhone.trim(),
      email: effectiveEmail.trim(),
      address: profile.address.trim(),
      landmark: profile.landmark.trim(),
      city: profile.city.trim(),
      state: profile.state.trim(),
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
    if (step !== 3) {
      if (step === 1) goToStep2();
      else goToStep3();
      return;
    }
    if (loginMode === "otp" && !otpVerified) {
      setOtpFeedback("Please verify your phone number using the OTP code before placing the order.");
      setStep(1);
      return;
    }
    if (!/^[1-9][0-9]{5}$/.test(effectivePin)) {
      setPinMessage("Check the delivery PIN before placing your order.");
      setStep(2);
      return;
    }

    if (paymentMethod === "Cash on delivery") {
      finalizeOrder("Cash on delivery");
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
            customer_name: effectiveName.trim(),
            phone: effectivePhone.trim(),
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
          name: effectiveName.trim(),
          email: effectiveEmail.trim(),
          contact: effectivePhone.trim(),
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
            finalizeOrder(`Razorpay (${response.razorpay_payment_id})`);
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

  const checkoutStepsList = isAuthenticated
    ? [
        { num: 2 as const, displayNum: 1, title: "Delivery", subtitle: "Address & PIN" },
        { num: 3 as const, displayNum: 2, title: "Payment", subtitle: "Pay & confirm" },
      ]
    : [
        { num: 1 as const, displayNum: 1, title: "Your details", subtitle: "Contact & sign-in" },
        { num: 2 as const, displayNum: 2, title: "Delivery", subtitle: "Address & PIN" },
        { num: 3 as const, displayNum: 3, title: "Payment", subtitle: "Pay & confirm" },
      ];
  const currentDisplayStep = isAuthenticated ? Math.max(1, step - 1) : step;
  const totalDisplaySteps = checkoutStepsList.length;
  const progressPercent = isAuthenticated
    ? currentDisplayStep === 1 ? 0 : 100
    : step === 1 ? 0 : step === 2 ? 50 : 100;

  return (
    <div className={styles.flowPage}>
      <div className={styles.contentWidth}>
        <Breadcrumbs items={[{ label: "Your bag", href: "/cart" }, { label: "Checkout" }]} />
        <div className={styles.flowHeading}>
          <div>
            <h1>Let’s get it to your home.</h1>
          </div>
          <span className={styles.checkoutStepCounter}>Step {currentDisplayStep} of {totalDisplaySteps}</span>
        </div>

        <div className={styles.checkoutProgressWrap} aria-label="Checkout progress">
          <div className={styles.checkoutProgressTrack} aria-hidden="true">
            <div className={styles.checkoutProgressFill} style={{ width: `${progressPercent}%` }} />
          </div>
          <ol className={`${styles.checkoutProgressSteps} ${isAuthenticated ? styles.checkoutProgressTwo : ""}`}>
            {checkoutStepsList.map((item) => {
              const isDone = step > item.num;
              const isCurrent = step === item.num;
              return (
                <li
                  key={item.num}
                  className={`${styles.checkoutProgressStep} ${isCurrent ? styles.checkoutProgressCurrent : ""} ${isDone ? styles.checkoutProgressDone : ""}`}
                >
                  <button
                    type="button"
                    disabled={item.num > step}
                    onClick={() => {
                      if (item.num < step) {
                        setStepError("");
                        setStep(item.num);
                      }
                    }}
                    aria-current={isCurrent ? "step" : undefined}
                  >
                    <span className={styles.checkoutProgressBadge}>
                      {isDone ? "✓" : `0${item.displayNum}`}
                    </span>
                    <span className={styles.checkoutProgressMeta}>
                      <strong>{item.title}</strong>
                      <small>{item.subtitle}</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <form className={styles.checkoutLayout} onSubmit={submitOrder}>
          <div className={styles.checkoutForms}>
            {step === 1 && !isAuthenticated && (
              <section className={`${styles.checkoutCard} ${styles.checkoutStepPanel}`}>
                <div className={styles.checkoutSectionTitle}>
                  <span>01</span>
                  <div>
                    <h2>Your details</h2>
                    <p>Choose a quick sign-in or continue as a guest.</p>
                  </div>
                </div>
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
                {loginMode === "google" && <p className={styles.formHint} role="status">Google sign-in is shown as a preview here. Continue with the profile details below.</p>}
                <div className={styles.formGrid}>
                  <label>Full name<input name="name" autoComplete="name" value={effectiveName} onChange={(event) => { setName(event.target.value); setNameTouched(true); setStepError(""); }} placeholder="Your name" required /></label>
                  <label>Mobile number<input name="phone" type="tel" autoComplete="tel" inputMode="tel" value={effectivePhone} onChange={(event) => { setPhone(event.target.value); setPhoneTouched(true); setOtpVerified(false); setStepError(""); }} placeholder="+91 98765 43210" pattern="[+0-9 ()-]{8,18}" required /></label>
                  <label className={styles.formWide}>Email address<input name="email" type="email" autoComplete="email" value={effectiveEmail} onChange={(event) => { setEmail(event.target.value); setEmailTouched(true); setStepError(""); }} placeholder="you@example.com" required /></label>
                </div>
                <p className={styles.guestNote}>{loginMode === "guest" ? "Checking out as a guest is easy. Your order history stays in this browser preview." : "Your details are saved to this browser preview for order updates."}</p>
                {stepError && <p className={styles.checkoutStepError} role="alert">{stepError}</p>}
                <div className={styles.checkoutStepActions}>
                  <Link href="/cart" className={styles.buttonOutline}>← Back to bag</Link>
                  <button type="button" className={styles.buttonPrimary} onClick={goToStep2}>
                    Continue to delivery →
                  </button>
                </div>
              </section>
            )}

            {step === 2 && (
              <section className={`${styles.checkoutCard} ${styles.checkoutStepPanel}`}>
                <div className={styles.checkoutSectionTitle}>
                  <span>{isAuthenticated ? "01" : "02"}</span>
                  <div>
                    <h2>Where should we bring it?</h2>
                    <p>Enter your PIN code first to auto-fill your city, state, and local area.</p>
                  </div>
                </div>

                <div className={styles.formGrid}>
                  <div className={`${styles.formWide} ${styles.pinFieldWrap}`}>
                    <div className={styles.pinLabelRow}>
                      <label htmlFor="checkout-pin">PIN code</label>
                      <button
                        type="button"
                        className={styles.pinLocateBtn}
                        onClick={detectCheckoutLocation}
                        disabled={locatingPin || pinLookupLoading}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
                          <circle cx="12" cy="10" r="2.2" />
                        </svg>
                        {locatingPin ? "Detecting location…" : "Use current location"}
                      </button>
                    </div>
                    <div className={styles.pinInlineControl}>
                      <input
                        id="checkout-pin"
                        name="pincode"
                        autoComplete="postal-code"
                        inputMode="numeric"
                        maxLength={6}
                        pattern="[1-9][0-9]{5}"
                        value={effectivePin}
                        onChange={(event) => {
                          const nextPin = event.target.value.replace(/\D/g, "");
                          setPin(nextPin);
                          setPinTouched(true);
                          setPinChecked(false);
                          setPinPlaces([]);
                          setStepError("");
                          if (/^[1-9][0-9]{5}$/.test(nextPin)) {
                            void lookupPinDetails(nextPin);
                          }
                        }}
                        placeholder="Enter 6-digit PIN"
                        required
                      />
                      <button
                        type="button"
                        className={styles.pinInlineBtn}
                        onClick={checkPin}
                        disabled={pinLookupLoading || locatingPin}
                      >
                        {pinLookupLoading ? "Checking…" : "Check"}
                      </button>
                    </div>
                    {pinMessage && (
                      <p role="status" className={pinChecked ? styles.formSuccess : styles.formHint} style={{ margin: "6px 0 0", fontSize: "13px" }}>
                        {pinMessage}
                      </p>
                    )}
                    {pinPlaces.length > 0 && (
                      <div className={styles.pinPlaceChips} aria-label="Select locality">
                        <small>Areas:</small>
                        {pinPlaces.map((place) => (
                          <button
                            key={place}
                            type="button"
                            className={`${styles.pinPlaceChip} ${profile.landmark === place ? styles.pinPlaceChipActive : ""}`}
                            onClick={() => saveProfile({ ...profile, landmark: place })}
                          >
                            {place}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <label>City<input name="city" autoComplete="address-level2" value={profile.city} onChange={(event) => { saveProfile({ ...profile, city: event.target.value }); setStepError(""); }} placeholder="City" required /></label>
                  <label>State<input name="state" autoComplete="address-level1" value={profile.state} onChange={(event) => { saveProfile({ ...profile, state: event.target.value }); setStepError(""); }} placeholder="State" required /></label>
                  <label className={styles.formWide}>Street address<input name="address" autoComplete="street-address" value={profile.address} onChange={(event) => { saveProfile({ ...profile, address: event.target.value }); setStepError(""); }} placeholder="House number, building and street" required /></label>
                  <label className={styles.formWide}>Area or landmark <small>Optional</small><input name="landmark" value={profile.landmark} onChange={(event) => saveProfile({ ...profile, landmark: event.target.value })} placeholder="Locality, apartment or nearby landmark" /></label>
                </div>

                {stepError && <p className={styles.checkoutStepError} role="alert">{stepError}</p>}
                <div className={styles.checkoutStepActions}>
                  {isAuthenticated ? (
                    <Link href="/cart" className={styles.buttonOutline}>← Back to bag</Link>
                  ) : (
                    <button type="button" className={styles.buttonOutline} onClick={() => { setStepError(""); setStep(1); }}>
                      ← Back
                    </button>
                  )}
                  <button type="button" className={styles.buttonPrimary} onClick={goToStep3}>
                    Continue to payment →
                  </button>
                </div>
              </section>
            )}

            {step === 3 && (
              <section className={`${styles.checkoutCard} ${styles.checkoutStepPanel}`}>
                <div className={styles.checkoutSectionTitle}>
                  <span>{isAuthenticated ? "02" : "03"}</span>
                  <div>
                    <h2>Choose how to pay</h2>
                    <p>Pay securely online with Razorpay or choose Cash on delivery.</p>
                  </div>
                </div>

                <div className={styles.checkoutReviewStrip}>
                  <div>
                    <small>Delivering to</small>
                    <strong>{effectiveName} · {effectivePhone}</strong>
                    <span>{profile.address}{profile.landmark ? `, ${profile.landmark}` : ""}, {profile.city}, {profile.state} – {effectivePin}</span>
                  </div>
                  <button type="button" className={styles.checkoutEditBtn} onClick={() => setStep(2)}>Change</button>
                </div>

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

                <div className={styles.checkoutSubBlock}>
                  <h3>Delivery updates</h3>
                  <div className={styles.notificationOptions}>
                    {([ ["sms", "SMS", effectivePhone], ["email", "Email", effectiveEmail], ["whatsapp", "WhatsApp", effectivePhone] ] as const).map(([key, label, target]) => <label key={key}><input type="checkbox" checked={notifications[key]} onChange={(event) => setNotifications((current) => ({ ...current, [key]: event.target.checked }))} /><span><strong>{label}</strong><small>{target || "Add contact details above"}</small></span></label>)}
                  </div>
                </div>

                <div className={styles.checkoutStepActions}>
                  <button type="button" className={styles.buttonOutline} onClick={() => { setStepError(""); setStep(2); }}>
                    ← Back
                  </button>
                  <button className={styles.buttonPrimary} type="submit" disabled={paymentLoading}>
                    {paymentLoading
                      ? "Opening Razorpay…"
                      : paymentMethod === "Razorpay"
                      ? `Pay ${formatPrice(total)} with Razorpay →`
                      : "Place my order →"}
                  </button>
                </div>
              </section>
            )}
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
            <p className={styles.checkoutLegal}>By placing your order, you agree to our <Link href="/terms">terms of service</Link>.</p>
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
        {/* <span className={styles.eyebrow}>A good thing is on its way</span> */}
        <h1>Thank you, {activeOrder.customerName.split(" ")[0]}.</h1>
        <p>Your order is in our hands. The update preferences are saved for <strong>{activeOrder.phone}</strong>.</p>
        <div className={styles.orderNumber}>Order <strong>#{activeOrder.id}</strong><span>{formatPrice(activeOrder.total)}</span></div>
        <p className={styles.confirmationUpdatesNote}>Updates requested: {requestedChannels.length ? requestedChannels.join(", ") : "none"}. This preview does not send external messages.</p>
        <div className={styles.trackingCard}>
          <div className={styles.trackingHeader}><div><span className={styles.eyebrow}>Your order journey</span><h2>{steps[currentStep]}</h2></div><span className={styles.trackingBadge}>{currentStep === 4 ? "Delivered" : `Step ${currentStep + 1} of ${steps.length}`}</span></div>
          <ol className={styles.trackingSteps}>{steps.map((step, index) => <li className={index < currentStep ? styles.trackingComplete : index === currentStep ? styles.trackingCurrent : ""} key={step}><span>{index < currentStep ? "✓" : String(index + 1).padStart(2, "0")}</span><div><strong>{step}</strong>{index === currentStep && <small>{index === 0 ? "We’ve received your order." : "Your order update is saved in this preview."}</small>}</div></li>)}</ol>
          <button className={styles.buttonOutline} type="button" onClick={() => advanceTracking(activeOrder.id)} disabled={currentStep === steps.length - 1}>{currentStep === steps.length - 1 ? "Your order is delivered" : "Preview next tracking update"}</button>
          <p className={styles.formHint}>Updates are previewed here. SMS, email and WhatsApp delivery need live service connections.</p>
        </div>
        <div className={styles.packagingNote}>
          <div className={styles.packagingPhoto}>
            <Image src="/shop/delivery-parcel.jpg" alt="Artisanal hand-packed spice parcel from Amma's kitchen" fill style={{ objectFit: "cover" }} sizes="(max-width: 710px) 100vw, 240px" />
          </div>
          <div className={styles.packagingCopy}>
            <span className={styles.eyebrow}>Packed with care</span>
            <p>Every order is checked, wrapped thoughtfully in eco-friendly kraft packaging, and prepared with the same care we bring to a family kitchen.</p>
          </div>
        </div>
        <div className={styles.confirmationActions}><Link className={styles.buttonPrimary} href="/account">See your order details</Link><Link className={styles.buttonOutline} href="/shop/all">Back to the pantry</Link></div>
        <p className={styles.ecoNote}>Packed thoughtfully, with care for the little things and the planet.</p>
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

export function EditorialPage({ page }: { page: "about" | "help" | "terms" | "privacy" }) {
  const copy = {
    about: {
      eyebrow: "Born from home, made for every home",
      title: "A little love, passed from one kitchen to another.",
      body: "Amma’s Recipes began with a homemade multipurpose masala and the care of a family kitchen. Today, we bring that same spirit to the flavours people reach for every day.",
      second: "Good food does not need to be complicated. It needs thoughtful ingredients, recipes with a story, and a little room at the table.",
    },
    help: {
      eyebrow: "Delivery & returns",
      title: "Shipping, delivery & returns.",
      body: "Orders are packed fresh in small batches and dispatched within 1–2 business days across India. Free delivery applies automatically on orders over ₹499.",
      second: "If a pouch arrives damaged or you need help with an order, reach our kitchen desk on WhatsApp at +91 98471 23456 or email hello@ammasrecipes.com within 7 days of delivery for a replacement or refund.",
    },
    terms: {
      eyebrow: "Store policies",
      title: "Terms of service.",
      body: "By ordering from Amma’s Recipes (Vagmi Creations, Mangalore, Karnataka), you agree to provide accurate delivery and contact details so our courier partners can deliver your pantry items on time.",
      second: "All spice and chutney powders are FSSAI-licensed (21220204000647) and prepared without artificial colours, flavours, or preservatives. Please refer to the ingredient and allergen information printed on each pack.",
    },
    privacy: {
      eyebrow: "Your privacy",
      title: "Privacy policy.",
      body: "We collect only the information needed to prepare and deliver your orders—such as your name, delivery address, phone number, and email—along with your saved favourites in this browser.",
      second: "We never sell or rent your personal details to third parties. To update or remove your account information, visit My Account or email hello@ammasrecipes.com.",
    },
  }[page];
  return (
    <div className={styles.editorialPage}>
      <div className={styles.contentWidth}><Breadcrumbs items={[{ label: copy.title }]} /><div className={styles.editorialHero}><span className={styles.eyebrow}>{copy.eyebrow}</span><h1>{copy.title}</h1><p>{copy.body}</p><p>{copy.second}</p><Link className={styles.buttonPrimary} href="/shop/all">Browse the pantry <span aria-hidden="true">→</span></Link></div></div>
    </div>
  );
}
