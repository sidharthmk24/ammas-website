import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductPage } from "../../components";
import { products } from "../../data";
import { ShopRouteFallback } from "../../route-fallback";

type ProductRouteProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.id }));
}

export async function generateMetadata({ params }: ProductRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const product = products.find((item) => item.id === slug);
  if (!product) return { title: "Product not found" };
  return { title: product.name, description: product.description, openGraph: { title: product.name, description: product.description, images: [product.image] } };
}

export default function ProductRoute({ params }: ProductRouteProps) {
  return <Suspense fallback={<ShopRouteFallback message="Getting this pantry favourite ready…" />}><ProductRouteContent params={params} /></Suspense>;
}

async function ProductRouteContent({ params }: ProductRouteProps) {
  const { slug } = await params;
  if (!products.some((product) => product.id === slug)) notFound();
  return <ProductPage productId={slug} />;
}
