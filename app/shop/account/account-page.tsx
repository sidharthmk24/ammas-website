"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { EmailAuthForm } from "../components";
import { formatPrice } from "../data";
import { resizeProfilePhoto } from "../../lib/profile-photo";
import { useShop, type ShopperProfile, type ShopOrder } from "../shop-context";
import { checkDelivery, preview } from "../storefront";
import styles from "./account.module.css";

const sections = [
  { id: "orders", title: "My orders", short: "Orders" },
  { id: "profile", title: "Profile & address", short: "Profile" },
  { id: "saved", title: "Favourites", short: "Saved" },
  { id: "refills", title: "Refill reminders", short: "Refills" },
  { id: "rewards", title: "Rewards", short: "Rewards" },
] as const;

type Section = (typeof sections)[number]["id"];

const icons = {
  orders: <path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5" />,
  profile: <><circle cx="12" cy="7.5" r="4" /><path d="M4 21a8 7 0 0 1 16 0" /></>,
  saved: <path d="M12 21S2 14.4 2 8.6A5.4 5.4 0 0 1 12 5.8a5.4 5.4 0 0 1 10 2.8C22 14.4 12 21 12 21Z" />,
  refills: <path d="M20 10a8 8 0 0 0-14-3L3 10m0-6v6h6m-5 4a8 8 0 0 0 14 3l3-3m0 6v-6h-6" />,
  rewards: <path d="M3 8h18v5H3zM5 13v8h14v-8M12 8v13M12 8c-1-8-10-6-6-1 1 1 4 1 6 1Zm0 0c1-8 10-6 6-1-1 1-4 1-6 1Z" />,
  exit: <path d="M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5" />,
  arrow: <path d="M3 12h17m-6-6 6 6-6 6" />,
  pencil: <path d="m15 5 2-2a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3l-2 2m-4-4 4 4L8 20l-5 1 1-5z" />,
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  );
}

function AccountLabel() {
  return <p className={styles.label}><Image src="/figma/ce589.svg" width={22} height={20} alt="" /> My account</p>;
}

function DemoSignIn() {
  const { login } = useShop();
  const [error, setError] = useState("");

  function enterDemo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const identifier = String(form.get("identifier")).trim();
    if (!/^\S+@\S+\.\S+$/.test(identifier) && !/^(?:\+?91)?\d{10}$/.test(identifier.replace(/[\s-]/g, ""))) {
      setError("Enter a 10-digit mobile number or an email address.");
      return;
    }
    login({ identifier, name: String(form.get("name")) });
  }

  return (
    <details className={styles.preview}>
      <summary>Try a demo account</summary>
      <p>Preview the account on this device using sample details.</p>
      <div className={styles.actions}>
        <button type="button" onClick={() => login({ identifier: "98401 23456", name: "Priya Raman" })}>Sign in as Priya Raman</button>
        <button type="button" onClick={() => login({ identifier: "karthik@example.com", name: "Karthik S." })}>Sign in as Karthik</button>
      </div>
      <form className={styles.fields} onSubmit={enterDemo} autoComplete="off">
        <label>Mobile number or email<input name="identifier" required onChange={() => setError("")} /></label>
        <label>Your name (optional)<input name="name" /></label>
        {error && <p role="alert">{error}</p>}
        <button className={styles.primary} type="submit">Open preview</button>
      </form>
    </details>
  );
}

function SignInPage() {
  return (
    <div className={styles.signIn}>
      <div className={styles.photo}>
        <Image src="/shop/shop-hero.jpg" alt="" fill loading="eager" sizes="(max-width: 740px) 100vw, 50vw" />
      </div>
      <section className={styles.signInContent}>
        <AccountLabel />
        <EmailAuthForm page />
        {preview && <DemoSignIn />}
      </section>
    </div>
  );
}

function EmptyList({ saved = false }: { saved?: boolean }) {
  return (
    <div className={styles.empty}>
      <Image src={saved ? "/figma/3a623.svg" : "/figma/8c325.svg"} alt="" width={220} height={saved ? 139 : 109} />
      <h3>{saved ? "No favourites yet" : "No orders yet"}</h3>
      <p>{saved ? "Tap the heart on a product to save it here." : "Once you place an order, you can track it here."}</p>
      <Link className={styles.primary} href="/shop/all">Shop the pantry <Icon name="arrow" /></Link>
    </div>
  );
}

