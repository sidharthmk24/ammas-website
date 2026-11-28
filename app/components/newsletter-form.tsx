"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "./site-icons";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setMessage("Please enter a valid email address.");
      setSubmitted(false);
      return;
    }
    setMessage("Thank you. You’re on Amma’s recipe list.");
    setSubmitted(true);
  }

  return (
    <form className="newsletter-form" onSubmit={submit} noValidate>
      <label htmlFor="newsletter-email">A little home cooking, straight to your inbox</label>
      <div className="newsletter-input-row">
        <input id="newsletter-email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setMessage(""); }} placeholder="Your email address" aria-describedby="newsletter-message" />
        <button type="submit" aria-label="Subscribe to the newsletter"><Icon name="arrow" /></button>
      </div>
      <p id="newsletter-message" className={submitted ? "form-message success" : "form-message"} role="status">{message}</p>
    </form>
  );
}
