import { auth } from "@/server/auth";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Dashboard routes that require an authenticated session.
const PROTECTED_PREFIXES = [
  "/inbox",
  "/orders",
  "/inventory",
  "/import",
  "/rules",
  "/analytics",
  "/playbook",
  "/settings",
];

// Auth pages — an already-signed-in user is sent to the dashboard.
const AUTH_ROUTES = ["/login", "/register"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await auth.api.getSession({ headers: request.headers });

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (AUTH_ROUTES.includes(pathname) && session) {
    return NextResponse.redirect(new URL("/inbox", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/inbox/:path*",
    "/orders/:path*",
    "/inventory/:path*",
    "/import/:path*",
    "/rules/:path*",
    "/analytics/:path*",
    "/playbook/:path*",
    "/settings/:path*",
    "/login",
    "/register",
  ],
};
