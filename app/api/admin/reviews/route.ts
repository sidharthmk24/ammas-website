import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/app/lib/admin-auth";
import { createReview, deleteReview, getReviews, moderateReview } from "@/app/lib/admin-store";
import type { DbTestimonial } from "@/app/lib/admin-types";

export async function GET() {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const reviews = await getReviews();
    return NextResponse.json({ reviews });
  } catch (err) {
    console.error("GET /api/admin/reviews failed:", err);
    return NextResponse.json({ error: "Failed to load reviews." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<DbTestimonial>;
    if (!body.author_name?.trim() || !body.quote?.trim()) {
      return NextResponse.json({ error: "Author name and review text are required." }, { status: 400 });
    }
    const saved = await createReview({
      id: body.id || `rev_${Date.now()}`,
      author_name: body.author_name.trim(),
      location: body.location?.trim() || "India",
      rating: Number(body.rating) || 5,
      quote: body.quote.trim(),
      product_name: body.product_name?.trim() || "",
      status: "pending",
    });
    return NextResponse.json({ review: saved });
  } catch (err) {
    console.error("POST /api/admin/reviews failed:", err);
    return NextResponse.json({ error: "Failed to submit review." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as { id?: string; status?: DbTestimonial["status"] };
    if (!body.id || !body.status) {
      return NextResponse.json({ error: "id and status are required." }, { status: 400 });
    }
    const updated = await moderateReview(body.id, body.status, auth.email);
    if (!updated) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }
    return NextResponse.json({ review: updated });
  } catch (err) {
    console.error("PATCH /api/admin/reviews failed:", err);
    return NextResponse.json({ error: "Failed to moderate review." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing review id." }, { status: 400 });
    }
    await deleteReview(id, auth.email);
    return NextResponse.json({ deleted: id });
  } catch (err) {
    console.error("DELETE /api/admin/reviews failed:", err);
    return NextResponse.json({ error: "Failed to delete review." }, { status: 500 });
  }
}
