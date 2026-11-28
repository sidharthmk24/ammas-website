import { NextResponse } from "next/server";
import { fetchAllTestimonials, toggleReviewApproval, removeReview } from "@/app/lib/admin-store";

export async function GET() {
  try {
    const reviews = await fetchAllTestimonials();
    return NextResponse.json({ success: true, reviews });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to load reviews" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { reviewId, isApproved } = await request.json();
    if (!reviewId || typeof isApproved !== "boolean") {
      return NextResponse.json({ error: "Missing reviewId or isApproved" }, { status: 400 });
    }
    const updated = await toggleReviewApproval(reviewId, isApproved);
    return NextResponse.json({ success: true, review: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to toggle review" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing review id" }, { status: 400 });
    }
    await removeReview(id);
    return NextResponse.json({ success: true, id });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to delete review" }, { status: 500 });
  }
}
