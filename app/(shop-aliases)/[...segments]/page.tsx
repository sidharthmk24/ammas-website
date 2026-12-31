import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CatalogPage, ProductPage } from "../../shop/components";
import { categories, categoryBySlug, productById } from "../../shop/data";
import { AccountPage } from "../../shop/account/account-page";
import {
  CartPage,
  CheckoutPage,
  EditorialPage,
  OrderConfirmationPage,
  ReviewPage,
  SavedProductsPage,
} from "../../shop/flow-pages";
import { ShopRouteFallback } from "../../shop/route-fallback";

type LocalShopRouteProps = {
  params: Promise<{ segments: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Pick<LocalShopRouteProps, "params">): Promise<Metadata> {
  const [section, slug] = (await params).segments;
  const product = section === "products" && slug ? productById(slug) : undefined;
  const collection = (section === "collections" || section === "categories") && slug ? categoryBySlug(slug) : undefined;
  if (product) return { title: product.name, description: product.description, openGraph: { title: product.name, description: product.description, images: [product.image] } };
  if (collection) return { title: collection.name, description: collection.description };

  const pageTitles: Record<string, string> = {
    account: "Your account",
    profile: "Your account",
    cart: "Your shopping bag",
    checkout: "Checkout",
    saved: "Saved favourites",
    review: "Share a review",
    "order-confirmation": "Order update",
    help: "Delivery and returns",
    terms: "Terms of service",
    privacy: "Privacy policy",
    collections: "Shop all",
    products: "Shop all",
    categories: "Shop all",
  };
  return { title: pageTitles[section] ?? "Amma’s Recipes shop", description: "Bring the flavours of Amma’s kitchen home." };
}

export default function LocalShopAliasPage({ params, searchParams }: LocalShopRouteProps) {
  return (
    <Suspense fallback={<ShopRouteFallback message="Getting your shop page ready…" />}>
      <LocalShopAliasContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function LocalShopAliasContent({ params, searchParams }: LocalShopRouteProps) {
  const [{ segments }, query] = await Promise.all([params, searchParams]);
  const [section, slug, ...extra] = segments;
  const search = Array.isArray(query.q) ? query.q[0] : query.q ?? "";
  const orderId = Array.isArray(query.order) ? query.order[0] : query.order ?? "";

  if (extra.length === 0) {
    if (section === "account" || section === "profile") return <AccountPage defaultSection={section === "profile" ? "profile" : "orders"} />;
    if (section === "cart") return <CartPage />;
    if (section === "checkout") return <CheckoutPage />;
    if (section === "saved") redirect("/favorites");
    if (section === "review") return <ReviewPage orderId={orderId} />;
    if (section === "order-confirmation") return <OrderConfirmationPage orderId={orderId} />;
    if (section === "help") return <EditorialPage page="help" />;
    if (section === "terms") return <EditorialPage page="terms" />;
    if (section === "privacy") return <EditorialPage page="privacy" />;
    if (section === "collections" && (!slug || slug === "all")) return <CatalogPage slug="all" query={search} />;
    if (section === "products" && !slug) return <CatalogPage slug="all" query={search} />;
  }

  if (extra.length === 0 && section === "collections" && slug && categoryBySlug(slug)) {
    return <CatalogPage slug={slug} query={search} />;
  }

  if (extra.length === 0 && section === "products" && slug && productById(slug)) {
    return <ProductPage productId={slug} />;
  }

  if (section === "categories" && !slug) {
    return <CatalogPage slug="all" query={search} />;
  }

  if (section === "categories" && slug && extra.length === 0 && categories.some((category) => category.slug === slug)) {
    return <CatalogPage slug={slug} query={search} />;
  }

  if (section === "products" && slug && !productById(slug)) notFound();
  if (section === "collections" && slug && !categoryBySlug(slug)) notFound();
  if (section === "categories" && slug && !categories.some((category) => category.slug === slug)) notFound();
  notFound();
}
