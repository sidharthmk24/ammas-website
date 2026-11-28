import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogPage } from "../../components";
import { categories, categoryBySlug } from "../../data";
import { ShopRouteFallback } from "../../route-fallback";

type CollectionPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string | string[] }>;
};

type CollectionMetadataProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: CollectionMetadataProps): Promise<Metadata> {
  const { slug } = await params;
  const category = categoryBySlug(slug);
  if (!category) return { title: "Collection not found" };
  return { title: category.name, description: category.description };
}

export default function CollectionPage({ params, searchParams }: CollectionPageProps) {
  return <Suspense fallback={<ShopRouteFallback message="Finding a good thing for your pantry…" />}><CollectionRouteContent params={params} searchParams={searchParams} /></Suspense>;
}

async function CollectionRouteContent({ params, searchParams }: CollectionPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (!categoryBySlug(slug)) notFound();
  const search = Array.isArray(query.q) ? query.q[0] : query.q ?? "";
  return <CatalogPage slug={slug} query={search} />;
}
