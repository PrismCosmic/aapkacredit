import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyAdminJWT, verifyCustomerJWT } from "@/lib/auth";

const PORTAL_SUBPATHS = [
  "/dashboard",
  "/apply",
  "/loans",
  "/checkout",
  "/profile",
  "/notifications",
];

function matchesPrefix(pathname: string, prefixes: string[]) {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

// ── 1. Canonicalize legacy /admin/* -> /admindashboard/* ──────────────────
// Only redirect if not already on admindashboard path to prevent redirect loops
if (pathname === "/admin" || pathname.startsWith("/admin/")) {
  const suffix = pathname.slice("/admin".length);
  // Don't redirect if already on /admindashboard (avoid loop)
  if (!pathname.startsWith("/admindashboard")) {
    return NextResponse.redirect(
      new URL(`/admindashboard${suffix}${search}`, request.url)
    );
  }
}

  // ── 2. Protect & Rewrite /admindashboard/* -> /admin/* ────────────────────
  if (pathname === "/admindashboard" || pathname.startsWith("/admindashboard/")) {
    const isLoginPage = pathname === "/admindashboard/login";
    const sessionCookie = request.cookies.get("admin_session")?.value;
    const verifiedAdmin = sessionCookie
      ? await verifyAdminJWT(sessionCookie)
      : null;

    if (!verifiedAdmin && !isLoginPage) {
      const response = NextResponse.redirect(
        new URL("/admindashboard/login", request.url)
      );
      if (sessionCookie) {
        response.cookies.delete("admin_session");
        response.cookies.delete("admin_meta");
      }
      return response;
    }

    if (verifiedAdmin && isLoginPage) {
      return NextResponse.redirect(new URL("/admindashboard", request.url));
    }

    if (isLoginPage) {
      return NextResponse.next();
    }

    const adminSuffix = pathname.slice("/admindashboard".length);
    return NextResponse.rewrite(
      new URL(`/admin${adminSuffix}${search}`, request.url)
    );
  }

  // ── 3. Canonicalize legacy customer routes -> /user/* ─────────────────────
  if (matchesPrefix(pathname, PORTAL_SUBPATHS)) {
    return NextResponse.redirect(new URL(`/user${pathname}${search}`, request.url));
  }

  // ── 4. Handle /user, /user/login, and protected /user/* routes ────────────
  if (pathname === "/user" || pathname.startsWith("/user/")) {
    const customerCookie = request.cookies.get("customer_session")?.value;
    const verifiedCustomer = customerCookie
      ? await verifyCustomerJWT(customerCookie)
      : null;

    if (pathname === "/user") {
      const dest = verifiedCustomer ? "/user/dashboard" : "/user/login";
      return NextResponse.redirect(new URL(dest, request.url));
    }

    if (pathname === "/user/login") {
      if (verifiedCustomer) {
        const nextParam = request.nextUrl.searchParams.get("next");
        const safeNext =
          nextParam && nextParam.startsWith("/user/")
            ? nextParam
            : "/user/dashboard";
        return NextResponse.redirect(new URL(safeNext, request.url));
      }
      return NextResponse.next();
    }

    const portalPath = pathname.slice("/user".length);
    if (matchesPrefix(portalPath, PORTAL_SUBPATHS)) {
      if (!verifiedCustomer) {
        const loginUrl = new URL("/user/login", request.url);
        loginUrl.searchParams.set("next", `${pathname}${search}`);
        const response = NextResponse.redirect(loginUrl);
        if (customerCookie) {
          response.cookies.delete("customer_session");
          response.cookies.delete("customer_refresh");
        }
        return response;
      }

      return NextResponse.rewrite(
        new URL(`${portalPath}${search}`, request.url)
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admindashboard",
    "/admindashboard/:path*",
    "/admin",
    "/admin/:path*",
    "/user",
    "/user/:path*",
    "/dashboard/:path*",
    "/apply/:path*",
    "/loans/:path*",
    "/checkout/:path*",
    "/profile/:path*",
    "/notifications/:path*",
  ],
};
