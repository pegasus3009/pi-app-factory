import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { routeRequest } from "@/proxy";
import { appHtmlHeaders, injectRuntime, SANDBOX_CSP, STORAGE_SHIM } from "@/lib/render";

// Phải đặt trước mọi import động tới lib/db (DATA_DIR được đọc lúc nạp module)
process.env.DATA_DIR = mkdtempSync(path.join(tmpdir(), "paf-test-"));

const H = (o: Record<string, string> = {}) => ({ get: (k: string) => o[k.toLowerCase()] ?? null });
const req = (host: string, pathname: string, base?: string, method = "GET", search = "") => routeRequest({ method, host, pathname, search, headers: H(), base });

describe("1. Tách domain cho app sinh ra", () => {
  it("có APPS_BASE_DOMAIN: /a/<slug> trên host Studio chuyển hướng sang subdomain của app", () => {
    expect(req("topfine.io", "/a/shop", "topfine.io")).toEqual({ kind: "redirect", location: "https://shop.topfine.io/" });
    expect(req("studio.topfine.io", "/a/shop-test/pi-test", "topfine.io", "GET", "?x=1")).toEqual({ kind: "redirect", location: "https://shop-test.topfine.io/pi-test?x=1" });
    expect(req("www.topfine.io", "/a/shop/validation-key.txt", "topfine.io")).toEqual({ kind: "redirect", location: "https://shop.topfine.io/validation-key.txt" });
  });
  it("host của app chỉ gọi được backend thanh toán của chính nó", () => {
    expect(req("shop.topfine.io", "/api/apps/shop/payments/approve", "topfine.io", "POST")).toEqual({ kind: "next" });
    expect(req("shop.topfine.io", "/api/apps/other/payments/approve", "topfine.io", "POST").kind).toBe("block");
    expect(req("shop.topfine.io", "/api/me", "topfine.io").kind).toBe("block");
    expect(req("shop.topfine.io", "/api/projects", "topfine.io").kind).toBe("block");
    expect(req("shop.topfine.io", "/dashboard", "topfine.io")).toEqual({ kind: "rewrite", pathname: "/a/shop" });
    expect(req("shop.topfine.io", "/pi-runtime.js", "topfine.io")).toEqual({ kind: "next" });
  });
  it("subdomain dành riêng và Studio không bị coi là app", () => {
    expect(req("studio.topfine.io", "/dashboard", "topfine.io")).toEqual({ kind: "next" });
    expect(req("topfine.io", "/api/me", "topfine.io")).toEqual({ kind: "next" });
  });
  it("chưa có APPS_BASE_DOMAIN: /a/* phục vụ tại chỗ nhưng bắt buộc CSP sandbox", () => {
    expect(req("studio.topfine.io", "/a/shop")).toEqual({ kind: "next" });
    expect(appHtmlHeaders({})["Content-Security-Policy"]).toBe(SANDBOX_CSP);
    expect(SANDBOX_CSP).not.toContain("allow-same-origin");
    expect(appHtmlHeaders({ APPS_BASE_DOMAIN: "topfine.io" })["Content-Security-Policy"]).toBeUndefined();
    expect(appHtmlHeaders({ APPS_PATH_SANDBOX: "false" })["Content-Security-Policy"]).toBeUndefined();
  });
  it("runtime chèn lớp localStorage thay thế trước mọi script khác", () => {
    const html = injectRuntime("<!doctype html><html><head><title>x</title><script>localStorage.x=1</script></head></html>", { network: "testnet", hostSlug: "shop" });
    expect(html.indexOf(STORAGE_SHIM)).toBeGreaterThan(0);
    expect(html.indexOf(STORAGE_SHIM)).toBeLessThan(html.indexOf("pi-sdk.js"));
  });
});

