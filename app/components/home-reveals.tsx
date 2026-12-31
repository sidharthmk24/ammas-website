"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Observe the rows independently so stacked cards don't finish offscreen on phones.
const targets = [
  ".kitchen-section > h2", ".kitchen-category", ".kitchen-cta",
  ".popular-heading", ".pantry-card", ".amma-illustration",
  ".testimonials-heading-wrap", ".testimonial-track", ".testimonials-bottom",
  ".footer-brand-column > *", ".footer-links-column > *", ".footer-address",
  ".footer-folk-art", ".footer-legal",
].join(", ");

export function HomeReveals({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const home = root.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!home || motion.matches || !("IntersectionObserver" in window)) return;

    const items = home.querySelectorAll<HTMLElement>(targets);
    const observer = new IntersectionObserver((entries) => {
      let delay = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const item = entry.target as HTMLElement;
        observer.unobserve(item);
        item.style.setProperty("--reveal-delay", `${delay}ms`);
        item.dataset.homeReveal = "visible";
        delay = Math.min(delay + 85, 255);
      }
    }, { rootMargin: "0px 0px -24px" });

    items.forEach((item) => { item.dataset.homeReveal = "waiting"; });

    // A tall first viewport can already include the start of the kitchen.
    function start() {
      items.forEach((item) => observer.observe(item));
    }
    if (window.scrollY > 0 || window.location.hash) start();
    else window.addEventListener("scroll", start, { once: true, passive: true });

    function cleanup() {
      window.removeEventListener("scroll", start);
      observer.disconnect();
      items.forEach((item) => {
        delete item.dataset.homeReveal;
        item.style.removeProperty("--reveal-delay");
      });
      motion.removeEventListener("change", cleanup);
    }
    motion.addEventListener("change", cleanup);
    return cleanup;
  }, []);

  return <div ref={root}>{children}</div>;
}
