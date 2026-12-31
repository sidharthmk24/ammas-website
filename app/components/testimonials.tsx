"use client";

import Image from "next/image";
import { type CSSProperties, useState, useRef, useCallback, useEffect } from "react";

import type { TestimonialSection } from "@/app/lib/testimonial-content";
import { TestimonialCard } from "./testimonial-card";

// A small buffer at each end covers the viewport while the carousel wraps.
const BUFFER = 6;
// Step is card width + track gap
const CARD_STEP_DESKTOP = 390; // 360px card + 30px gap
const CARD_STEP_MOBILE = 296;  // 280px card + 16px gap

export function Testimonials() {
  const [section, setSection] = useState<TestimonialSection | null>(null);
  const items = section?.items ?? [];
  const count = items.length;
  const [currentIndex, setCurrentIndex] = useState(BUFFER);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/testimonials", { signal: controller.signal, cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(setSection)
      .catch(() => {
        if (!controller.signal.aborted) setSection({ title: "", items: [] });
      });
    return () => controller.abort();
  }, []);
  const [withTransition, setWithTransition] = useState(true);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const startXRef = useRef(0);
  const currentDragRef = useRef(0);
  const isDraggingRef = useRef(false);

  // Advance to next testimonial
  const next = useCallback(() => {
    setWithTransition(true);
    setCurrentIndex((current) => current + 1);
  }, []);

  // Return to previous testimonial
  const previous = useCallback(() => {
    setWithTransition(true);
    setCurrentIndex((current) => current - 1);
  }, []);

  // When sliding animation ends, silently normalize index to middle set without visual jump
  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.propertyName !== "transform") return;

    if (currentIndex >= BUFFER + count) {
      // Reached or passed set 2 -> silently normalize back to set 1
      setWithTransition(false);
      setCurrentIndex((curr) => curr - count);
    } else if (currentIndex < BUFFER) {
      // Reached below set 1 -> silently normalize back to set 1
      setWithTransition(false);
      setCurrentIndex((curr) => curr + count);
    }
  };

  // Re-enable transition smoothly after silent index normalization
  useEffect(() => {
    if (!withTransition) {
      const raf1 = requestAnimationFrame(() => {
        const raf2 = requestAnimationFrame(() => {
          setWithTransition(true);
        });
        return () => cancelAnimationFrame(raf2);
      });
      return () => cancelAnimationFrame(raf1);
    }
  }, [withTransition]);

  // Gentle auto-play that pauses when hovered or actively dragged
  useEffect(() => {
    if (count < 2 || isHovered || isDragging || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = setInterval(() => {
      next();
    }, 5000);
    return () => clearInterval(interval);
  }, [count, isHovered, isDragging, next]);

  // Touch and drag handlers (infinite with no boundary limits)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || count < 2) return;
    startXRef.current = e.clientX;
    currentDragRef.current = 0;
    isDraggingRef.current = true;
    setIsDragging(true);
    setWithTransition(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - startXRef.current;
    currentDragRef.current = deltaX;
    setDragOffset(deltaX);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}

    const deltaX = currentDragRef.current;
    setDragOffset(0);

    const threshold = 40;
    if (deltaX < -threshold) {
      next();
    } else if (deltaX > threshold) {
      previous();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (count < 2) return;
    if (e.key === "ArrowLeft") {
      previous();
    } else if (e.key === "ArrowRight") {
      next();
    }
  };

  if (section && !count) return null;
  const index = count === 1 ? 0 : currentIndex;
  const desktopOffset = -(index * CARD_STEP_DESKTOP) + dragOffset;
  const mobileOffset = -(index * CARD_STEP_MOBILE) + dragOffset;
  const total = count > 1 ? count + 2 * BUFFER : count;

  return (
    <section
      className="testimonials-section"
      aria-busy={!section}
      aria-labelledby="testimonials-title"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="testimonials-heading-wrap">
        <div className="testimonial-doodle testimonial-doodle-left" aria-hidden="true">
          <Image src="/figma/27efa.svg" alt="" fill sizes="44px" />
        </div>
        <h2 id="testimonials-title">{section?.title}</h2>
        <div className="testimonial-doodle testimonial-doodle-right" aria-hidden="true">
          <Image src="/figma/2ade2.svg" alt="" fill sizes="44px" />
        </div>
      </div>

      <div
        className={`testimonial-track ${isDragging ? "is-dragging" : ""}`}
        role="region"
        aria-label="Customer testimonials"
        aria-live="polite"
        tabIndex={count > 1 ? 0 : -1}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onTransitionEnd={handleTransitionEnd}
        style={{
          "--testimonial-offset-desktop": `${desktopOffset}px`,
          "--testimonial-offset-mobile": `${mobileOffset}px`,
          transition: withTransition && !isDragging ? undefined : "none",
        } as CSSProperties}
      >
        {Array.from({ length: total }, (_, slide) => {
          const position = ((slide - BUFFER) % count + count) % count;
          return (
            <TestimonialCard
              key={slide}
              item={items[position]}
              selected={slide === index}
              position={`${position + 1} of ${count}`}
            />
          );
        })}
      </div>

      <div className="testimonials-bottom" hidden={count < 2}>
        <div className="testimonials-arrows carousel-arrows" aria-label="Testimonials carousel navigation">
          <button
            type="button"
            onClick={previous}
            disabled={count < 2}
            aria-label="Previous testimonial"
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            type="button"
            onClick={next}
            disabled={count < 2}
            aria-label="Next testimonial"
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </section>
  );
}
