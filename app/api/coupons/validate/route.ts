import { NextRequest, NextResponse } from "next/server";
import { validateCoupon } from "@/app/lib/admin-store";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { code?: string; subtotal?: number };
    const result = await validateCoupon(body.code || "", Number(body.subtotal) || 0);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ valid: false, discount: 0, message: "Could not verify promo code." }, { status: 400 });
  }
}
