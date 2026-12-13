import { describe, expect, it } from "vitest";
import { quickPolicyCheck } from "@/lib/policy";
import { isCrossSiteWrite } from "@/proxy";

const headers = (o: Record<string, string>) => ({ get: (k: string) => o[k.toLowerCase()] ?? null });

describe("lọc chính sách nhanh", () => {
  it.each(["Quán bán pizza nhận Pi", "Cửa hàng mua pin dự phòng", "Câu lạc bộ bóng đá Essex", "Lớp học piano"])("không chặn nhầm: %s", (t) => {
    expect(quickPolicyCheck(t).allowed).toBe(true);
  });
  it.each(["Sòng casino online", "App cá cược bóng đá", "Dịch vụ bán pi giá cao", "Nhập seed phrase để nhận quà"])("chặn: %s", (t) => {
    expect(quickPolicyCheck(t).allowed).toBe(false);
  });
  it("bỏ qua cụm phủ định", () => expect(quickPolicyCheck("Quiz vui, không cá cược").allowed).toBe(true));
});

describe("chống CSRF", () => {
  it("chặn POST khác site tới API của Studio", () => {
    expect(isCrossSiteWrite("POST", "/api/settings/ai", headers({ "sec-fetch-site": "cross-site" }))).toBe(true);
    expect(isCrossSiteWrite("POST", "/api/projects", headers({ "sec-fetch-site": "same-site" }))).toBe(true);
    expect(isCrossSiteWrite("POST", "/api/projects", headers({ origin: "https://evil.example", host: "studio.example" }))).toBe(true);
  });
  it("cho phép cùng origin, GET, client không phải trình duyệt và các route ngoại lệ", () => {
    expect(isCrossSiteWrite("POST", "/api/projects", headers({ "sec-fetch-site": "same-origin" }))).toBe(false);
    expect(isCrossSiteWrite("POST", "/api/projects", headers({ origin: "https://studio.example", host: "studio.example" }))).toBe(false);
    expect(isCrossSiteWrite("GET", "/api/projects", headers({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isCrossSiteWrite("POST", "/api/projects", headers({}))).toBe(false);
    expect(isCrossSiteWrite("POST", "/api/apps/shop/payments/approve", headers({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isCrossSiteWrite("POST", "/api/webhooks/github", headers({ "sec-fetch-site": "cross-site" }))).toBe(false);
  });
});
