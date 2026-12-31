import Link from "next/link";
import { recipes } from "../lib/recipes";

export function RecipeSuggestions({ query }: { query: string }) {
  const term = query.trim().toLowerCase();
  const matches = term && recipes.filter(recipe => recipe.title.toLowerCase().includes(term));
  if (!matches || !matches.length) return null;

  return (
    <div className="recipe-suggestions">
      <strong>From the recipe library</strong>
      {matches.map(recipe => <Link key={recipe.slug} href={"/recipes/" + recipe.slug}>{recipe.title} →</Link>)}
    </div>
  );
}
