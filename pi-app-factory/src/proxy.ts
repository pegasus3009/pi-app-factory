import { NextResponse, type NextRequest } from "next/server";

const RESERVED = new Set(["www", "api", "admin", "studio", "app", "mail", "static", "cdn", "a"]);

// Chống CSRF: API thay đổi dữ liệu của Studio chỉ nhận yêu cầu cùng origin.
// Ngoại lệ: backend thanh toán của app sinh ra (gọi từ app ở domain khác) và webhook GitHub (có chữ ký HMAC).
const CSRF_EXEMPT = ["/api/apps/", "/api/webhooks/"];
export function isCrossSiteWrite(method: string, pathname: string, h: { get(name: string): string | null }) {
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return false;
  if (!pathname.startsWith("/api/") || CSRF_EXEMPT.some((p) => pathname.startsWith(p))) return false;
  const site = h.get("sec-fetch-site");
  // same-site vẫn chặn: app sinh ra ở <slug>.APPS_BASE_DOMAIN có thể cùng site với Studio
  if (site) return site !== "same-origin" && site !== "none";
  const origin = h.get("origin");
  if (!origin) return false; // client không phải trình duyệt (curl, máy chủ)
  const host = (h.get("x-forwarded-host") || h.get("host") || "").split(",")[0].trim();
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

// Hosting theo subdomain: <slug>.APPS_BASE_DOMAIN → /a/<slug>
// (Pi Developer Portal yêu cầu validation-key.txt ở gốc domain của app.)
export function proxy(request: NextRequest) {
  if (isCrossSiteWrite(request.method, request.nextUrl.pathname, request.headers)) {
    return NextResponse.json({ error: "Yêu cầu bị chặn (khác nguồn gốc). / Cross-site request blocked." }, { status: 403 });
  }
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