function Orders({ history }: { history: ShopOrder[] }) {
  const { getProduct, reviews } = useShop();
  if (!history.length) return <EmptyList />;
  return history.map(order => {
    const status = ["Order received", "Being prepared", "On its way", "Out for delivery", "Delivered"][order.trackingStep] ?? "Order received";
    const query = "?order=" + encodeURIComponent(order.id);
    return (
      <article className={styles.order} key={order.id}>
        <header>
          <div>
            <h3>Order #{order.id}</h3>
            <time dateTime={order.placedAt}>{new Date(order.placedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</time>
          </div>
          <span className={styles.status}>{status}</span>
        </header>
        <ul>
          {order.items.map(item => {
            const product = getProduct(item.productId);
            return (
              <li className={styles.product} key={item.productId + item.packSize}>
                {product && <Image src={product.image} alt="" width={60} height={60} />}
                <div>
                  <strong>{product?.name ?? item.productId}</strong>
                  <p>{item.packSize} · Qty {item.quantity}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <footer>
          <strong>Total {formatPrice(order.total)}</strong>
          <div className={styles.actions}>
            <Link href={"/review" + query}>{reviews.some(r => r.orderId === order.id) ? "View review" : "Leave a review"}</Link>
            <Link href={"/order-confirmation" + query}>{order.trackingStep === 4 ? "View delivery" : "Track delivery"} <Icon name="arrow" /></Link>
          </div>
        </footer>
      </article>
    );
  });
}

function Favourites() {
  const { products, wishlist, toggleWishlist, addToCart, items } = useShop();
  const saved = products.filter(product => wishlist.includes(product.id));
  if (!saved.length) return <EmptyList saved />;
  return (
    <ul className={styles.saved}>
      {saved.map(product => {
        const pack = product.packSizes[1] ?? product.packSizes[0];
        const inBag = items.some(item => item.productId === product.id && item.packSize === pack.label);
        return (
          <li key={product.id} className={styles.product}>
            <Image src={product.image} alt="" width={82} height={82} />
            <div>
              <Link href={"/products/" + product.id}>{product.name}</Link>
              <p>{formatPrice(pack.price)} · {pack.label}</p>
              {inBag
                ? <Link className={styles.link} href="/cart">View bag <Icon name="arrow" /></Link>
                : <button type="button" className={styles.link} onClick={() => addToCart(product.id, pack.label)}>Add to bag</button>}
            </div>
            <button type="button" className={styles.heart} aria-label={"Remove " + product.name + " from favourites"} onClick={() => toggleWishlist(product.id)}>
              <Icon name="saved" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function PinCheck() {
  const { servicePin, saveServicePin } = useShop();
  const [message, setMessage] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = checkDelivery(servicePin);
    setMessage(typeof result === "string" ? result : (preview ? "Demo delivery" : "Estimated delivery") + " to " + result.pin + " · " + result.date);
  }
  return (
    <form className={styles.pin} onSubmit={submit}>
      <h3>Check delivery</h3>
      <div>
        <input aria-label="Delivery PIN code" inputMode="numeric" maxLength={6} placeholder="6-digit PIN code"
          value={servicePin} onChange={event => {
            saveServicePin(event.target.value.replace(/\D/g, ""));
            setMessage("");
          }} />
        <button type="submit" className={styles.primary}>Check PIN</button>
      </div>
      <p role="status">{message || (preview ? "Try a sample PIN such as 575001 or 560001." : "Enter a PIN code to estimate delivery.")}</p>
    </form>
  );
}

function Profile() {
  const { profile, saveProfile, saveServicePin } = useShop();
  const [draft, setDraft] = useState<ShopperProfile | null>(null);
  const [message, setMessage] = useState("");
  const photoInputRef = useRef<HTMLInputElement>(null);
  const address = [profile.address, profile.landmark, profile.city, profile.state, profile.pincode].filter(Boolean).join(", ");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    saveProfile({ ...draft, name: draft.name.trim() });
    if (draft.pincode !== profile.pincode) saveServicePin(draft.pincode);
    setDraft(null);
    setMessage("Your details have been saved in this browser.");
  }

  async function handleDraftPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !draft) return;
    try {
      const resized = await resizeProfilePhoto(file);
      setDraft({ ...draft, photoURL: resized });
    } catch {
      setMessage("Could not load that image. Please try another.");
    }
  }

  if (draft) {
    const field = (key: Exclude<keyof ShopperProfile, "photoURL">, label: string, autoComplete?: string, type = "text") => (
      <label className={key === "address" || key === "name" ? styles.wide : undefined}>
        {label}
        <input type={type} autoComplete={autoComplete} required={key === "name"}
          pattern={key === "pincode" ? "[1-9][0-9]{5}" : key === "name" ? ".*\\S.*" : undefined}
          inputMode={key === "pincode" ? "numeric" : undefined} maxLength={key === "pincode" ? 6 : undefined}
          value={draft[key] ?? ""} onChange={event => setDraft({ ...draft, [key]: event.target.value })} />
      </label>
    );
    return (
      <form className={styles.fields} onSubmit={submit}>
        <div className={`${styles.wide} ${styles.profilePhotoRow}`}>
          <div className={styles.profilePhotoPreview}>
            {draft.photoURL ? (
              <img src={draft.photoURL} alt={draft.name || "Profile"} />
            ) : (
              <span>{(draft.name || draft.email || "A").trim().charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div className={styles.profilePhotoActions}>
            <input ref={photoInputRef} type="file" accept="image/*" onChange={handleDraftPhoto} hidden />
            <button type="button" className={styles.profilePhotoBtn} onClick={() => photoInputRef.current?.click()}>
              {draft.photoURL ? "Change photo" : "Add profile photo"}
            </button>
            {draft.photoURL && (
              <button type="button" className={styles.profilePhotoRemove} onClick={() => setDraft({ ...draft, photoURL: "" })}>
                Remove
              </button>
            )}
          </div>
        </div>
        {field("name", "Full name", "name")}
        {field("phone", "Mobile number", "tel", "tel")}
        {field("email", "Email address", "email", "email")}
        {field("address", "Street address", "street-address")}
        {field("landmark", "Apartment, floor or landmark")}
        {field("city", "City", "address-level2")}
        {field("state", "State", "address-level1")}
        {field("pincode", "PIN code", "postal-code")}
        <div className={styles.actions}>
          <button type="submit" className={styles.primary}>Save changes</button>
          <button type="button" onClick={() => setDraft(null)}>Cancel</button>
        </div>
      </form>
    );
  }

  return (
    <>
      {profile.photoURL && (
        <div className={styles.profilePhotoRow} style={{ marginBottom: "18px" }}>
          <div className={styles.profilePhotoPreview}>
            <img src={profile.photoURL} alt={profile.name || "Profile"} />
          </div>
          <span style={{ color: "var(--muted)", fontSize: "14px" }}>Profile photo</span>
        </div>
      )}
      <dl className={styles.details}>
        <div><dt>Full name</dt><dd>{profile.name || "Not added"}</dd></div>
        <div><dt>Mobile number</dt><dd>{profile.phone || "Not added"}</dd></div>
        <div><dt>Email address</dt><dd>{profile.email || "Not added"}</dd></div>
        <div><dt>Delivery address</dt><dd>{address || "No saved address yet"}</dd></div>
      </dl>
      <div className={styles.actions}>
        <button type="button" onClick={() => { setDraft(profile); setMessage(""); }}><Icon name="pencil" /> Edit details</button>
        <span role="status">{message}</span>
      </div>
      <PinCheck />
    </>
  );
}

function Refills() {
  const { products, profile, subscription, saveSubscription } = useShop();
  const [message, setMessage] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const product = products.find(item => item.id === form.get("product"));
    if (!product) return;
    saveSubscription({
      productId: product.id,
      packSize: (product.packSizes[1] ?? product.packSizes[0]).label,
      frequencyDays: Number(form.get("days")),
      email: String(form.get("email")).trim(),
      active: true,
    });
    setMessage("Reminder saved in this browser.");
  }

  return (
    <>
      <p className={styles.intro}>Choose a spice and how often you’d like to restock. This preference stays on this device. No email or automatic order is sent.</p>
      <form className={styles.fields} onSubmit={submit} onChange={() => setMessage("")}>
        <label className={styles.wide}>Product
          <select name="product" defaultValue={subscription?.productId}>
            {products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
          </select>
        </label>
        <label>Repeat every
          <select name="days" defaultValue={subscription?.frequencyDays ?? 30}>
            {[30, 45, 60].map(days => <option key={days} value={days}>{days} days</option>)}
          </select>
        </label>
        <label>Email for reminders<input name="email" type="email" defaultValue={subscription?.email ?? profile.email} autoComplete="email" placeholder="you@example.com" required /></label>
        <div className={styles.actions}>
          <button type="submit" className={styles.primary} disabled={!products.length}>{subscription?.active ? "Update reminder" : "Save reminder"}</button>
          {subscription?.active && (
            <button type="button" onClick={() => {
              saveSubscription({ ...subscription, active: false });
              setMessage("Reminder paused.");
            }}>Pause reminder</button>
          )}
        </div>
        <span role="status" className={styles.wide}>{message}</span>
      </form>
    </>
  );
}

function Rewards({ history }: { history: ShopOrder[] }) {
  const points = history.reduce((sum, order) => sum + Math.floor(order.total / 10), 0);
  const [message, setMessage] = useState("");
  async function copyCode() {
    try {
      await navigator.clipboard.writeText("AMMAHOME");
      setMessage("Code copied.");
    } catch {
      setMessage("Select the code to copy it manually.");
    }
  }
  return (
    <div className={styles.rewards}>
      <p className={styles.points}><strong>{points}</strong> {points === 1 ? "point" : "points"}</p>
      <p>Each ₹10 in an order earns you one point.</p>
      <h3>Your referral code</h3>
      <div className={styles.actions}>
        <code>AMMAHOME</code>
        <button type="button" onClick={copyCode}>Copy code</button>
        <span role="status">{message}</span>
      </div>
    </div>
  );
}

function Dashboard({ defaultSection }: { defaultSection: Section }) {
  const { profile, order, orders, logout } = useShop();
  const history = orders.length ? orders : order ? [order] : [];
  const query = useSearchParams();
  const selected = query.get("section") || defaultSection;
  const current = sections.find(section => section.id === selected) ?? sections[0];
  const firstName = profile.name.trim().split(/\s+/)[0];
  return (
    <>
      <header className={styles.welcome}>
        <div className={styles.width}>
          <div>
            <AccountLabel />
            <h1>{firstName ? "Welcome, " + firstName + "!" : "Welcome!"}</h1>
            <p>{profile.email || profile.phone}</p>
          </div>
          <Image src="/figma/fb397.svg" alt="" width={360} height={186} loading="eager" />
        </div>
      </header>
      <div className={styles.layout + " " + styles.width}>
        <div className={styles.menu}>
          <nav aria-label="Account sections">
            {sections.map(({ id, title, short }) => (
              <Link key={id} href={"?section=" + id} scroll={false} aria-current={current.id === id ? "page" : undefined}>
                <Icon name={id} />
                <span className={styles.long}>{title}</span>
                <span className={styles.short}>{short}</span>
              </Link>
            ))}
          </nav>
          <button className={styles.signOut} onClick={logout} type="button"><Icon name="exit" /> Sign out</button>
        </div>
        <section className={styles.content} aria-labelledby="account-section">
          <header className={styles.heading}>
            <h2 id="account-section" aria-live="polite">{current.title}</h2>
            {current.id === "orders" && <Link href="/help">Need help?</Link>}
          </header>
          {current.id === "orders" && <Orders history={history} />}
          {current.id === "profile" && <Profile />}
          {current.id === "saved" && <Favourites />}
          {current.id === "refills" && <Refills />}
          {current.id === "rewards" && <Rewards history={history} />}
        </section>
      </div>
    </>
  );
}

export function AccountPage({ defaultSection = "orders" }: { defaultSection?: Section }) {
  const { hydrated, isAuthenticated } = useShop();
  const previousLogin = useRef<boolean | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    if (previousLogin.current !== null && previousLogin.current !== isAuthenticated) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    previousLogin.current = isAuthenticated;
  }, [hydrated, isAuthenticated]);

  const loading = <p className={styles.loading} role="status">Opening your account…</p>;
  return (
    <div className={styles.account}>
      {!hydrated ? loading : isAuthenticated ? (
        <Suspense fallback={loading}><Dashboard defaultSection={defaultSection} /></Suspense>
      ) : <SignInPage />}
    </div>
  );
}
