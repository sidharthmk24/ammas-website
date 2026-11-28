import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecipeDetail } from "../../components/recipe-detail";
import { SiteShell } from "../../components/site-shell";
import { findRecipe, recipes } from "../../lib/recipes";

export function generateStaticParams() {
  return recipes.map((recipe) => ({ slug: recipe.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const recipe = findRecipe(slug);
  return recipe ? { title: recipe.title, description: recipe.description } : { title: "Recipe not found" };
}

export default async function RecipePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const recipe = findRecipe(slug);
  if (!recipe) notFound();
  const related = recipes.filter((item) => item.slug !== recipe.slug && (item.category === recipe.category || item.tags.some((tag) => recipe.tags.includes(tag)))).slice(0, 3);
  return <SiteShell><RecipeDetail recipe={recipe} related={related} /></SiteShell>;
}
