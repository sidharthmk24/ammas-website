"use client";

import Image from "next/image";
import { type CSSProperties, useState, useRef, useCallback, useEffect } from "react";

const testimonials = [
  {
    image: "/recipes/mangalorean-egg-roast.jpg",
    quote: "Loved the Ghee roast masala. So flavourful and delicious, with that lovely homemade taste. Thank you, Amma’s Recipes!",
    by: "Priyachi",
    alt: "A bowl of rich Mangalorean ghee roast",
  },
  {
    image: "/recipes/ghee-roast-curry.jpg",
    quote: "The ghee roast masala is so easy to cook with. It tastes like something we would make at home.",
    by: "Ananya",
    alt: "A home-cooked dish made with Amma’s ghee roast masala",
  },
  {
    image: "/recipes/steamed-idlis.jpg",
    quote: "We tried the idlis with the coconut chutney and loved how fresh and comforting everything tasted.",
    by: "Meera",
    alt: "Fresh idlis steaming in a home kitchen",
  },
  {
    image: "/shop/delivery-parcel.jpg",
    quote: "The parcel arrived neatly tied with jute twine and a fresh herbal seal. It felt like receiving a gift from home.",
    by: "Kavya",
    alt: "Carefully wrapped Amma's spice delivery parcel",
  },
  {
    image: "/recipes/ghee-roast-curry.jpg",
    quote: "The aroma of roasted spices brought back fond memories of Sunday lunches at home. Absolutely authentic!",
    by: "Rohit",
    alt: "Home-cooked South Indian feast with Amma's spices",
  },
  {
    image: "/recipes/steamed-idlis.jpg",
    quote: "Pure ingredients and zero preservatives. You can truly taste the difference and care in every bite.",
    by: "Deepa",
    alt: "Steaming hot idlis with freshly made chutney",
  },
];

const TOTAL_UNIQUE = testimonials.length; // 6
// Triplicate the list for a seamless, infinite looping carousel
const REPEATED_TESTIMONIALS = [...testimonials, ...testimonials, ...testimonials];

// Step is card width + track gap
const CARD_STEP_DESKTOP = 390; // 360px card + 30px gap
const CARD_STEP_MOBILE = 296;  // 280px card + 16px gap

export function Testimonials() {
  // Start in the middle copy (index 6 maps to testimonial item 0)
  const [currentIndex, setCurrentIndex] = useState(TOTAL_UNIQUE);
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

    if (currentIndex >= TOTAL_UNIQUE * 2) {
      // Reached or passed set 2 -> silently normalize back to set 1
      setWithTransition(false);
      setCurrentIndex((curr) => curr - TOTAL_UNIQUE);
    } else if (currentIndex < TOTAL_UNIQUE) {
      // Reached below set 1 -> silently normalize back to set 1
      setWithTransition(false);
      setCurrentIndex((curr) => curr + TOTAL_UNIQUE);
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
    if (isHovered || isDragging) return;
    const interval = setInterval(() => {
      next();
    }, 5000);
    return () => clearInterval(interval);
  }, [isHovered, isDragging, next]);

  // Touch and drag handlers (infinite with no boundary limits)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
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
    if (e.key === "ArrowLeft") {
      previous();
    } else if (e.key === "ArrowRight") {
      next();
    }
  };

  const desktopOffset = -(currentIndex * CARD_STEP_DESKTOP) + dragOffset;
  const mobileOffset = -(currentIndex * CARD_STEP_MOBILE) + dragOffset;

  // Currently focused testimonial in the canonical 0..TOTAL_UNIQUE-1 domain
  const activeTestimonialIndex = ((currentIndex % TOTAL_UNIQUE) + TOTAL_UNIQUE) % TOTAL_UNIQUE;

  return (
    <section
      className="testimonials-section"
      aria-labelledby="testimonials-title"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="testimonials-heading-wrap">
        <div className="testimonial-doodle testimonial-doodle-left" aria-hidden="true">
          <Image src="/figma/27efa.svg" alt="" fill sizes="44px" />
        </div>
        <h2 id="testimonials-title">A Taste They Keep Coming Back To</h2>
        <div className="testimonial-doodle testimonial-doodle-right" aria-hidden="true">
          <Image src="/figma/2ade2.svg" alt="" fill sizes="44px" />
        </div>
      </div>

      <div
        className={`testimonial-track ${isDragging ? "is-dragging" : ""}`}
        role="region"
        aria-label="Customer testimonials"
        aria-live="polite"
        tabIndex={0}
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
        {REPEATED_TESTIMONIALS.map((testimonial, index) => {
          const isSelected = (index % TOTAL_UNIQUE) === activeTestimonialIndex;
          return (
            <article
              key={`${testimonial.by}-${index}`}
              className={`testimonial-card ${isSelected ? "selected-testimonial" : ""}`}
              aria-roledescription="slide"
              aria-label={`${(index % TOTAL_UNIQUE) + 1} of ${TOTAL_UNIQUE}`}
            >
              <div className="testimonial-image">
                <Image
                  src={testimonial.image}
                  alt={testimonial.alt}
                  fill
                  sizes="(max-width: 767px) 250px, 320px"
                  draggable={false}
                />
              </div>
              <div className="testimonial-quote">
                <span aria-hidden="true">“</span>
                <p>
                  {testimonial.quote}
                  <span className="testimonial-quote-close" aria-hidden="true">”</span>
                </p>
                <small>- {testimonial.by}</small>
              </div>
            </article>
          );
        })}
      </div>

      <div className="testimonials-bottom">
        <div className="testimonials-arrows carousel-arrows" aria-label="Testimonials carousel navigation">
          <button
            type="button"
            onClick={previous}
            aria-label="Previous testimonial"
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next testimonial"
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </section>
  );
}
