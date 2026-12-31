import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/lib/admin-auth";
import { addAuditLog } from "@/app/lib/admin-store";
import { parseSection, type TestimonialSection } from "@/app/lib/testimonial-content";
import { getTestimonials, saveTestimonials, testimonialStorage } from "@/app/lib/testimonial-store";

export async function GET() {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  try {
    return NextResponse.json({ section: await getTestimonials(), storage: testimonialStorage() },
      { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Cannot load testimonials. Check CMS storage." }, { status: 503 });
  }
}

export async function PUT(req: Request) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  if (testimonialStorage() === "bundled") {
    return NextResponse.json({ error: "Connect Firebase to save changes on this deployment." }, { status: 503 });
  }
  let section: TestimonialSection;
  try {
    section = parseSection(await req.json());
  } catch {
    return NextResponse.json({ error: "Check the photo, description, text and heading. Up to 200 cards are supported." }, { status: 400 });
  }
  try {
    await saveTestimonials(section);
    await addAuditLog({ action: "Updated homepage testimonials", actor: auth.email,
      entity_type: "testimonials", details: `${section.items.filter((t) => t.published).length} published of ${section.items.length}` });
    return NextResponse.json({ section });
  } catch {
    return NextResponse.json({ error: "Could not save testimonials. Your changes are still open." }, { status: 503 });
  }
}
