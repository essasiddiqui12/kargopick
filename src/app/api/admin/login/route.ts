import { NextRequest, NextResponse } from "next/server";
import {
  createSession,
  verifyPassword,
} from "@/lib/auth";
import { isAdminEnabled } from "@/lib/auth-session";
import { checkRateLimit, getClientIP } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  if (!isAdminEnabled()) return NextResponse.json({ error: "Admin access is temporarily disabled." }, { status: 503 });
  const ip = getClientIP(request);
  const rateLimit = checkRateLimit(ip);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
      { status: 429 }
    );
  }

  const payload: unknown = await request.json().catch(() => null);
  const password = payload && typeof payload === "object" && "password" in payload ? payload.password : undefined;

  if (typeof password !== "string" || !(await verifyPassword(password))) {
    return NextResponse.json(
      { error: "Invalid password", remaining: rateLimit.remaining },
      { status: 401 }
    );
  }

  let sessionId: string;
  try { sessionId = await createSession(); }
  catch { return NextResponse.json({ error: "Admin sign-in temporarily unavailable." }, { status: 503 }); }

  const response = NextResponse.json({ success: true });
  response.cookies.set("kargopick-admin-session", sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  return response;
}
