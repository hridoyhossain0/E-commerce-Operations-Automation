import { auth } from "@/server/auth";
import { NextResponse } from "next/server";

export async function middleware(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });

  // Protected routes - dashboard
  if (request.url.includes("/inbox") || 
      request.url.includes("/orders") || 
      request.url.includes("/inventory") ||
      request.url.includes("/import") ||
      request.url.includes("/rules") ||
      request.url.includes("/analytics") ||
      request.url.includes("/playbook") ||
      request.url.includes("/settings")) {
    if (!session) {
      const loginUrl = new URL("/auth/login", request.url);
      loginUrl.searchParams.set("redirect", request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Auth routes - redirect to dashboard if already logged in
  if (request.url.includes("/auth/login") || request.url.includes("/auth/register")) {
    if (session) {
      return NextResponse.redirect(new URL("/inbox", request.url));
    }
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
    "/auth/login",
    "/auth/register",
  ],
};