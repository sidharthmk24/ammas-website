import { NextResponse } from "next/server";
import { cleanPhoneNumber, verifyOtpCode } from "@/app/lib/otp-store";
import { getAdminSupabase, isSupabaseConfigured } from "@/app/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { phone, code, name } = body;

    if (!phone || !code) {
      return NextResponse.json(
        { error: "Phone number and verification code are required." },
        { status: 400 }
      );
    }

    const clean = cleanPhoneNumber(phone);
    const result = await verifyOtpCode(clean, code);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    // Sync or update user in Supabase public.users_profile if configured
    if (isSupabaseConfigured()) {
      try {
        const admin = getAdminSupabase();
        if (admin) {
          await admin.from("users_profile").upsert({
            id: clean,
            phone: clean,
            name: name || "Pantry Friend",
            last_active: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.warn("User sync warning:", err);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Phone number verified successfully.",
      user: {
        phone: clean,
        name: name || "Pantry Friend",
        verified: true,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to verify code." },
      { status: 500 }
    );
  }
}
