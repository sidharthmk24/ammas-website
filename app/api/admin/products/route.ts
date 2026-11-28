import { NextResponse } from "next/server";
import { fetchAllProducts, saveProduct, removeProduct } from "@/app/lib/admin-store";

export async function GET() {
  try {
    const products = await fetchAllProducts();
    return NextResponse.json({ success: true, products });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to load products" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const product = await request.json();
    if (!product || !product.id || !product.name) {
      return NextResponse.json({ error: "Product id and name are required" }, { status: 400 });
    }
    const saved = await saveProduct(product);
    return NextResponse.json({ success: true, product: saved });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to save product" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing product id" }, { status: 400 });
    }
    await removeProduct(id);
    return NextResponse.json({ success: true, id });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to delete product" }, { status: 500 });
  }
}
