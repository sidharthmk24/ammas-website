import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/app/lib/admin-auth";
import { deleteCoupon, getCoupons, upsertCoupon } from "@/app/lib/admin-store";
import type { DbCoupon } from "@/app/lib/admin-types";

export async function GET() {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const coupons = await getCoupons();
    return NextResponse.json({ coupons });
  } catch (err) {
    console.error("GET /api/admin/coupons failed:", err);
    return NextResponse.json({ error: "Failed to load coupons." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as Partial<DbCoupon>;
    if (!body.code?.trim()) {
      return NextResponse.json({ error: "Coupon code is required." }, { status: 400 });
    }

    const coupon: DbCoupon = {
      id: body.id || `coupon_${body.code.trim().toLowerCase().replace(/[^a-z0-9]/g, "")}`,
      code: body.code.trim().toUpperCase(),
      type: body.type === "flat" ? "flat" : "percent",
      value: Number(body.value) || 10,
      min_order: Number(body.min_order) || 0,
      active: body.active !== false,
      usage_count: Number(body.usage_count) || 0,
      description: body.description?.trim() || "",
      created_at: body.created_at,
    };

    const saved = await upsertCoupon(coupon, auth.email);
    return NextResponse.json({ coupon: saved });
  } catch (err) {
    console.error("POST /api/admin/coupons failed:", err);
    return NextResponse.json({ error: "Failed to save coupon." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing coupon id." }, { status: 400 });
    }
    await deleteCoupon(id, auth.email);
    return NextResponse.json({ deleted: id });
  } catch (err) {
    console.error("DELETE /api/admin/coupons failed:", err);
    return NextResponse.json({ error: "Failed to delete coupon." }, { status: 500 });
  }
}
