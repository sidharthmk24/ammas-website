// Preview orders stay on this device. Live checkout requires explicit configuration.
export const preview = process.env.NEXT_PUBLIC_STOREFRONT_MODE !== "live";
export const freeDeliveryMinimum = 499;
export const deliveryFee = 35;
export const deliveryTerms = `₹${deliveryFee} delivery · Free from ₹${freeDeliveryMinimum} after discounts`;

export type Offer = { type: "percent" | "flat"; value: number; min_order: number };

export function orderTotals(subtotal: number, offer?: Offer) {
  const eligible = offer && subtotal >= offer.min_order;
  const discount = eligible ? Math.min(subtotal, offer.type === "percent" ? Math.round(subtotal * offer.value / 100) : offer.value) : 0;
  const net = subtotal - discount;
  const remaining = Math.max(0, freeDeliveryMinimum - net);
  const shipping = subtotal && remaining ? deliveryFee : 0;
  return { discount, shipping, total: net + shipping, remaining };
}

// Sample transit times in business days after dispatch. Never infer live coverage from PIN syntax.
const sampleRoutes: Record<string, number> = {
  "575001": 1, "560001": 2, "678001": 2, "600001": 3, "400001": 3, "110001": 4,
};

export type Delivery = { pin: string; date: string; slots: string[] };

export function checkDelivery(pin: string, now = new Date()): Delivery | string {
  if (!/^[1-9]\d{5}$/.test(pin)) return "Enter a valid six-digit PIN starting with 1–9 and try again.";
  const routes = preview ? sampleRoutes : liveRoutes();
  const transit = routes[pin];
  if (!Number.isInteger(transit) || transit < 1 || transit > 30) {
    return preview ? "Outside the demo area. Try 575001 or 560001." : "Delivery is unconfirmed. Try another PIN or contact support.";
  }
  // Dispatch on the next weekday in India. Count transit from the following business day.
  const day = new Date(now.getTime() + 330 * 60_000);
  for (let days = transit + 1; days > 0;) {
    day.setUTCDate(day.getUTCDate() + 1);
    if (day.getUTCDay() % 6 !== 0) days--;
  }
  const date = day.toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });
  return { pin, date, slots: ["9 am – 1 pm", "1 pm – 5 pm"].map(time => date + " · " + time) };
}

function liveRoutes(): Record<string, number> {
  try {
    return JSON.parse(process.env.NEXT_PUBLIC_DELIVERY_ROUTES || "{}") ?? {};
  } catch {
    return {};
  }
}

type Line = { productId: string; packSize: string; quantity: number };

export function changePack(items: Line[], productId: string, from: string, to: string) {
  const source = items.find(item => item.productId === productId && item.packSize === from);
  if (!source || from === to) return items;
  const target = items.find(item => item.productId === productId && item.packSize === to);
  if (!target) return items.map(item => item === source ? { ...item, packSize: to } : item);
  return items.filter(item => item !== source).map(item => item === target
    ? { ...item, quantity: item.quantity + source.quantity } : item);
}

// Local hooks for a future analytics integration. No identifiers or search text leave the page.
export function storefrontEvent(action: "no_results" | "view_product" | "add_to_bag" | "change_pack" | "begin_checkout" | "complete_order") {
  window.dispatchEvent(new CustomEvent("ammas:storefront", {
    detail: { action, preview, viewport: window.innerWidth <= 900 ? "compact" : "wide" },
  }));
}