describe("2. Quản trị không giả được bằng token Pi của app khác", async () => {
  const { isAdmin } = await import("@/lib/session");
  const cfg = { adminUids: [] as string[], adminUsernames: ["boss"] };
  it("tên quản trị + không phải bí danh → quản trị", () => {
    expect(isAdmin({ username: "Boss", piUid: "uid-factory" }, cfg)).toBe(true);
  });
  it("tài khoản bí danh (trùng tên, khác UID) không là quản trị", () => {
    expect(isAdmin({ username: "boss", piUid: "uid-other-app", aliasOf: "usr_1" }, cfg)).toBe(false);
  });
  it("đăng nhập thử dev:* không bao giờ là quản trị", () => {
    expect(isAdmin({ username: "boss", piUid: "dev:boss" }, cfg)).toBe(false);
  });
  it("đăng nhập bằng token app khác (cùng tên, khác UID) tạo tài khoản bí danh, không quyền quản trị", async () => {
    const { upsertUser } = await import("@/lib/session");
    const real = await upsertUser("uid-factory-app", "boss");
    const replay = await upsertUser("uid-evil-app", "Boss");
    expect(real.aliasOf).toBeUndefined();
    expect(replay.id).not.toBe(real.id);
    expect(replay.aliasOf).toBe(real.id);
    expect(isAdmin(real, cfg)).toBe(true);
    expect(isAdmin(replay, cfg)).toBe(false);
    // đăng nhập lại bằng UID thật vẫn là tài khoản gốc
    expect((await upsertUser("uid-factory-app", "boss")).id).toBe(real.id);
  });
  it("ADMIN_PI_UIDS đặt thì chỉ UID trong danh sách là quản trị", () => {
    const pinned = { adminUids: ["uid-factory"], adminUsernames: ["boss"] };
    expect(isAdmin({ username: "boss", piUid: "uid-factory" }, pinned)).toBe(true);
    expect(isAdmin({ username: "boss", piUid: "uid-x" }, pinned)).toBe(false);
  });
});

describe("3 & 4. Credit: giữ chỗ chống tiêu vượt, Test-π không đổi credit", () => {
  it("nhiều yêu cầu đồng thời không cùng lọt qua khi số dư chỉ đủ một", async () => {
    const { addCredits, reserveCredits, releaseHold, heldCredits } = await import("@/lib/credits");
    await addCredits("u1", 100, "test");
    const results = await Promise.allSettled(Array.from({ length: 5 }, () => reserveCredits("u1", 80, { overdraft: 0, maxConcurrent: 10 })));
    const ok = results.filter((r) => r.status === "fulfilled");
    expect(ok.length).toBe(1);
    expect(heldCredits("u1")).toBe(80);
    releaseHold((ok[0] as PromiseFulfilledResult<string>).value);
    expect(heldCredits("u1")).toBe(0);
  });

  it("giới hạn số tác vụ AI song song mỗi người", async () => {
    const { addCredits, reserveCredits, releaseHold } = await import("@/lib/credits");
    await addCredits("u2", 1000, "test");
    const a = await reserveCredits("u2", 1, { maxConcurrent: 2 });
    const b = await reserveCredits("u2", 1, { maxConcurrent: 2 });
    await expect(reserveCredits("u2", 1, { maxConcurrent: 2 })).rejects.toMatchObject({ status: 429 });
    releaseHold(a);
    releaseHold(b);
  });

  it("giữ chỗ = chi phí nếu AI dùng hết trần token ra; bước build lớn hơn bước JSON", async () => {
    const { holdCreditsFor, maxOutputTokens } = await import("@/lib/ai/providers");
    expect(maxOutputTokens("build")).toBeGreaterThan(maxOutputTokens("analyze"));
    const small = holdCreditsFor({ stage: "analyze", system: "s", prompt: "p" }, 4, 20);
    const big = holdCreditsFor({ stage: "build", system: "s", prompt: "p" }, 4, 20);
    expect(big).toBeGreaterThan(small);
    // 64k token ra × $20/1M = $1.28 → /0.01 × 1.5 ≈ 192 credit
    expect(big).toBeGreaterThanOrEqual(190);
  });

  it("Test-π mặc định không đổi ra credit; Mainnet giữ tỉ lệ chuẩn", async () => {
    const { creditRate } = await import("@/lib/payments");
    expect(creditRate("testnet", {})).toBe(0);
    expect(creditRate("testnet", { CREDITS_PER_PI_TESTNET: "" })).toBe(0);
    expect(creditRate("testnet", { CREDITS_PER_PI_TESTNET: "5" })).toBe(5);
    expect(creditRate("testnet", { CREDITS_PER_PI_TESTNET: "-3" })).toBe(0);
    expect(creditRate("mainnet", {})).toBe(100);
  });
});
