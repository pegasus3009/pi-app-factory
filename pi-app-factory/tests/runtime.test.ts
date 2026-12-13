import { readFileSync } from "node:fs";
import vm from "node:vm";
import { beforeEach, describe, expect, it } from "vitest";

// Chạy public/pi-runtime.js trong sandbox tối giản để kiểm tra helper PiKit (không cần trình duyệt).
type Kit = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
function load(): Kit {
  const mem = new Map<string, string>();
  const win: Record<string, unknown> = {
    PI_APP_CONFIG: { network: "preview", hostSlug: "demo" },
    addEventListener() {},
    dispatchEvent() {},
  };
  const ctx = {
    window: win,
    localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) },
    document: { createElement: () => ({ style: {} }), addEventListener() {}, documentElement: { setAttribute() {}, getAttribute: () => null }, querySelectorAll: () => [] },
    navigator: { userAgent: "test", language: "vi-VN" },
    location: { pathname: "/", hash: "", href: "https://x/" },
    CustomEvent: class { constructor(public type: string, public init?: unknown) {} },
    Event: class { constructor(public type: string) {} },
    setTimeout, clearInterval, setInterval, Promise, JSON, Math, Date, String, Number, Object, Array,
  };
  vm.runInNewContext(readFileSync("public/pi-runtime.js", "utf8"), ctx);
  return win.PiKit as Kit;
}

describe("PiKit runtime", () => {
  let kit: Kit;
  beforeEach(() => (kit = load()));

  it("giỏ hàng cộng dồn số lượng và tính tổng không lệch số thực", () => {
    kit.cart.add({ id: "a", name: "A", price: 0.1 });
    kit.cart.add({ id: "a", name: "A", price: 0.1 });
    kit.cart.add({ id: "b", name: "B", price: 0.2 });
    expect(kit.cart.count()).toBe(3);
    expect(kit.cart.total()).toBe(0.4);
    kit.cart.setQty("a", 0);
    expect(kit.cart.items().map((i: { id: string }) => i.id)).toEqual(["b"]);
    kit.cart.clear();
    expect(kit.cart.total()).toBe(0);
  });

  it("yêu thích bật/tắt", () => {
    expect(kit.fav.toggle("x")).toBe(true);
    expect(kit.fav.has("x")).toBe(true);
    expect(kit.fav.toggle("x")).toBe(false);
  });

  it("store.push giữ mới nhất trước và giới hạn số lượng", () => {
    for (let i = 0; i < 5; i++) kit.store.push("orders", { i }, 3);
    expect(kit.store.get("orders").map((o: { i: number }) => o.i)).toEqual([4, 3, 2]);
  });

  it("chuỗi ngày chỉ tăng một lần mỗi ngày", () => {
    expect(kit.streak.hit().count).toBe(1);
    expect(kit.streak.hit().count).toBe(1);
  });

  it("norm bỏ dấu tiếng Việt; code ổn định 6 ký tự", () => {
    expect(kit.norm("Đà Lạt Cà Phê")).toBe("da lat ca phe");
    expect(kit.code("pay_123")).toMatch(/^[A-Z2-9]{6}$/);
    expect(kit.code("pay_123")).toBe(kit.code("pay_123"));
  });
});
