import { NextResponse } from "next/server";
import { fetchAllLeads, updateLeadStatus, removeLead, saveNewLead } from "@/app/lib/admin-store";
import type { DbLead } from "@/app/lib/supabase";

export async function GET() {
  try {
    const leads = await fetchAllLeads();
    return NextResponse.json({ success: true, leads });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to load leads" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { leadId, name, phone, email, source, message, status, notes } = body;

    // Handle new lead submission from Contact Page or elsewhere
    if (name && message) {
      const newLead: DbLead = {
        id: leadId || "lead_" + Date.now().toString(),
        name: String(name).trim(),
        phone: String(phone || "").trim(),
        email: String(email || "").trim(),
        source: String(source || "Contact Form").trim(),
        message: String(message).trim(),
        status: status || "New",
        notes: notes || "",
        created_at: new Date().toISOString(),
      };
      const created = await saveNewLead(newLead);
      return NextResponse.json({ success: true, lead: created });
    }

    if (!leadId || !status) {
      return NextResponse.json({ error: "Missing leadId or status" }, { status: 400 });
    }

    const updated = await updateLeadStatus(leadId, status, notes);
    return NextResponse.json({ success: true, lead: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to process lead" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing lead id" }, { status: 400 });
    }
    await removeLead(id);
    return NextResponse.json({ success: true, id });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to delete lead" }, { status: 500 });
  }
}
