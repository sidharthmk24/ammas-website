import { connection, NextResponse } from "next/server";
import { getTestimonials } from "@/app/lib/testimonial-store";

export async function GET() {
  await connection();
  try {
    const { title, items } = await getTestimonials();
    return NextResponse.json({ title, items: items.filter((item) => item.published) },
      { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Testimonials are unavailable." }, { status: 503 });
  }
}
