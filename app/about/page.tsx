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
          <div className="about-hero-copy"><h1>Good food begins with a little love.</h1><p>Amma’s Recipes brings the flavours of our family kitchen into yours - one familiar, comforting dish at a time.</p><Link className="button button-green" href="/recipes">Explore the recipes</Link></div>
          <div className="about-hero-image"><Image src="/figma/f64e4.png" alt="Traditional spice blends ready for everyday family cooking" fill priority sizes="(max-width: 767px) 100vw, 50vw" /></div>
        </section>
        <section className="about-story page-container">
          <div className="about-story-image"><Image src="/recipes/mangalorean-egg-roast.jpg" alt="A lovingly prepared Mangalorean ghee roast" fill sizes="(max-width: 767px) 90vw, 42vw" /></div>
          <div><p className="eyebrow">Made with care</p><h2>A taste of home, shared generously.</h2><p>Some recipes are remembered by the handful: a pinch of chilli, a spoon of ghee, and the scent that tells you dinner is nearly ready. The recipes here are rooted in those everyday moments and the family traditions that gather around them.</p><p>We cook with the things that make a kitchen feel welcoming - fresh ingredients, thoughtful spice and the patience to let a dish find its own rhythm. These are recipes for busy weekdays, long lunches and the people we love to feed.</p><Link className="text-link" href="/categories">Browse by category <span aria-hidden="true">→</span></Link></div>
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
