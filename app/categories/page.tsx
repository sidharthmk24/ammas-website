import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteShell } from "../components/site-shell";
import { categories, recipesForCategory } from "../lib/recipes";

export const metadata: Metadata = { title: "Recipe categories", description: "Find the right recipe by meal, mood or family tradition." };

export default function CategoriesPage() {
  return (
    <SiteShell>
      <main className="listing-page categories-page">
        <div className="page-container">
          <h1>Find something lovely to make.</h1>
          <p className="page-intro-copy">Choose a corner of Amma’s kitchen and find a recipe to bring to your table.</p>
          <div className="category-grid">
            {categories.map((category) => {
              const count = recipesForCategory(category.slug).length;
              return (
                <Link href={`/categories/${category.slug}`} className="category-card" key={category.slug}>
                  <div className="category-card-image"><Image src={category.image} alt="" fill sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw" /></div>
                  <div className="category-card-copy"><div><h2>{category.name}</h2><p>{category.description}</p></div><span className="category-count">{count} {count === 1 ? "recipe" : "recipes"}</span></div>
                </Link>
              );
            })}
          </div>
        </div>
      </main>
    </SiteShell>
  );
}
