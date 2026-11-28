import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/app/lib/admin-auth";
import { getAuditLogs, getUsers } from "@/app/lib/admin-store";
import { getFirebaseConfigSummary } from "@/app/lib/firebase-admin";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const type = req.nextUrl.searchParams.get("type");
    if (type === "users") {
      const users = await getUsers();
      return NextResponse.json({ users });
    }

    const logs = await getAuditLogs();
    return NextResponse.json({
      logs,
      firebase: getFirebaseConfigSummary(),
    });
  } catch (err) {
    console.error("GET /api/admin/audit-logs failed:", err);
    return NextResponse.json({ error: "Failed to load audit logs." }, { status: 500 });
  }
}
