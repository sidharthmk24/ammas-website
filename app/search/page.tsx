import type { Metadata } from "next";
import { Suspense } from "react";
import { RecipeExplorer } from "../components/recipe-explorer";
import { SiteShell } from "../components/site-shell";
import { recipes } from "../lib/recipes";

export const metadata: Metadata = { title: "Search recipes", description: "Search Amma’s collection of family recipes." };

async function SearchResults({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const params = await searchParams;
  const query = Array.isArray(params.q) ? params.q[0] ?? "" : params.q ?? "";
  return (
    <main className="listing-page search-page">
      <div className="page-container"><p className="eyebrow">Look around the kitchen</p><h1>{query ? `Recipes for “${query}”` : "What are you in the mood for?"}</h1><p className="page-intro-copy">Search for an ingredient, a dish or the feeling you’re after.</p><RecipeExplorer recipes={recipes} initialQuery={query} /></div>
    </main>
  );
}

function SearchFallback() {
  return <main className="listing-page search-page"><div className="page-container" aria-busy="true"><p className="eyebrow">Look around the kitchen</p><h1>Opening the recipe box…</h1></div></main>;
}

export default function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  return <SiteShell><Suspense fallback={<SearchFallback />}><SearchResults searchParams={searchParams} /></Suspense></SiteShell>;
}
