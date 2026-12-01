import type { Metadata } from "next";
import { WishlistedProducts } from "../components/wishlisted-products";
import { SiteShell } from "../components/site-shell";

export const metadata: Metadata = {
  title: "Your saved favourites",
  description: "Wishlisted products you have saved from Amma’s pantry.",
};

export default function FavoritesPage() {
  return (
    <SiteShell>
      <main className="listing-page favorites-page">
        <div className="page-container">
          {/* <p className="eyebrow">Your pantry wishlist</p> */}
          <h1>Your saved favourites.</h1>
          <p className="page-intro-copy">Products you have wishlisted stay close at hand on this device.</p>
          <WishlistedProducts />
        </div>
      </main>
    </SiteShell>
  );
}
