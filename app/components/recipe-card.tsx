"use client";

import Image from "next/image";
import Link from "next/link";
import { Icon } from "./site-icons";
import { useSite } from "./providers";
import type { Recipe } from "../lib/recipes";

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const { favorites, toggleFavorite } = useSite();
  const isFavorite = favorites.includes(recipe.slug);

  return (
    <article className="recipe-card">
      <Link className="recipe-card-image" href={`/recipes/${recipe.slug}`}>
        <Image src={recipe.image} alt={recipe.imageAlt} fill sizes="(max-width: 640px) 88vw, (max-width: 1024px) 45vw, 30vw" />
        <span className="recipe-card-label">{recipe.category}</span>
      </Link>
      <button
        type="button"
        className={`favorite-toggle ${isFavorite ? "is-saved" : ""}`}
        aria-label={isFavorite ? `Remove ${recipe.title} from favorites` : `Save ${recipe.title} to favorites`}
        aria-pressed={isFavorite}
        onClick={() => toggleFavorite(recipe.slug)}
      >
        <Icon name="heart" />
      </button>
      <div className="recipe-card-copy">
        <Link href={`/recipes/${recipe.slug}`} className="recipe-card-title">{recipe.title}</Link>
        <p>{recipe.description}</p>
        <div className="recipe-card-meta">
          <span><Icon name="clock" /> {recipe.prepTime + recipe.cookTime} min</span>
          <span>{recipe.difficulty}</span>
        </div>
      </div>
    </article>
  );
}
