import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RecipeArticlePage } from "../../recipes-pages";
import { recipes } from "../../../lib/recipes";
import { ShopRouteFallback } from "../../route-fallback";

type RecipeRouteProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return recipes.map((recipe) => ({ slug: recipe.slug }));
}

export async function generateMetadata({ params }: RecipeRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const recipe = recipes.find((item) => item.slug === slug);
  if (!recipe) return { title: "Recipe not found" };
  return {
    title: `${recipe.title} | Kitchen Stories`,
    description: recipe.description,
    openGraph: { title: recipe.title, description: recipe.description, images: [recipe.image], type: "article" },
  };
}

export default function RecipeRoute({ params }: RecipeRouteProps) {
  return <Suspense fallback={<ShopRouteFallback message="Bringing a kitchen story to the table…" />}><RecipeRouteContent params={params} /></Suspense>;
}

async function RecipeRouteContent({ params }: RecipeRouteProps) {
  const { slug } = await params;
  const recipe = recipes.find((item) => item.slug === slug);
  if (!recipe) notFound();
  return <RecipeArticlePage recipe={recipe} />;
}
