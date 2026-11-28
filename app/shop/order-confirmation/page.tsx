import { Suspense } from "react";
import { OrderConfirmationPage } from "../flow-pages";
import { ShopRouteFallback } from "../route-fallback";

type OrderConfirmationRouteProps = { searchParams: Promise<{ order?: string | string[] }> };

export default function OrderConfirmationRoute({ searchParams }: OrderConfirmationRouteProps) {
  return <Suspense fallback={<ShopRouteFallback message="Loading your order journey…" />}><OrderConfirmationContent searchParams={searchParams} /></Suspense>;
}

async function OrderConfirmationContent({ searchParams }: OrderConfirmationRouteProps) {
  const params = await searchParams;
  const orderId = Array.isArray(params.order) ? params.order[0] : params.order ?? "";
  return <OrderConfirmationPage orderId={orderId} />;
}
