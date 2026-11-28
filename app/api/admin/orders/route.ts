import { NextResponse } from "next/server";
import { fetchAllOrders, updateOrderStatus, saveNewOrder } from "@/app/lib/admin-store";

export async function GET() {
  try {
    const orders = await fetchAllOrders();
    return NextResponse.json({ success: true, orders });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to load orders" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, orderId, step, status, orderData } = body;

    if (action === "create" && orderData) {
      const created = await saveNewOrder(orderData);
      return NextResponse.json({ success: true, order: created });
    }

    if (!orderId || typeof step !== "number") {
      return NextResponse.json({ error: "Missing orderId or step" }, { status: 400 });
    }

    const updated = await updateOrderStatus(orderId, step, status);
    if (!updated) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, order: updated });
  } catch (err: any) {
    console.error("Orders POST error:", err);
    return NextResponse.json({ error: err?.message || String(err) }, { status: 500 });
  }
}
