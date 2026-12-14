import { NextResponse, type NextRequest } from "next/server";

const RESERVED = new Set(["www", "api", "admin", "studio", "app", "mail", "static", "cdn", "a"]);

type Headers = { get(name: string): string | null };

// Chống CSRF: API thay đổi dữ liệu của Studio chỉ nhận yêu cầu cùng origin.
// Ngoại lệ: backend thanh toán của app sinh ra (gọi từ app ở domain khác) và webhook GitHub (có chữ ký HMAC).
const CSRF_EXEMPT = ["/api/apps/", "/api/webhooks/"];
export function isCrossSiteWrite(method: string, pathname: string, h: Headers) {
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

/** Slug app nếu host là <slug>.APPS_BASE_DOMAIN (không phải subdomain dành riêng của Factory). */
export function appSlugForHost(host: string, base: string | undefined) {
  if (!base) return null;
  const h = host.split(":")[0].toLowerCase();
  if (!h.endsWith("." + base)) return null;
  const slug = h.slice(0, -(base.length + 1));
  if (!slug || RESERVED.has(slug) || slug.includes(".")) return null;
  return slug;
}

export type RouteDecision =
  | { kind: "next" }
  | { kind: "block"; status: number; error: string }
  | { kind: "redirect"; location: string }
  | { kind: "rewrite"; pathname: string };

/**
 * Quyết định định tuyến (hàm thuần, có test).
 * App sinh ra là mã do người dùng/AI viết → không được chạy trên origin của Studio (nơi có phiên đăng nhập):
 * - Có APPS_BASE_DOMAIN: /a/<slug>/… trên host Studio chuyển hướng 308 sang https://<slug>.APPS_BASE_DOMAIN/….
 * - Chưa có: /a/* vẫn phục vụ nhưng kèm CSP sandbox (lib/render.ts) → origin "null", không đọc được phiên Studio.
 * Trên host của app: chỉ được gọi backend thanh toán của CHÍNH app đó, không chạm API của Studio.
 */
export function routeRequest(r: { method: string; host: string; pathname: string; search: string; headers: Headers; base?: string }): RouteDecision {
  if (isCrossSiteWrite(r.method, r.pathname, r.headers)) {
    return { kind: "block", status: 403, error: "Yêu cầu bị chặn (khác nguồn gốc). / Cross-site request blocked." };
  }
  const base = r.base || undefined;
  const slug = appSlugForHost(r.host, base);

  if (!slug) {
    const m = base ? r.pathname.match(/^\/a\/([a-z0-9-]+)(\/.*)?$/i) : null;
    if (m) return { kind: "redirect", location: `https://${m[1].toLowerCase()}.${base}${m[2] || "/"}${r.search}` };
    return { kind: "next" };
  }

  const p = r.pathname;
  if (p === "/pi-runtime.js" || p.startsWith("/_next/")) return { kind: "next" };
  if (p.startsWith("/api/")) return p.startsWith(`/api/apps/${slug}/`) ? { kind: "next" } : { kind: "block", status: 404, error: "Not found" };
  return {
    kind: "rewrite",
    pathname: p === "/validation-key.txt" ? `/a/${slug}/validation-key.txt` : p === "/pi-test" ? `/a/${slug}/pi-test` : `/a/${slug}`,
  };
}

// Hosting theo subdomain: <slug>.APPS_BASE_DOMAIN → /a/<slug>
// (Pi Developer Portal yêu cầu validation-key.txt ở gốc domain của app.)
export function proxy(request: NextRequest) {
  const d = routeRequest({
    method: request.method,
    host: request.headers.get("host") || "",
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
    headers: request.headers,
    base: process.env.APPS_BASE_DOMAIN,
  });
  if (d.kind === "block") return NextResponse.json({ error: d.error }, { status: d.status });
  if (d.kind === "redirect") return NextResponse.redirect(d.location, 308);
  if (d.kind === "rewrite") {
    const url = request.nextUrl.clone();
    url.pathname = d.pathname;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/((?!_next/static|_next/image|favicon.ico).*)",
};
