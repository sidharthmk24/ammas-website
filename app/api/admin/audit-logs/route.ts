import { NextResponse } from "next/server";
import { fetchAuditLogs, fetchAllUsers } from "@/app/lib/admin-store";
import { isSupabaseConfigured } from "@/app/lib/supabase";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    if (type === "users") {
      const users = await fetchAllUsers();
      return NextResponse.json({ success: true, users });
    }

    const logs = await fetchAuditLogs();
    return NextResponse.json({
      success: true,
      logs,
      supabaseConnected: isSupabaseConfigured(),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch logs" }, { status: 500 });
  }
}
