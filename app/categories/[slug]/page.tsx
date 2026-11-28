import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { RecipeExplorer } from "../../components/recipe-explorer";
import { SiteShell } from "../../components/site-shell";
import { categories, recipes, recipesForCategory } from "../../lib/recipes";

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = categories.find((item) => item.slug === slug);
  return category ? { title: category.name, description: category.description } : { title: "Category not found" };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();
  const filtered = recipesForCategory(slug);
  return (
    <SiteShell>
      <main className="listing-page">
        <div className="page-container">
          <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/categories">Categories</Link><span aria-hidden="true">/</span><span>{category.name}</span></nav>
          <h1>{category.name}</h1>
          <p className="page-intro-copy">{category.description}</p>
          <p className="results-count">{filtered.length} recipes in this collection</p>
          {filtered.length ? <RecipeExplorer recipes={recipes} fixedCategory={slug} /> : <div className="empty-state"><h2>More recipes are on the way.</h2><p>We’re still gathering this part of Amma’s recipe box.</p><Link href="/recipes" className="button button-green">Browse every recipe</Link></div>}
          <Link className="text-link category-back-link" href="/recipes">See all recipes <span aria-hidden="true">→</span></Link>
        </div>
      </main>
    </SiteShell>
  );
}
