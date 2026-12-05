import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // حماية جميع صفحات /admin (ما عدا /admin/login)
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const adminToken = req.cookies.get("admin_token")?.value;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminToken || adminToken !== adminPassword) {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
  }

  // حماية API Routes الخاصة بالإدارة
  if (pathname.startsWith("/api/admin") && pathname !== "/api/admin/login") {
    const adminToken = req.cookies.get("admin_token")?.value;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminToken || adminToken !== adminPassword) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
