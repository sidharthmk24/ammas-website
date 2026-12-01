import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/app/lib/admin-auth";
import { deleteProduct, getProducts, upsertProduct } from "@/app/lib/admin-store";
import type { DbProduct } from "@/app/lib/admin-types";
import { isFirebaseConfigured } from "@/app/lib/firebase-admin";

export async function GET() {
  try {
    const products = await getProducts();
    return NextResponse.json({
      products,
      firebaseConnected: isFirebaseConfigured(),
    });
  } catch (err) {
    console.error("GET /api/admin/products failed:", err);
    return NextResponse.json({ error: "Failed to load products." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as Partial<DbProduct>;
    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Product name is required." }, { status: 400 });
    }

    const slug =
      body.id?.trim() ||
      body.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const price = Number(body.price) || 125;
    const primaryImage = body.image?.trim() || "/shop/delivery-parcel.jpg";
    const extraImages = Array.isArray(body.images)
      ? body.images.map((u) => (typeof u === "string" ? u.trim() : "")).filter(Boolean)
      : [];
    const gallery = Array.from(
      new Set([
        primaryImage,
        ...extraImages,
        ...(body.secondaryImage?.trim() ? [body.secondaryImage.trim()] : []),
      ])
    );

    const product: DbProduct = {
      id: slug,
      name: body.name.trim(),
      shortName: body.shortName?.trim() || body.name.trim(),
      category: body.category || "Spice Powders",
      tagline: body.tagline?.trim() || body.description?.trim() || "",
      description: body.description?.trim() || "",
      price,
      in_stock: body.in_stock !== false,
      image: gallery[0] || "/shop/delivery-parcel.jpg",
      secondaryImage: gallery[1] || gallery[0] || "/shop/delivery-parcel.jpg",
      images: gallery,
      badge: body.badge?.trim() || "Family favourite",
      packSizes:
        Array.isArray(body.packSizes) && body.packSizes.length > 0
          ? body.packSizes
          : [
              { label: "250 g", grams: 250, price: Math.ceil(price / 2 / 5) * 5 },
              { label: "500 g", grams: 500, price },
              { label: "1 kg", grams: 1000, price: price * 2 },
            ],
      origin: body.origin?.trim() || "Stone-ground in small batches in Mangalore",
      ingredients: body.ingredients?.trim() || "Whole sun-dried spices, zero additives",
      ammaTip: body.ammaTip?.trim() || "Bloom gently in warm ghee or oil before adding to your dish.",
      pairsWith: Array.isArray(body.pairsWith) ? body.pairsWith : [],
      created_at: body.created_at,
    };

    const saved = await upsertProduct(product, auth.email);
    return NextResponse.json({ product: saved });
  } catch (err) {
    console.error("POST /api/admin/products failed:", err);
    return NextResponse.json({ error: "Failed to save product." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  return POST(req);
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing product id." }, { status: 400 });
    }
    await deleteProduct(id, auth.email);
    return NextResponse.json({ deleted: id });
  } catch (err) {
    console.error("DELETE /api/admin/products failed:", err);
    return NextResponse.json({ error: "Failed to delete product." }, { status: 500 });
  }
}
