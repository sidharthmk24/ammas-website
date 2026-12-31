import { NextRequest, NextResponse } from "next/server";
import { getReviews } from "@/app/lib/admin-store";

export async function GET(req: NextRequest) {
  try {
    const productQuery = req.nextUrl.searchParams.get("product")?.trim().toLowerCase() ?? "";
    const allReviews = await getReviews();
    const approved = allReviews.filter((r) => {
      if (r.status !== "approved") return false;
      if (!productQuery) return true;
      return (r.product_name ?? "").trim().toLowerCase() === productQuery;
    });
    return NextResponse.json({ reviews: approved });
  } catch (err) {
    console.error("GET /api/reviews failed:", err);
    return NextResponse.json({ reviews: [] }, { status: 500 });
  }
}
