import Image from "next/image";
import type { Testimonial } from "@/app/lib/testimonial-content";

export function TestimonialCard({ item, selected, position }: {
  item: Testimonial;
  selected?: boolean;
  position?: string;
}) {
  const caption = item.kind === "caption";
  return (
    <article className={`testimonial-card ${selected ? "selected-testimonial" : ""}`}
      aria-roledescription={position ? "slide" : undefined} aria-label={position}>
      <div className="testimonial-image">
        <Image src={item.image} alt={item.alt} fill sizes="(max-width: 767px) 250px, 320px" draggable={false} unoptimized />
      </div>
      <div className="testimonial-quote">
        {!caption && <span aria-hidden="true">“</span>}
        <p>
          {item.quote}
          {!caption && <span className="testimonial-quote-close" aria-hidden="true">”</span>}
        </p>
        <small>- {item.by || "From a home kitchen"}</small>
      </div>
    </article>
  );
}
