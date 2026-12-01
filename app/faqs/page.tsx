"use client";

import { useState } from "react";
import Link from "next/link";
import { SiteShell } from "../components/site-shell";
import styles from "../contact/contact.module.css";

const FAQ_CATEGORIES = [
  { id: "all", label: "All Questions" },
  { id: "spices", label: "Spices & Blends" },
  { id: "freshness", label: "Freshness & Purity" },
  { id: "orders", label: "Orders & Bulk" },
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
    a: "Absolutely. We supply 5kg to 25kg bulk sealed packs for traditional events, family weddings, temple feasts, catering, and overseas travel packages. Select the 'Catering & Bulk' topic in the Contact Us form and our kitchen coordinator will share bespoke wholesale pricing.",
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

export default function FaqsPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(1);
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
          <section className={styles.faqSection} style={{ marginTop: 0, paddingTop: 0, borderTop: 0 }} aria-labelledby="faq-title">
            <div className={styles.faqHeader}>
              <span className={styles.contactEyebrow}>KITCHEN HELP DESK</span>
              <h1 id="faq-title" className={styles.mainTitle} style={{ marginBottom: "10px" }}>
                Frequently asked at the kitchen counter
              </h1>
              <p>Common questions about our traditional spices, deliveries, and custom orders.</p>
            </div>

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

            <div className={styles.faqFooter}>
              <div className={styles.faqFooterText}>
                <strong>Still have a question about our spices or an order?</strong>
                <span>We’re always glad to help. Reach out directly to Amma’s kitchen desk.</span>
              </div>
              <div className={styles.faqFooterActions}>
                <Link href="/contact" className={styles.faqFooterBtnPrimary}>
                  Contact Us
                </Link>
                <a
                  href="https://wa.me/919847123456"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.faqFooterBtnSecondary}
                >
                  Chat on WhatsApp
                </a>
              </div>
            </div>
          </section>
        </div>
      </main>
    </SiteShell>
  );
}
