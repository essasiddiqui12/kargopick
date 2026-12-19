import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, isAdminEnabled, SESSION_COOKIE } from "@/lib/auth-session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const api = pathname.startsWith("/api/admin");
  const token = request.cookies.get(SESSION_COOKIE)?.value ?? "";
  if (!isAdminEnabled()) {
    return api
      ? NextResponse.json({ error: "Admin access is temporarily disabled." }, { status: 503 })
      : new NextResponse("Admin access is temporarily disabled.", { status: 503 });
  }
  if (api) {
    if (pathname === "/api/admin/login" || pathname === "/api/admin/logout") {
      return NextResponse.next();
    }
    if (!(await verifySessionToken(token))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }
  const authenticated = await verifySessionToken(token);
  if (pathname === "/admin/login" && authenticated) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  if (pathname !== "/admin/login" && !authenticated) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  runtime: "nodejs",
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
