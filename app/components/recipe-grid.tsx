import type { Recipe } from "../lib/recipes";
import { RecipeCard } from "./recipe-card";

export function RecipeGrid({ recipes, className = "" }: { recipes: Recipe[]; className?: string }) {
  return (
    <div className={`recipe-grid ${className}`}>
      {recipes.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
    </div>
  );
}
