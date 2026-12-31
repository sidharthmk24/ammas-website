import Image from "next/image";
import Link from "next/link";
import { KitchenCategories } from "./components/home-sections";
import { Testimonials } from "./components/testimonials";
import { SiteHeader } from "./components/site-header";
import { PopularProducts } from "./components/popular-products";
import { SiteFooter } from "./components/site-footer";
import { Icon } from "./components/site-icons";
import { IntroLoader } from "./components/intro-loader";
import { HomeReveals } from "./components/home-reveals";

export default function HomePage() {
  return (
    <HomeReveals>
      <IntroLoader />
      <main className="home-page">
      <section className="hero-section" aria-labelledby="hero-title">
        <Image className="hero-photo hero-photo-desktop" src="/home-page/newhero.png" alt="Amma’s spice collection arranged on a sunlit kitchen counter" fill priority sizes="100vw" />
        <Image className="hero-photo hero-photo-mobile" src="/figma/f64e4.png" alt="Amma’s traditional spice blends ready for the home kitchen" fill priority sizes="(max-width: 768px) 100vw, 1px" />
        <SiteHeader />
        <div className="hero-copy">
          <div className="hero-promise">
            <Image src="/figma/ce589.svg" alt="" width={30} height={28} />
            <span>No Artificial Colours,<br className="mobile-only-break" /> Flavours and Preservatives</span>
          </div>
          <h1 id="hero-title">Traditional taste. Made with love.</h1>
          <p className="hero-description desktop-description">Family recipes, rooted in tradition and made for everyday cooking.</p>
          <p className="hero-description mobile-description">Spice blends from a family recipe, made to bring a little homemade goodness to your everyday meals.</p>
          <div className="hero-homemade"><Icon name="home" /> Homemade</div>
          <Link href="/shop/all" className="button button-green hero-cta">Shop now</Link>
        </div>
      </section>

        <KitchenCategories />

        <section className="popular-section" aria-labelledby="popular-title">
          <div className="popular-inner">
            <PopularProducts />
          </div>
        </section>

        <Testimonials />
      </main>
      <SiteFooter />
    </HomeReveals>
  );
}
