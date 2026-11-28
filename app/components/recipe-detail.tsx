"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Recipe } from "../lib/recipes";
import { Icon } from "./site-icons";
import { RecipeGrid } from "./recipe-grid";
import { useSite } from "./providers";

function formatAmount(amount: number) {
  if (amount >= 10 || Number.isInteger(amount)) return String(amount);
  const whole = Math.floor(amount);
  const decimal = amount - whole;
  const fractions: [number, string][] = [[0.125, "⅛"], [0.25, "¼"], [0.33, "⅓"], [0.5, "½"], [0.66, "⅔"], [0.75, "¾"]];
  const fraction = fractions.find(([value]) => Math.abs(value - decimal) < 0.04)?.[1];
  if (fraction) return `${whole > 0 ? `${whole} ` : ""}${fraction}`;
  return Number(amount.toFixed(1)).toString();
}

export function RecipeDetail({ recipe, related }: { recipe: Recipe; related: Recipe[] }) {
  const { favorites, toggleFavorite } = useSite();
  const isFavorite = favorites.includes(recipe.slug);
  const [servings, setServings] = useState(recipe.servings);
  const [checkedIngredients, setCheckedIngredients] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  function copyLink() {
    navigator.clipboard?.writeText(window.location.href).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }).catch(() => setCopied(false));
  }

  return (
    <main className="recipe-detail-page">
      <div className="page-container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/recipes">Recipes</Link><span aria-hidden="true">/</span><span>{recipe.title}</span>
        </nav>

        <section className="recipe-detail-hero">
          <div className="recipe-detail-photo"><Image src={recipe.image} alt={recipe.imageAlt} fill priority sizes="(max-width: 767px) 100vw, 55vw" /></div>
          <div className="recipe-detail-intro">
            <h1>{recipe.title}</h1>
            <p>{recipe.description}</p>
            <div className="recipe-detail-meta">
              <span><strong><Icon name="clock" />{recipe.prepTime + recipe.cookTime} min</strong><small>Total time</small></span>
              <span><strong>{recipe.prepTime} min</strong><small>Prep</small></span>
              <span><strong>{recipe.cookTime} min</strong><small>Cook</small></span>
              <span><strong>{servings}</strong><small>Servings</small></span>
            </div>
            <div className="recipe-detail-actions">
              {/* <button type="button" className={`button button-outline ${isFavorite ? "is-saved" : ""}`} onClick={() => toggleFavorite(recipe.slug)} aria-pressed={isFavorite}>
                <Icon name="heart" /> {isFavorite ? "Saved recipe" : "Save recipe"}
              </button> */}
              <button type="button" className="button button-quiet" onClick={() => window.print()}><Icon name="print" /> Print</button>
              <button type="button" className="button button-quiet" onClick={copyLink}><Icon name="arrow" /> {copied ? "Link copied" : "Share"}</button>
            </div>
          </div>
        </section>

        <div className="recipe-detail-columns">
          <section className="ingredients-panel" aria-labelledby="ingredients-title">
            <div className="detail-section-heading">
              <div><h2 id="ingredients-title">Ingredients</h2></div>
              <div className="servings-control" aria-label="Adjust servings">
                <button type="button" onClick={() => setServings((current) => Math.max(1, current - 1))} aria-label="Reduce servings"><Icon name="minus" /></button>
                <span>{servings} servings</span>
                <button type="button" onClick={() => setServings((current) => Math.min(20, current + 1))} aria-label="Increase servings"><Icon name="plus" /></button>
              </div>
            </div>
            <ul className="ingredient-list">
              {recipe.ingredients.map((ingredient) => {
                const amount = formatAmount(ingredient.amount * servings / recipe.servings);
                const checked = checkedIngredients.includes(ingredient.id);
                return (
                  <li key={ingredient.id} className={checked ? "ingredient-checked" : ""}>
                    <label>
                      <input type="checkbox" checked={checked} onChange={() => setCheckedIngredients((current) => checked ? current.filter((id) => id !== ingredient.id) : [...current, ingredient.id])} />
                      <span className="ingredient-check" aria-hidden="true"><Icon name="check" /></span>
                      <span className="ingredient-name">{ingredient.name}</span>
                      <span className="ingredient-amount">{amount}{ingredient.unit ? ` ${ingredient.unit}` : ""}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <p className="ingredient-hint">Tick ingredients as you add them to your bowl.</p>
          </section>

          <section className="instructions-panel" aria-labelledby="instructions-title">
            <h2 id="instructions-title">How to make it</h2>
            <ol className="instruction-list">
              {recipe.instructions.map((instruction, index) => <li key={instruction}><span>{String(index + 1).padStart(2, "0")}</span><p>{instruction}</p></li>)}
            </ol>
          </section>
        </div>

        {related.length > 0 && <section className="related-recipes"><div className="section-heading"><div><p className="eyebrow">Keep cooking</p><h2>More from Amma’s kitchen</h2></div><Link className="text-link" href="/recipes">See all recipes <Icon name="arrow" /></Link></div><RecipeGrid recipes={related} /></section>}
      </div>
    </main>
  );
}
