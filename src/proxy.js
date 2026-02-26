import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/token";
import { getToken } from "next-auth/jwt";

const AUTH_PAGES = new Set(["/login", "/register"]);
const USER_PROTECTED_PREFIXES = ["/dashboard", "/events/new"];

function isPrefixMatch(pathname, prefixes) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function isEventEditPath(pathname) {
  return /^\/events\/[^/]+\/edit(?:\/|$)/.test(pathname);
}

async function getSessionPayload(request) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    const legacy = await verifySessionToken(token);
    if (legacy?.sub) {
      return {
        sub: legacy.sub,
        role: legacy.role || "user",
      };
    }
  }

  try {
    const nextAuthToken = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    if (nextAuthToken?.sub) {
      return {
        sub: nextAuthToken.sub,
        role: nextAuthToken.role || "user",
      };
    }
  } catch {
    return null;
  }

  return null;
}

function buildRedirect(request, targetPath) {
  const url = new URL(targetPath, request.url);
  return NextResponse.redirect(url);
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const session = await getSessionPayload(request);
  const isLoggedIn = Boolean(session?.sub);

  if (AUTH_PAGES.has(pathname) && isLoggedIn) {
    return buildRedirect(request, "/dashboard");
  }

  if (isPrefixMatch(pathname, USER_PROTECTED_PREFIXES) && !isLoggedIn) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (isEventEditPath(pathname) && !isLoggedIn) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
