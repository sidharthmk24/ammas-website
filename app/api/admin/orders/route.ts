import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/app/lib/admin-auth";
import { getOrders, updateOrderStatus, upsertOrder } from "@/app/lib/admin-store";
import type { DbOrder } from "@/app/lib/admin-types";

export async function GET() {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const orders = await getOrders();
    return NextResponse.json({ orders });
  } catch (err) {
    console.error("GET /api/admin/orders failed:", err);
    return NextResponse.json({ error: "Failed to load orders." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<DbOrder>;
    if (!body.customer_name?.trim() || !body.phone?.trim()) {
      return NextResponse.json({ error: "Customer name and phone are required." }, { status: 400 });
    }

    const order: DbOrder = {
      id: body.id || `AM${Date.now().toString().slice(-8)}`,
      placed_at: body.placed_at || new Date().toISOString(),
      customer_name: body.customer_name.trim(),
      phone: body.phone.trim(),
      email: body.email?.trim() || "",
      address: body.address?.trim() || "",
      landmark: body.landmark?.trim() || "",
      city: body.city?.trim() || "",
      state: body.state?.trim() || "",
      pincode: body.pincode?.trim() || "",
      delivery_slot: body.delivery_slot || "Any time",
      payment_method: body.payment_method || "UPI",
      coupon_code: body.coupon_code?.trim() || undefined,
      tracking_step: Number(body.tracking_step) || 1,
      tracking_status: body.tracking_status || "Order Placed",
      subtotal: Number(body.subtotal) || 0,
      discount: Number(body.discount) || 0,
      shipping: Number(body.shipping) || 0,
      total: Number(body.total) || 0,
      items: Array.isArray(body.items) ? body.items : [],
      notifications: body.notifications || { sms: true, email: true, whatsapp: true },
    };

    const saved = await upsertOrder(order);
    return NextResponse.json({ order: saved });
  } catch (err) {
    console.error("POST /api/admin/orders failed:", err);
    return NextResponse.json({ error: "Failed to place order." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as { orderId?: string; step?: number };
    if (!body.orderId || typeof body.step !== "number") {
      return NextResponse.json({ error: "orderId and step are required." }, { status: 400 });
    }
    const updated = await updateOrderStatus(body.orderId, body.step, auth.email);
    if (!updated) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("PATCH /api/admin/orders failed:", err);
    return NextResponse.json({ error: "Failed to update order." }, { status: 500 });
  }
}
