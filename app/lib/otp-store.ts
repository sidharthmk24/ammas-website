// Server-side OTP store and verification engine
import { getAdminSupabase, isSupabaseConfigured } from "./supabase";

type OtpRecord = {
  phone: string;
  code: string;
  expiresAt: number;
  attempts: number;
  verified: boolean;
};

declare global {
  var __memoryOtpStore: Map<string, OtpRecord> | undefined;
}

// Global in-memory cache for fast verification across API calls
const memoryOtpStore = globalThis.__memoryOtpStore ?? new Map<string, OtpRecord>();
if (process.env.NODE_ENV !== "production") {
  globalThis.__memoryOtpStore = memoryOtpStore;
}

export function cleanPhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  return digits;
}

export async function generateAndStoreOtp(rawPhone: string): Promise<{ code: string; expiresAt: number }> {
  const phone = cleanPhoneNumber(rawPhone);
  // Generate real 6-digit verification code
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes

  // 1. Store in memory store
  memoryOtpStore.set(phone, {
    phone,
    code,
    expiresAt,
    attempts: 0,
    verified: false,
  });

  // 2. If Supabase is connected, also upsert into public.otp_verifications
  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        await admin.from("otp_verifications").upsert({
          phone,
          code,
          expires_at: new Date(expiresAt).toISOString(),
          attempts: 0,
          verified: false,
        });
      }
    } catch (err) {
      console.warn("Supabase OTP storage fallback to memory:", err);
    }
  }

  return { code, expiresAt };
}

export async function verifyOtpCode(rawPhone: string, enteredCode: string): Promise<{ success: boolean; error?: string }> {
  const phone = cleanPhoneNumber(rawPhone);
  const cleanCode = enteredCode.trim();

  if (!cleanCode || cleanCode.length < 4) {
    return { success: false, error: "Please enter a valid verification code." };
  }

  // Check in-memory store first
  let record = memoryOtpStore.get(phone);

  // If not found in memory, try fetching from Supabase if configured
  if (!record && isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        const { data } = await admin
          .from("otp_verifications")
          .select("*")
          .eq("phone", phone)
          .single();
        if (data) {
          record = {
            phone: data.phone,
            code: data.code,
            expiresAt: new Date(data.expires_at).getTime(),
            attempts: data.attempts || 0,
            verified: data.verified || false,
          };
          memoryOtpStore.set(phone, record);
        }
      }
    } catch {
      // ignore
    }
  }

  if (!record) {
    return { success: false, error: "No active verification code found for this number. Please request a new code." };
  }

  if (Date.now() > record.expiresAt) {
    memoryOtpStore.delete(phone);
    return { success: false, error: "Verification code has expired. Please request a fresh code." };
  }

  if (record.attempts >= 5) {
    memoryOtpStore.delete(phone);
    return { success: false, error: "Too many incorrect attempts. Please request a new code." };
  }

  if (record.code !== cleanCode) {
    record.attempts += 1;
    return { success: false, error: `Invalid code. ${5 - record.attempts} attempts remaining.` };
  }

  // Verification successful!
  record.verified = true;
  memoryOtpStore.set(phone, record);

  if (isSupabaseConfigured()) {
    try {
      const admin = getAdminSupabase();
      if (admin) {
        await admin
          .from("otp_verifications")
          .update({ verified: true })
          .eq("phone", phone);
      }
    } catch {
      // ignore
    }
  }

  return { success: true };
}
