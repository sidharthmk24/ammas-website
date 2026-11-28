import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogPage } from "../components";
import { ShopRouteFallback } from "../route-fallback";

export const metadata: Metadata = {
  title: "Shop all",
  description: "A little something for every meal — browse all of Amma’s pantry favourites.",
};

type ShopAllPageProps = {
  searchParams: Promise<{ q?: string | string[] }>;
};

export default function ShopAllPage({ searchParams }: ShopAllPageProps) {
  return (
    <Suspense fallback={<ShopRouteFallback message="Finding a good thing for your pantry…" />}>
      <ShopAllContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ShopAllContent({ searchParams }: ShopAllPageProps) {
  const query = await searchParams;
  const search = Array.isArray(query.q) ? query.q[0] : query.q ?? "";
  return <CatalogPage slug="all" query={search} />;
}
