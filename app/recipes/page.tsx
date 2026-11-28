import type { Metadata } from "next";
import { RecipeExplorer } from "../components/recipe-explorer";
import { SiteShell } from "../components/site-shell";
import { recipes } from "../lib/recipes";

export const metadata: Metadata = { title: "All recipes", description: "Explore the recipes that bring Amma’s kitchen to your table." };

export default function RecipesPage() {
  return (
    <SiteShell>
      <main className="listing-page">
        <div className="page-container">
          <p className="eyebrow">From our home to yours</p>
          <h1>Recipes for every day, and every gathering.</h1>
          <p className="page-intro-copy">Browse the family recipes that make an ordinary meal feel a little more like home.</p>
          <RecipeExplorer recipes={recipes} />
        </div>
      </main>
    </SiteShell>
  );
}
