"use client";

import { useState } from "react";
import Link from "next/link";
import { ContactForm } from "../components/contact-form";
import { SiteShell } from "../components/site-shell";
import styles from "./contact.module.css";

const FAQ_CATEGORIES = [
  { id: "all", label: "All Questions" },
  { id: "spices", label: "Spices & Blends" },
  { id: "freshness", label: "Freshness & Purity" },
  { id: "orders", label: "Orders & Bulk" },
  // { id: "storage", label: "Storage Tips" },
];

const FAQS = [
  {
    id: 1,
    category: "spices",
    q: "Can I customize the heat or spice levels for young kids?",
    a: "Yes! Many families prefer milder seasoning for younger children. Our Rasam and Sambar powders use naturally sweet Byadagi chillies for rich aroma and deep red colour without harsh pungency. You can also mix half the recommended portion with a dollop of warm homemade ghee.",
  },
  {
    id: 2,
    category: "freshness",
    q: "How fresh are the spice powders when they reach my home?",
    a: "Every batch is stone-ground in small weekly runs at our Palakkad mill. We never warehouse ground spices for months. From roasting whole spices to heat-sealing in aroma-lock barrier pouches, our turnaround is usually under 72 hours.",
  },
  {
    id: 3,
    category: "orders",
    q: "Do you supply bulk orders for family weddings, pujas, or catering?",
    a: "Absolutely. We supply 5kg to 25kg bulk sealed packs for traditional events, family weddings, temple feasts, catering, and overseas travel packages. Select the 'Catering & Bulk' topic in the form above and our kitchen coordinator will share bespoke wholesale pricing.",
  },
  {
    id: 4,
    category: "storage",
    q: "How should I store the powders to preserve the stone-ground aroma?",
    a: "Transfer the blends into airtight glass or stainless-steel jars away from direct sunlight, moisture, and kitchen heat. Always use a dry spoon. Kept sealed in a cool pantry, the vibrant aromas remain peak-fresh for over 6 months.",
  },
  {
    id: 5,
    category: "freshness",
    q: "Are there any artificial colours, preservatives, or MSG added?",
    a: "Never. Every Amma's blend contains 100% whole, sun-dried natural spices with zero artificial colours, anti-caking agents, MSG, or chemical preservatives. What you taste is pure coastal heritage spice, roasted and ground just like Amma did.",
  },
  {
    id: 6,
    category: "orders",
    q: "What is the expected delivery time across India?",
    a: "Metro deliveries across South India typically arrive in 2–3 business days. For the rest of India, standard doorstep delivery takes 4–6 business days with live SMS and WhatsApp tracking updates every step of the journey.",
  },
];

export default function ContactPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(1); // first item open by default for immediate preview
  const [activeCategory, setActiveCategory] = useState("all");

  function toggleFaq(id: number) {
    setOpenFaq((curr) => (curr === id ? null : id));
  }

  const filteredFaqs =
    activeCategory === "all"
      ? FAQS
      : FAQS.filter((f) => f.category === activeCategory);

  return (
    <SiteShell>
      <main className={styles.contactWrapper}>
        <div className={styles.container}>
          {/* Main 2-Column Hero Section */}
          <div className={styles.heroGrid}>
            {/* Left Column: Contact Info */}
            <div className={styles.leftCol}>
              <div className={styles.headerCopy}>
                <span className={styles.contactEyebrow}>GET IN TOUCH</span>
                <h1 className={styles.mainTitle}>Contact Us</h1>
                <p className={styles.subtitle}>
                  For fastest response you can contact Amma’s Recipes by call or WhatsApp at{" "}
                  <strong>+91 98471 23456</strong>, by email at{" "}
                  <strong>hello@ammasrecipes.com</strong>, or visit our kitchen mill in Palakkad &amp; Bengaluru!
                </p>
              </div>

              <div className={styles.contactLinesList}>
                <div className={styles.contactLineRow}>
                  <span className={styles.contactLineLabel}>CALL OR TEXT</span>
                  <a href="tel:+919847123456" className={styles.contactLineValue}>
                    +91 98471 23456 
                  </a>
                </div>
                <div className={styles.contactLineRow}>
                  <span className={styles.contactLineLabel}>EMAIL</span>
                  <a href="mailto:hello@ammasrecipes.com" className={styles.contactLineValue}>
                    hello@ammasrecipes.com 
                  </a>
                </div>
                <div className={styles.contactLineRow}>
                  <span className={styles.contactLineLabel}>VISIT</span>
                  <a href="https://wa.me/919847123456" target="_blank" rel="noopener noreferrer" className={styles.contactLineValue}>
                    Palakkad &amp; Bengaluru, India 
                  </a>
                </div>
                <div className={styles.contactLineRow}>
                  <span className={styles.contactLineLabel}>HOURS</span>
                  <span className={styles.contactLineText}>Kitchen Desk, 9am to 7pm, Mon – Sat</span>
                </div>
              </div>
            </div>

            {/* Right Column: Contact Form */}
            <div className={styles.formCardOpen}>
              <ContactForm />
            </div>
          </div>

          {/* Interactive FAQs Accordion */}
          <section className={styles.faqSection} aria-labelledby="faq-title">
            <div className={styles.faqHeader}>
           
              <h2 id="faq-title">Frequently asked at the kitchen counter</h2>
              <p>Common questions about our traditional spices, deliveries, and custom orders.</p>
            </div>

            {/* Filter Category Pills */}
            <div className={styles.faqCategoryTabs} role="tablist" aria-label="FAQ Categories">
              {FAQ_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat.id}
                  className={`${styles.faqCategoryPill} ${activeCategory === cat.id ? styles.faqCategoryPillActive : ""}`}
                  onClick={() => {
                    setActiveCategory(cat.id);
                    setOpenFaq(null);
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Single-Column Accordion List */}
            <div className={styles.faqList}>
              {filteredFaqs.map((faq, index) => {
                const isOpen = openFaq === faq.id;
                const formattedNum = String(index + 1).padStart(2, "0");
                return (
                  <article
                    key={faq.id}
                    className={`${styles.faqItem} ${isOpen ? styles.faqItemOpen : ""}`}
                  >
                    <button
                      type="button"
                      className={styles.faqTrigger}
                      onClick={() => toggleFaq(faq.id)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-answer-${faq.id}`}
                    >
                      <span className={styles.faqIndex}>{formattedNum}</span>
                      <span className={styles.faqQuestionText}>{faq.q}</span>
                      <span className={styles.faqToggleBtn} aria-hidden="true">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 14 14"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          className={`${styles.faqToggleSvg} ${isOpen ? styles.faqToggleSvgOpen : ""}`}
                        >
                          <path d="M7 1V13M1 7H13" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                        </svg>
                      </span>
                    </button>
                    {isOpen && (
                      <div id={`faq-answer-${faq.id}`} className={styles.faqBody}>
                        <p>{faq.a}</p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {/* Reassurance Footer */}
            <div className={styles.faqFooter}>
              <div className={styles.faqFooterText}>
                <strong>Still have a question about our spices or an order?</strong>
                <span>We’re always glad to help. Reach out directly to Amma’s kitchen desk.</span>
              </div>
              <div className={styles.faqFooterActions}>
                <a
                  href="https://wa.me/919847123456"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.faqFooterBtnPrimary}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  Chat on WhatsApp
                </a>
                <a
                  href="tel:+919847123456"
                  className={styles.faqFooterBtnSecondary}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  Call Kitchen Desk
                </a>
              </div>
            </div>
          </section>
        </div>
      </main>
    </SiteShell>
  );
}
