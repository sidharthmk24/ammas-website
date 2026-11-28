import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "ammas_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getAdminConfig() {
  return {
    email: (process.env.ADMIN_EMAIL || "admin@ammasrecipes.com").trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "Ammas@2026",
    secret: process.env.ADMIN_SESSION_SECRET || "ammas-recipes-cms-dev-secret-2026",
  };
}

export function getDefaultAdminEmail(): string {
  return getAdminConfig().email;
}

export function isUsingDefaultCredentials(): boolean {
  return !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD;
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  const cfg = getAdminConfig();
  const normalizedEmail = email.trim().toLowerCase();
  const emailMatch =
    normalizedEmail.length === cfg.email.length &&
    crypto.timingSafeEqual(Buffer.from(normalizedEmail), Buffer.from(cfg.email));
  const passMatch =
    password.length === cfg.password.length &&
    crypto.timingSafeEqual(Buffer.from(password), Buffer.from(cfg.password));
  return emailMatch && passMatch;
}

function signToken(payload: { email: string; exp: number }): string {
  const { secret } = getAdminConfig();
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): { email: string; exp: number } | null {
  const { secret } = getAdminConfig();
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;

  try {
    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      email?: string;
      exp?: number;
    };
    if (!decoded.email || !decoded.exp || Date.now() > decoded.exp) return null;
    return { email: decoded.email, exp: decoded.exp };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<{ email: string } | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  const verified = verifyToken(token);
  return verified ? { email: verified.email } : null;
}

export async function requireAdmin(): Promise<{ email: string } | NextResponse> {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized. Please sign in to /admin." }, { status: 401 });
  }
  return session;
}

export function attachAdminSessionCookie(res: NextResponse, email: string): NextResponse {
  const token = signToken({ email, exp: Date.now() + SESSION_TTL_MS });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
  return res;
}

export function clearAdminSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
