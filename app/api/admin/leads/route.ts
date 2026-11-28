import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/app/lib/admin-auth";
import { createLead, deleteLead, getLeads, updateLeadStatus } from "@/app/lib/admin-store";
import type { DbLead } from "@/app/lib/admin-types";

export async function GET() {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const leads = await getLeads();
    return NextResponse.json({ leads });
  } catch (err) {
    console.error("GET /api/admin/leads failed:", err);
    return NextResponse.json({ error: "Failed to load leads." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      leadId?: string;
      name?: string;
      email?: string;
      phone?: string;
      source?: string;
      message?: string;
      status?: DbLead["status"];
    };

    if (!body.name?.trim() || !body.email?.trim()) {
      return NextResponse.json({ error: "Name and email are required." }, { status: 400 });
    }

    const saved = await createLead({
      id: body.leadId || `lead_${Date.now()}`,
      name: body.name.trim(),
      email: body.email.trim(),
      phone: body.phone?.trim() || "",
      source: body.source || "Contact Page",
      message: body.message?.trim() || "",
      status: body.status || "New",
    });

    return NextResponse.json({ lead: saved });
  } catch (err) {
    console.error("POST /api/admin/leads failed:", err);
    return NextResponse.json({ error: "Failed to save lead." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as {
      id?: string;
      status?: DbLead["status"];
      notes?: string;
    };
    if (!body.id || !body.status) {
      return NextResponse.json({ error: "id and status are required." }, { status: 400 });
    }
    const updated = await updateLeadStatus(body.id, body.status, body.notes, auth.email);
    if (!updated) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }
    return NextResponse.json({ lead: updated });
  } catch (err) {
    console.error("PATCH /api/admin/leads failed:", err);
    return NextResponse.json({ error: "Failed to update lead." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing lead id." }, { status: 400 });
    }
    await deleteLead(id, auth.email);
    return NextResponse.json({ deleted: id });
  } catch (err) {
    console.error("DELETE /api/admin/leads failed:", err);
    return NextResponse.json({ error: "Failed to delete lead." }, { status: 500 });
  }
}
