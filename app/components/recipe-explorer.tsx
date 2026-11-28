"use client";

import { useMemo, useState } from "react";
import { categories, type Recipe } from "../lib/recipes";
import { RecipeGrid } from "./recipe-grid";
import { CustomDropdown } from "./custom-dropdown";

type Props = { recipes: Recipe[]; initialQuery?: string; fixedCategory?: string };

const SORT_OPTIONS = [
  { value: "popular", label: "Most popular" },
  { value: "newest", label: "Newest" },
  { value: "quickest", label: "Quickest" },
  { value: "title", label: "A to Z" },
];

export function RecipeExplorer({ recipes, initialQuery = "", fixedCategory = "" }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(fixedCategory);
  const [sort, setSort] = useState("popular");

  const categoryOptions = useMemo(() => [
    { value: "", label: "All categories" },
    ...categories.map((item) => ({ value: item.slug, label: item.name })),
  ], []);

  const visibleRecipes = useMemo(() => {
    const search = query.trim().toLowerCase();
    const categoryItem = categories.find((item) => item.slug === category);
    return recipes
      .filter((recipe) => {
        const searchValues = [recipe.title, recipe.description, recipe.category, ...recipe.tags].join(" ").toLowerCase();
        const selected = !categoryItem || [recipe.category, ...recipe.tags].some((item) => item.toLowerCase() === categoryItem.name.toLowerCase());
        return selected && (!search || searchValues.includes(search));
      })
      .sort((a, b) => {
        if (sort === "newest") return b.id.localeCompare(a.id);
        if (sort === "popular") return Number(Boolean(b.popular)) - Number(Boolean(a.popular)) || a.title.localeCompare(b.title);
        if (sort === "quickest") return a.prepTime + a.cookTime - (b.prepTime + b.cookTime);
        return a.title.localeCompare(b.title);
      });
  }, [category, query, recipes, sort]);

  return (
    <>
      <div className="recipe-controls" aria-label="Recipe filters">
        <form className="control-search" action="/search" method="get" role="search">
          <span className="sr-only">Search recipes</span>
          <span aria-hidden="true" className="control-search-icon">⌕</span>
          <input name="q" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search recipes" type="search" />
          <button className="sr-only" type="submit">Search</button>
        </form>
        <div className="control-dropdown-wrap">
          <CustomDropdown
            value={category}
            options={categoryOptions}
            onChange={setCategory}
            ariaLabel="Filter by category"
            id="filter-category"
          />
        </div>
        <div className="control-dropdown-wrap">
          <CustomDropdown
            value={sort}
            options={SORT_OPTIONS}
            onChange={setSort}
            ariaLabel="Sort recipes"
            id="sort-recipes"
          />
        </div>
      </div>
      <p className="results-count" aria-live="polite">{visibleRecipes.length} {visibleRecipes.length === 1 ? "recipe" : "recipes"} to explore</p>
      {visibleRecipes.length > 0 ? (
        <RecipeGrid recipes={visibleRecipes} />
      ) : (
        <div className="empty-state">
          <p className="eyebrow">Nothing simmering here</p>
          <h2>No recipes found</h2>
          <p>Try another search or choose a different category.</p>
          <button type="button" className="button button-outline" onClick={() => { setQuery(""); setCategory(fixedCategory); }}>Clear filters</button>
        </div>
      )}
    </>
  );
}
