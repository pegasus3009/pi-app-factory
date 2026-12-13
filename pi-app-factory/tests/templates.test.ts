import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TEMPLATES, TEMPLATE_CATEGORIES, searchTemplates, templatePrompt } from "@/lib/templates";
import { HOME, NAV, ONBOARDING, PAY, STYLES, normalizeDesign, sampleHtml } from "@/lib/design";
import { FEATURES, featureById, featuresPrompt, normalizeFeatures } from "@/lib/features";

describe("thư viện mẫu", () => {
  it("id mẫu là duy nhất và giữ các id cũ đã lưu trong dự án", () => {
    const ids = TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const legacy of ["shop", "booking", "quiz", "community", "collection", "donation", "portfolio", "places"]) expect(ids).toContain(legacy);
  });

  it.each(TEMPLATES.map((t) => [t.id, t] as const))("mẫu %s tham chiếu dữ liệu hợp lệ", (_, t) => {
    expect(TEMPLATE_CATEGORIES[t.category]).toBeDefined();
    expect(normalizeDesign(t.design)).toEqual(t.design); // mọi phong cách/bố cục đều tồn tại
    expect(existsSync(`skills/${t.appType}/skill.json`)).toBe(true);
    expect(t.features.length).toBeGreaterThan(0);
    for (const f of t.features) expect(featureById(f), f).toBeDefined();
    expect(t.pages.length).toBeGreaterThan(0);
    expect(t.rules.length).toBeGreaterThan(0);
    expect(templatePrompt(t.id)).toContain(t.name);
  });

  it("mỗi ngành có ít nhất 2 mẫu", () => {
    for (const c of Object.keys(TEMPLATE_CATEGORIES)) expect(TEMPLATES.filter((t) => t.category === c).length).toBeGreaterThanOrEqual(2);
  });

  it("tìm kiếm không phân biệt dấu và lọc theo ngành", () => {
    expect(searchTemplates("quan an").map((t) => t.id)).toContain("food-order");
    expect(searchTemplates("", "learn").every((t) => t.category === "learn")).toBe(true);
    expect(searchTemplates("khongtontai")).toEqual([]);
  });
});

describe("hệ thiết kế", () => {
  it("id phong cách duy nhất, màu hex hợp lệ", () => {
    expect(new Set(STYLES.map((s) => s.id)).size).toBe(STYLES.length);
    for (const s of STYLES) for (const k of ["primary", "primaryText", "accent", "bg", "surface", "text", "muted", "border"] as const) expect(s.tokens[k]).toMatch(/^#[0-9A-F]{6}$/i);
  });

  it("màn mẫu dựng được cho mọi tổ hợp bố cục, không lọt 'undefined'", () => {
    for (const s of STYLES)
      for (const home of HOME)
        for (const pay of PAY) {
          const html = sampleHtml({ styleId: s.id, home: home.id, pay: pay.id, nav: NAV[0].id, onboarding: ONBOARDING[0].id }, "A<b>");
          expect(html).not.toContain("undefined");
          expect(html).not.toContain("A<b>"); // tên app được escape
        }
  });

  it("normalizeDesign bỏ giá trị lạ", () => {
    expect(normalizeDesign({ styleId: "nope" })).toBeUndefined();
    expect(normalizeDesign({ styleId: "luxe", home: "x" })?.home).toBe("hero-cta");
  });
});

describe("Feature Kit", () => {
  it("id tính năng duy nhất", () => expect(new Set(FEATURES.map((f) => f.id)).size).toBe(FEATURES.length));
  it("normalizeFeatures bỏ trùng, bỏ id lạ, giới hạn 12", () => {
    expect(normalizeFeatures(["cart", "cart", "x", 3])).toEqual(["cart"]);
    expect(normalizeFeatures("cart")).toBeUndefined();
    expect(normalizeFeatures([])).toBeUndefined();
    expect(normalizeFeatures(FEATURES.map((f) => f.id))?.length).toBe(12);
  });
  it("featuresPrompt chỉ sinh khi có tính năng", () => {
    expect(featuresPrompt()).toBe("");
    expect(featuresPrompt(["cart"])).toContain("PiKit.cart");
  });
});
