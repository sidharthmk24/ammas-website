"use client";

import { useState, type KeyboardEvent } from "react";
import { checkDelivery, preview, type Delivery } from "./storefront";
import { useShop } from "./shop-context";
import styles from "./shop.module.css";

export function DeliveryCheck({ onChange }: { onChange?: (quote: Delivery | null) => void }) {
  const { servicePin, saveServicePin } = useShop();
  const [result, setResult] = useState<string | Delivery | null>(null);

  function check() {
    const quote = checkDelivery(servicePin);
    setResult(quote);
    onChange?.(typeof quote === "string" ? null : quote);
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      check();
    }
  }

  return (
    <div className={styles.pinLookup}>
      <div>
        <input name="pincode" inputMode="numeric" autoComplete={preview ? "off" : "postal-code"}
          maxLength={6} aria-label="Delivery PIN code" placeholder="Enter 6-digit PIN"
          value={servicePin} onKeyDown={handleKey} onChange={event => {
            saveServicePin(event.target.value.replace(/\D/g, ""));
            setResult(null);
            onChange?.(null);
          }} />
        <button type="button" onClick={check}>Check PIN</button>
      </div>
      <p role="status">
        {typeof result === "string" ? result : result && result.pin === servicePin
          ? (preview ? "Demo delivery" : "Estimated delivery") + " to " + result.pin + " · " + result.date
          : preview ? "Try a sample PIN such as 575001 or 560001." : "Check your PIN for a delivery estimate."}
      </p>
    </div>
  );
}
