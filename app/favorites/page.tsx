import type { Metadata } from "next";
import { FavoritesList } from "../components/favorites-list";
import { SiteShell } from "../components/site-shell";

export const metadata: Metadata = { title: "Your saved recipes", description: "Recipes you have saved from Amma’s kitchen." };

export default function FavoritesPage() {
  return (
    <SiteShell>
      <main className="listing-page favorites-page">
        <div className="page-container"><p className="eyebrow">Your recipe box</p><h1>The ones to make again.</h1><p className="page-intro-copy">Your saved recipes stay close at hand on this device.</p><FavoritesList /></div>
      </main>
    </SiteShell>
  );
}
