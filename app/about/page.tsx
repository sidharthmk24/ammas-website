import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { NewsletterForm } from "../components/newsletter-form";
import { SiteShell } from "../components/site-shell";

export const metadata: Metadata = { title: "About Amma", description: "The family, tradition and everyday cooking behind Amma’s Recipes." };

export default function AboutPage() {
  return (
    <SiteShell>
      <main className="about-page">
        <section className="about-hero page-container">
          <div className="about-hero-copy"><h1>Good food begins with a little love.</h1><p>Amma’s Recipes brings the flavours of our family kitchen into yours - one familiar, comforting dish at a time.</p><Link className="button button-green" href="/shop/all">Explore the recipes</Link></div>
          <div className="about-hero-image"><Image src="/figma/f64e4.png" alt="Traditional spice blends ready for everyday family cooking" fill priority sizes="(max-width: 767px) 100vw, 50vw" /></div>
        </section>
        <section className="about-story page-container">
          <div className="about-story-image"><Image src="/recipes/mangalorean-egg-roast.jpg" alt="A lovingly prepared Mangalorean ghee roast" fill sizes="(max-width: 767px) 90vw, 42vw" /></div>
          <div>
            {/* <p className="eyebrow">Our kitchen &amp; team</p> */}
            <h2>The hands and hearts behind every batch.</h2>
            <p>
              From sourcing sun-dried whole spices to slow-roasting and stone-grinding each blend in small weekly
              batches, our kitchen team in Mangalore and Palakkad treats every pack like it is going to a family table.
            </p>
            <p>
              Have a question about our blends, bulk family event orders, or wholesale partnerships? Our kitchen
              coordinators are always happy to help - reach us by call or WhatsApp at +91 98471 23456 or email
              hello@ammasrecipes.com.
            </p>
            <Link className="text-link" href="/contact">
              Get in touch with our team <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
        <section className="about-note">
          <div className="about-note-leaf" aria-hidden="true">
            <Image src="/figma/cee7d.svg" alt="" width={115} height={190} />
          </div>
          <div>
            <div className="about-note-eyebrow-row">
              <Image src="/figma/ce589.svg" alt="" width={28} height={26} aria-hidden="true" />
              <p className="eyebrow">A note from Amma’s kitchen</p>
            </div>
            <h2>Good food is better shared.</h2>
            <p>Get a few family favourites and seasonal kitchen notes in your inbox.</p>
          </div>
          <NewsletterForm />
        </section>
      </main>
    </SiteShell>
  );
}
