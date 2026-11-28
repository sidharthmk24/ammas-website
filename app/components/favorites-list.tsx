"use client";

import Link from "next/link";
import { recipes } from "../lib/recipes";
import { RecipeGrid } from "./recipe-grid";
import { useSite } from "./providers";

export function FavoritesList() {
  const { favorites, ready } = useSite();
  const saved = recipes.filter((recipe) => favorites.includes(recipe.slug));
  if (!ready) return <div className="empty-state" aria-busy="true"><p>Opening your recipe box…</p></div>;
  if (!saved.length) {
    return (
      <div className="empty-state">
        <p className="eyebrow">Your recipe box is ready</p>
        <h2>No saved recipes yet</h2>
        <p>Tap the heart on a recipe you love and it will be waiting here next time.</p>
        <Link className="button button-green" href="/recipes">Explore the recipes</Link>
      </div>
    );
  }
  return <RecipeGrid recipes={saved} />;
}
