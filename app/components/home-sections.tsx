import Image from "next/image";
import Link from "next/link";
import {
  EverydayMasalasIllustration,
  BreakfastEssentialsIllustration,
  ReadyToEatIllustration,
} from "./kitchen-illustrations";

const kitchenCategories = [
  {
    title: "Everyday masalas",
    href: "/categories/traditional-recipes",
    Illustration: EverydayMasalasIllustration,
  },
  {
    title: "Breakfast essentials",
    href: "/categories/breakfast",
    Illustration: BreakfastEssentialsIllustration,
  },
  {
    title: "Ready to eat",
    href: "/categories/quick-and-easy",
    Illustration: ReadyToEatIllustration,
  },
];

export function KitchenCategories() {
  return (
    <section className="kitchen-section" aria-labelledby="kitchen-title">
      <div className="kitchen-leaf kitchen-leaf-left" aria-hidden="true"><Image src="/figma/d01d3.svg" alt="" fill sizes="220px" /></div>
      <div className="kitchen-leaf kitchen-leaf-right" aria-hidden="true"><Image src="/figma/cee7d.svg" alt="" fill sizes="220px" /></div>
      <h2 id="kitchen-title">From Our Kitchen to Yours</h2>
      <div className="kitchen-category-grid">
        {kitchenCategories.map(({ title, href, Illustration }) => (
          <Link key={title} href={href} className="kitchen-category" aria-label={title}>
            <div className="kitchen-illus-wrap">
              <Illustration />
            </div>
            <span>{title}</span>
          </Link>
        ))}
      </div>
      <Link className="button button-green kitchen-cta" href="/categories">Explore Products</Link>
    </section>
  );
}



