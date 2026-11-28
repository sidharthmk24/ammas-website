"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import styles from "../contact/contact.module.css";

export function ContactForm() {
  const [fields, setFields] = useState({
    name: "",
    email: "",
    phone: "",
    comment: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "failure">("idle");

  function handleChange(key: string, value: string) {
    setFields((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!fields.name.trim()) nextErrors.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (!fields.phone.trim()) {
      nextErrors.phone = "Please enter your phone number.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setStatus("loading");

    try {
      const res = await fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: "lead_" + Date.now().toString(),
          name: fields.name.trim(),
          phone: fields.phone.trim(),
          email: fields.email.trim(),
          source: "Contact Page",
          message: fields.comment.trim() || "(No comment provided)",
          status: "New",
        }),
      });

      if (res.ok) {
        setStatus("success");
      } else {
        setStatus("failure");
      }
    } catch {
      setStatus("failure");
    }
  }

  if (status === "success") {
    return (
      <div className={styles.successCard} role="status">
        <div className={styles.successIcon}>✓</div>
        <h2>Your message has reached Amma’s kitchen.</h2>
        <p>
          Thank you, <strong>{fields.name}</strong>. Our kitchen coordinator will get back to you at{" "}
          <strong>{fields.email}</strong> shortly.
        </p>
        <div className={styles.successActions}>
          <button
            type="button"
            className={styles.resetButton}
            onClick={() => {
              setStatus("idle");
              setFields({ name: "", email: "", phone: "", comment: "" });
            }}
          >
            Send another message
          </button>
          <Link href="/shop/all" className={styles.shopButton}>
            Browse Spices →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.openFormWrap}>
      {/* <p className={styles.openFormIntro}>
        You can also fill out the form with your name, email, and phone number and we will get back to you!
      </p> */}

      <form className={styles.boxedFormStack} onSubmit={handleSubmit} noValidate>
        <div className={styles.boxedFieldWrap}>
          <label className={styles.boxedField} htmlFor="contact-name">
            <span className={styles.boxedLabel}>Name*</span>
            <input
              id="contact-name"
              name="name"
              type="text"
              placeholder="e.g. Ananya Nair"
              value={fields.name}
              onChange={(e) => handleChange("name", e.target.value)}
              aria-invalid={Boolean(errors.name)}
            />
          </label>
          {errors.name && <p className={styles.fieldError}>{errors.name}</p>}
        </div>

        <div className={styles.boxedFieldWrap}>
          <label className={styles.boxedField} htmlFor="contact-email">
            <span className={styles.boxedLabel}>Email*</span>
            <input
              id="contact-email"
              name="email"
              type="email"
              placeholder="e.g. ananya@email.com"
              value={fields.email}
              onChange={(e) => handleChange("email", e.target.value)}
              aria-invalid={Boolean(errors.email)}
            />
          </label>
          {errors.email && <p className={styles.fieldError}>{errors.email}</p>}
        </div>

        <div className={styles.boxedFieldWrap}>
          <label className={styles.boxedField} htmlFor="contact-phone">
            <span className={styles.boxedLabel}>Phone*</span>
            <input
              id="contact-phone"
              name="phone"
              type="tel"
              placeholder="e.g. +91 98471 23456"
              value={fields.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
              aria-invalid={Boolean(errors.phone)}
            />
          </label>
          {errors.phone && <p className={styles.fieldError}>{errors.phone}</p>}
        </div>

        <div className={styles.boxedFieldWrap}>
          <label className={styles.boxedField} htmlFor="contact-comment">
            <span className={styles.boxedLabel}>Comment</span>
            <textarea
              id="contact-comment"
              name="comment"
              rows={5}
              placeholder="Leave us a message..."
              value={fields.comment}
              onChange={(e) => handleChange("comment", e.target.value)}
            />
          </label>
        </div>

        {status === "failure" && (
          <p className={styles.fieldError}>
            We could not submit your note right now. Please check your connection and try again.
          </p>
        )}

        <div className={styles.boxedSubmitRow}>
          <button type="submit" className={styles.boxedSubmitBtn} disabled={status === "loading"}>
            {status === "loading" ? "Sending…" : "Submit"}
          </button>
        </div>
      </form>
    </div>
  );
}
