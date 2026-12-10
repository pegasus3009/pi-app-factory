import { NextResponse, type NextRequest } from "next/server";

const RESERVED = new Set(["www", "api", "admin", "studio", "app", "mail", "static", "cdn", "a"]);

// Hosting theo subdomain: <slug>.APPS_BASE_DOMAIN → /a/<slug>
// (Pi Developer Portal yêu cầu validation-key.txt ở gốc domain của app.)
export function proxy(request: NextRequest) {
  const base = process.env.APPS_BASE_DOMAIN;
  if (!base) return NextResponse.next();
  const host = (request.headers.get("host") || "").split(":")[0];
  if (!host.endsWith("." + base)) return NextResponse.next();
  const slug = host.slice(0, -(base.length + 1));
  // www.<domain> và các subdomain dành riêng thuộc về chính Factory
  if (RESERVED.has(slug) || slug.includes(".")) return NextResponse.next();
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/") || pathname === "/pi-runtime.js" || pathname.startsWith("/_next/")) {
    return NextResponse.next();
  }
  const url = request.nextUrl.clone();
  url.pathname =
    pathname === "/validation-key.txt" ? `/a/${slug}/validation-key.txt` : pathname === "/pi-test" ? `/a/${slug}/pi-test` : `/a/${slug}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: "/((?!_next/static|_next/image|favicon.ico).*)",
};
