import { NextRequest, NextResponse } from "next/server";
import {
  attachAdminSessionCookie,
  clearAdminSessionCookie,
  getAdminSession,
  isUsingDefaultCredentials,
  verifyAdminCredentials,
} from "@/app/lib/admin-auth";
import { addAuditLog } from "@/app/lib/admin-store";
import { getFirebaseConfigSummary } from "@/app/lib/firebase-admin";

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    email: session?.email ?? null,
    firebase: getFirebaseConfigSummary(),
    usingDefaultCredentials: isUsingDefaultCredentials(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email || "").trim();
    const password = body.password || "";

    if (!verifyAdminCredentials(email, password)) {
      return NextResponse.json(
        { error: "Invalid admin email or password." },
        { status: 401 }
      );
    }

    await addAuditLog({
      action: "Admin Signed In",
      entity_type: "auth",
      actor: email,
    });

    const res = NextResponse.json({ authenticated: true, email });
    return attachAdminSessionCookie(res, email);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  return clearAdminSessionCookie(res);
}
