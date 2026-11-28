import { Suspense } from "react";
import { ReviewPage } from "../flow-pages";
import { ShopRouteFallback } from "../route-fallback";

type ReviewRouteProps = { searchParams: Promise<{ order?: string | string[] }> };

export default function ReviewRoute({ searchParams }: ReviewRouteProps) {
  return <Suspense fallback={<ShopRouteFallback message="Preparing your kitchen story…" />}><ReviewContent searchParams={searchParams} /></Suspense>;
}

async function ReviewContent({ searchParams }: ReviewRouteProps) {
  const params = await searchParams;
  const orderId = Array.isArray(params.order) ? params.order[0] : params.order ?? "";
  return <ReviewPage orderId={orderId} />;
}
