// Plugin «Design reference»: kho hệ thiết kế chuẩn (do Factory tự xây, không sao chép app thương mại).
// Dữ liệu thuần — dùng chung cho trình duyệt (chọn & xem trước) và máy chủ (đưa vào prompt sinh app).

export interface DesignStyle {
  id: string;
  name: string;
  nameEn: string;
  mood: string;
  dark?: boolean;
  tokens: {
    primary: string;
    primaryText: string;
    accent: string;
    bg: string;
    surface: string;
    text: string;
    muted: string;
    border: string;
    radius: number;
    font: string;
    headingFont: string;
    shadow: string;
  };
  rules: string[];
}

export interface DesignPattern {
  id: string;
  name: string;
  desc: string;
}

export interface DesignSelection {
  styleId: string;
  home: string;
  onboarding: string;
  nav: string;
  pay: string;
}

const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
const SERIF = 'Georgia, "Noto Serif", "Times New Roman", serif';

export const STYLES: DesignStyle[] = [
  {
    id: "pi-violet",
    name: "Pi Tím Hiện Đại",
    nameEn: "Pi Modern Violet",
    mood: "Hiện đại, tin cậy, đúng chất hệ sinh thái Pi",
    tokens: { primary: "#6D28D9", primaryText: "#FFFFFF", accent: "#F5B300", bg: "#F7F5FF", surface: "#FFFFFF", text: "#1E1B2E", muted: "#6B6785", border: "#E6E1FA", radius: 16, font: SANS, headingFont: SANS, shadow: "0 6px 20px rgba(76,29,149,.10)" },
    rules: ["Nút chính tím, số Pi và huy hiệu dùng vàng nhấn", "Tiêu đề đậm, gọn; nền tím rất nhạt giúp thẻ trắng nổi bật"],
  },
  {
    id: "minimal-light",
    name: "Tối Giản Sáng",
    nameEn: "Minimal Light",
    mood: "Sạch, nhiều khoảng trắng, tập trung nội dung",
    tokens: { primary: "#111827", primaryText: "#FFFFFF", accent: "#2563EB", bg: "#FFFFFF", surface: "#F9FAFB", text: "#111827", muted: "#6B7280", border: "#E5E7EB", radius: 12, font: SANS, headingFont: SANS, shadow: "0 1px 3px rgba(17,24,39,.08)" },
    rules: ["Gần như đơn sắc, xanh dương chỉ cho liên kết/trạng thái", "Viền mảnh thay cho bóng đổ; khoảng trắng rộng"],
  },
  {
    id: "dark-neon",
    name: "Đêm Neon",
    nameEn: "Dark Neon",
    mood: "Công nghệ, năng động, hợp công cụ và game",
    dark: true,
    tokens: { primary: "#22D3EE", primaryText: "#04111A", accent: "#A855F7", bg: "#0B0F1A", surface: "#141A2A", text: "#E6EDF7", muted: "#8A97AD", border: "#23304A", radius: 14, font: SANS, headingFont: SANS, shadow: "0 0 0 1px rgba(34,211,238,.15), 0 8px 24px rgba(0,0,0,.4)" },
    rules: ["Nền tối, chữ sáng; phát sáng nhẹ quanh nút chính", "Gradient xanh → tím cho tiêu đề lớn, dùng tiết chế"],
  },
  {
    id: "friendly-pastel",
    name: "Pastel Thân Thiện",
    nameEn: "Friendly Pastel",
    mood: "Ấm áp, vui vẻ, dễ gần cho cộng đồng và đời sống",
    tokens: { primary: "#FF7A59", primaryText: "#FFFFFF", accent: "#2BB673", bg: "#FFF8F1", surface: "#FFFFFF", text: "#3A2E2A", muted: "#8C7B74", border: "#F6E3D6", radius: 22, font: SANS, headingFont: SANS, shadow: "0 8px 24px rgba(255,122,89,.12)" },
    rules: ["Bo góc lớn, nút dạng viên thuốc", "Minh hoạ bằng emoji/biểu tượng tròn, màu pastel cho nhãn"],
  },
  {
    id: "trust-business",
    name: "Doanh Nghiệp Tin Cậy",
    nameEn: "Trust Business",
    mood: "Chuyên nghiệp, rõ ràng, hợp dịch vụ và đặt lịch",
    tokens: { primary: "#1E3A8A", primaryText: "#FFFFFF", accent: "#0EA5E9", bg: "#F4F6FA", surface: "#FFFFFF", text: "#0F172A", muted: "#64748B", border: "#DCE3EE", radius: 10, font: SANS, headingFont: SANS, shadow: "0 2px 8px rgba(15,23,42,.08)" },
    rules: ["Bố cục lưới ngay ngắn, tiêu đề mục rõ", "Biểu tượng nét mảnh, bảng/danh sách dễ quét"],
  },
  {
    id: "natural",
    name: "Thiên Nhiên",
    nameEn: "Natural",
    mood: "Mộc, dịu mắt, hợp ẩm thực, nông sản, du lịch",
    tokens: { primary: "#2F7D4F", primaryText: "#FFFFFF", accent: "#C98B2B", bg: "#F5F3EC", surface: "#FFFDF7", text: "#2B2A24", muted: "#7A776B", border: "#E4DFD0", radius: 14, font: SANS, headingFont: SERIF, shadow: "0 4px 14px rgba(43,42,36,.08)" },
    rules: ["Tiêu đề serif, thân chữ sans", "Màu đất, hình bo tròn, ảnh/emoji thiên nhiên"],
  },
  {
    id: "playful-game",
    name: "Game Rực Rỡ",
    nameEn: "Playful Game",
    mood: "Sôi động, phần thưởng thị giác, hợp game và quiz",
    dark: true,
    tokens: { primary: "#FF3D7F", primaryText: "#FFFFFF", accent: "#FFD23F", bg: "#1B1035", surface: "#2A1A52", text: "#FFFFFF", muted: "#B9A9E6", border: "#3D2A72", radius: 18, font: SANS, headingFont: SANS, shadow: "0 6px 0 rgba(0,0,0,.35)" },
    rules: ["Nút dày có bóng khối, nhún nhẹ khi bấm (scale .97)", "Thanh tiến độ, huy hiệu, điểm số nổi bật bằng vàng"],
  },
  {
    id: "luxe",
    name: "Sang Trọng",
    nameEn: "Luxe",
    mood: "Tinh tế, cao cấp, hợp thời trang và quà tặng",
    tokens: { primary: "#121212", primaryText: "#FAF7F0", accent: "#C9A227", bg: "#FAF7F0", surface: "#FFFFFF", text: "#121212", muted: "#7B756A", border: "#E9E2D3", radius: 6, font: SANS, headingFont: SERIF, shadow: "0 10px 30px rgba(18,18,18,.08)" },
    rules: ["Tiêu đề serif lớn, chữ hoa giãn cách cho nhãn", "Ít màu; vàng kim chỉ cho điểm nhấn"],
  },
  {
    id: "edu-bright",
    name: "Giáo Dục Vui",
    nameEn: "Bright Learning",
    mood: "Rõ ràng, khích lệ, hợp học tập và luyện tập",
    tokens: { primary: "#3B82F6", primaryText: "#FFFFFF", accent: "#F59E0B", bg: "#F0F7FF", surface: "#FFFFFF", text: "#0F2742", muted: "#5B7290", border: "#D6E6FA", radius: 18, font: SANS, headingFont: SANS, shadow: "0 4px 0 #D6E6FA" },
    rules: ["Thẻ bài học có tiến độ %, chuỗi ngày học", "Phản hồi đúng/sai bằng màu xanh lá/đỏ kèm biểu tượng"],
  },
  {
    id: "commerce-clean",
    name: "Thương Mại Gọn",
    nameEn: "Clean Commerce",
    mood: "Tập trung sản phẩm và giá, mua nhanh",
    tokens: { primary: "#E11D48", primaryText: "#FFFFFF", accent: "#111827", bg: "#FFFFFF", surface: "#F8F8F8", text: "#111827", muted: "#6B7280", border: "#ECECEC", radius: 12, font: SANS, headingFont: SANS, shadow: "0 2px 10px rgba(0,0,0,.06)" },
    rules: ["Ảnh/biểu tượng sản phẩm vuông, giá Pi in đậm", "Nút «Mua bằng Pi» cố định dưới màn hình ở trang chi tiết"],
  },
  {
    id: "ocean-calm",
    name: "Biển Xanh Dịu",
    nameEn: "Ocean Calm",
    mood: "Trong trẻo, thư giãn, hợp sức khoẻ, thiền, chăm sóc",
    tokens: { primary: "#0E7490", primaryText: "#FFFFFF", accent: "#F97316", bg: "#F0FBFC", surface: "#FFFFFF", text: "#0B2530", muted: "#5B7A85", border: "#D3EEF2", radius: 20, font: SANS, headingFont: SANS, shadow: "0 8px 24px rgba(14,116,144,.10)" },
    rules: ["Nhiều khoảng thở, góc bo lớn, sóng/đường cong SVG nhẹ ở hero", "Cam san hô chỉ cho điểm nhấn và huy hiệu"],
  },
  {
    id: "sunset-warm",
    name: "Hoàng Hôn Ấm",
    nameEn: "Sunset Warm",
    mood: "Ấm, cảm xúc, hợp ẩm thực, sự kiện, âm nhạc",
    tokens: { primary: "#E2531F", primaryText: "#FFFFFF", accent: "#B4236B", bg: "#FFF6EE", surface: "#FFFFFF", text: "#2D1408", muted: "#8A6B5C", border: "#F7DCCB", radius: 16, font: SANS, headingFont: SERIF, shadow: "0 10px 28px rgba(226,83,31,.14)" },
    rules: ["Hero có dải gradient cam → hồng (linear-gradient từ --c-primary sang --c-accent)", "Tiêu đề serif lớn, ảnh/emoji to, thẻ bo vừa"],
  },
  {
    id: "midnight-gold",
    name: "Đêm Vàng Kim",
    nameEn: "Midnight Gold",
    mood: "Cao cấp, bí ẩn, hợp hội viên, vé VIP, sưu tầm",
    dark: true,
    tokens: { primary: "#D4AF37", primaryText: "#14110A", accent: "#7C5CFF", bg: "#0E0D12", surface: "#18161F", text: "#F3EFE3", muted: "#9C96A8", border: "#2B2836", radius: 12, font: SANS, headingFont: SERIF, shadow: "0 0 0 1px rgba(212,175,55,.18), 0 12px 30px rgba(0,0,0,.5)" },
    rules: ["Viền vàng mảnh quanh thẻ nổi bật, chữ hoa giãn cách cho nhãn", "Hạn chế màu: đen, vàng kim, tím rất ít"],
  },
  {
    id: "neo-brutal",
    name: "Tân Thô Mộc",
    nameEn: "Neo Brutal",
    mood: "Cá tính, táo bạo, hợp nhà sáng tạo, indie, công cụ vui",
    tokens: { primary: "#111111", primaryText: "#FFE14D", accent: "#FF5C8A", bg: "#FFF9E5", surface: "#FFFFFF", text: "#111111", muted: "#4B4B4B", border: "#111111", radius: 8, font: SANS, headingFont: SANS, shadow: "4px 4px 0 #111111" },
    rules: ["Viền đen 2px, bóng khối lệch 4px không mờ; khi bấm dịch 2px và giảm bóng", "Màu khối mạnh (vàng, hồng), chữ đậm cỡ lớn"],
  },
  {
    id: "mint-fresh",
    name: "Bạc Hà Tươi",
    nameEn: "Mint Fresh",
    mood: "Tươi mới, khoẻ khoắn, hợp thể thao, dinh dưỡng, thói quen",
    tokens: { primary: "#10B981", primaryText: "#FFFFFF", accent: "#6366F1", bg: "#F3FBF7", surface: "#FFFFFF", text: "#0B2A1F", muted: "#5D7A6E", border: "#D5F0E4", radius: 16, font: SANS, headingFont: SANS, shadow: "0 6px 18px rgba(16,185,129,.12)" },
    rules: ["Vòng tiến độ (SVG circle) cho mục tiêu ngày", "Số liệu lớn, nhãn nhỏ, biểu tượng tròn nền nhạt"],
  },
  {
    id: "candy-pop",
    name: "Kẹo Ngọt",
    nameEn: "Candy Pop",
    mood: "Dễ thương, sinh động, hợp thiếu nhi, quà tặng, sticker",
    tokens: { primary: "#A855F7", primaryText: "#FFFFFF", accent: "#F472B6", bg: "#FDF4FF", surface: "#FFFFFF", text: "#3B0764", muted: "#8E6BA8", border: "#F3D9FB", radius: 24, font: SANS, headingFont: SANS, shadow: "0 8px 0 #F3D9FB" },
    rules: ["Bo tròn rất lớn, nút viên thuốc, biểu tượng emoji to", "Nền có chấm bi nhẹ (radial-gradient), màu tím–hồng"],
  },
];

export const HOME: DesignPattern[] = [
  { id: "hero-cta", name: "Hero + 1 nút chính", desc: "Banner lớn, câu giá trị, 1 nút hành động, 3 thẻ tính năng" },
  { id: "card-grid", name: "Lưới thẻ", desc: "Lưới 2 cột các mục/sản phẩm có biểu tượng, tên, giá" },
  { id: "feed", name: "Bảng tin", desc: "Danh sách nội dung cuộn dọc, mỗi mục có tiêu đề, mô tả ngắn, nút tương tác" },
  { id: "dashboard", name: "Bảng điều khiển", desc: "Thẻ số liệu tổng quan + biểu đồ đơn giản (SVG) + hoạt động gần đây" },
  { id: "search-list", name: "Tìm kiếm + danh sách", desc: "Ô tìm kiếm cố định, chip lọc, danh sách kết quả" },
  { id: "game-lobby", name: "Sảnh game", desc: "Thẻ lớn chọn chế độ chơi, điểm/huy hiệu, bảng xếp hạng" },
  { id: "bento", name: "Lưới bento", desc: "Lưới ô kích thước khác nhau: 1 ô lớn nổi bật + các ô nhỏ số liệu/lối tắt" },
  { id: "stories", name: "Story + nội dung", desc: "Hàng vòng tròn story cuộn ngang trên cùng, bên dưới là thẻ nội dung lớn" },
  { id: "timeline", name: "Dòng thời gian", desc: "Các mốc theo thời gian với chấm và đường dọc, phù hợp lịch trình/tiến độ" },
  { id: "profile", name: "Hồ sơ / link-in-bio", desc: "Ảnh đại diện tròn, tên, mô tả, danh sách nút liên kết/dịch vụ xếp dọc" },
];

export const ONBOARDING: DesignPattern[] = [
  { id: "none", name: "Không", desc: "Vào thẳng trang chủ" },
  { id: "welcome", name: "Màn chào", desc: "1 màn chào: logo, câu giá trị, nút «Đăng nhập với Pi»" },
  { id: "steps3", name: "3 bước", desc: "3 màn giới thiệu vuốt ngang có chấm chỉ vị trí, nút Bỏ qua, màn cuối đăng nhập Pi" },
];

export const NAV: DesignPattern[] = [
  { id: "bottom-tabs", name: "Thanh tab dưới", desc: "3–4 tab cố định dưới cùng có biểu tượng + nhãn, chừa safe-area" },
  { id: "top-bar", name: "Thanh trên", desc: "Thanh tiêu đề trên cùng + menu trượt" },
  { id: "single", name: "Một trang cuộn", desc: "Một trang dài chia mục, neo cuộn mượt" },
];

export const PAY: DesignPattern[] = [
  { id: "pricing-cards", name: "Thẻ gói", desc: "2–3 thẻ gói, gói đề xuất nổi bật, nút «Thanh toán bằng Pi»" },
  { id: "unlock-sheet", name: "Mở khóa (bottom sheet)", desc: "Nội dung khóa có biểu tượng ổ khóa; chạm mở bottom sheet xác nhận giá Pi" },
  { id: "tip-jar", name: "Ủng hộ", desc: "Chọn nhanh 0.1 / 0.5 / 1 π hoặc nhập số, kèm lời nhắn" },
  { id: "cart", name: "Giỏ hàng", desc: "Thêm vào giỏ, tóm tắt tổng Pi, nút thanh toán cố định dưới" },
  { id: "pass", name: "Thẻ hội viên", desc: "Thẻ hội viên trả trước theo kỳ (tháng/quý) dạng thẻ bo góc có hạn dùng; gia hạn thủ công bằng Pi" },
];

export const DEFAULT_DESIGN: DesignSelection = { styleId: "pi-violet", home: "hero-cta", onboarding: "welcome", nav: "bottom-tabs", pay: "pricing-cards" };

const pick = <T extends { id: string }>(list: T[], id: string | undefined, fallback: string) => list.find((x) => x.id === id) ?? list.find((x) => x.id === fallback)!;

/** Chuẩn hoá lựa chọn (bỏ giá trị lạ). */
export function normalizeDesign(v: unknown): DesignSelection | undefined {
  if (!v || typeof v !== "object") return undefined;
  const o = v as Partial<DesignSelection>;
  if (!STYLES.some((s) => s.id === o.styleId)) return undefined;
  return {
    styleId: o.styleId!,
    home: pick(HOME, o.home, DEFAULT_DESIGN.home).id,
    onboarding: pick(ONBOARDING, o.onboarding, DEFAULT_DESIGN.onboarding).id,
    nav: pick(NAV, o.nav, DEFAULT_DESIGN.nav).id,
    pay: pick(PAY, o.pay, DEFAULT_DESIGN.pay).id,
  };
}

/** Gợi ý phong cách theo loại app / mô tả (đơn giản, theo từ khoá). */
export function suggestDesign(text: string): DesignSelection {
  const t = text.toLowerCase();
  const has = (...w: string[]) => w.some((x) => t.includes(x));
  if (has("game", "trò chơi", "quiz", "thẻ bài", "blindbox")) return { styleId: "playful-game", home: "game-lobby", onboarding: "steps3", nav: "bottom-tabs", pay: "unlock-sheet" };
  if (has("học", "giáo dục", "tiếng anh", "luyện", "course", "learn")) return { styleId: "edu-bright", home: "card-grid", onboarding: "steps3", nav: "bottom-tabs", pay: "unlock-sheet" };
  if (has("shop", "cửa hàng", "bán", "sản phẩm", "store", "quán")) return { styleId: "commerce-clean", home: "card-grid", onboarding: "none", nav: "bottom-tabs", pay: "cart" };
  if (has("thống kê", "stats", "dashboard", "theo dõi", "tracker")) return { styleId: "dark-neon", home: "dashboard", onboarding: "welcome", nav: "bottom-tabs", pay: "pricing-cards" };
  if (has("đặt lịch", "booking", "dịch vụ", "tư vấn")) return { styleId: "trust-business", home: "search-list", onboarding: "welcome", nav: "top-bar", pay: "pricing-cards" };
  if (has("du lịch", "địa điểm", "ẩm thực", "nông", "cà phê")) return { styleId: "natural", home: "search-list", onboarding: "welcome", nav: "bottom-tabs", pay: "tip-jar" };
  if (has("cộng đồng", "mạng xã hội", "chia sẻ", "blog", "tin")) return { styleId: "friendly-pastel", home: "feed", onboarding: "welcome", nav: "bottom-tabs", pay: "tip-jar" };
  return DEFAULT_DESIGN;
}

export function cssVars(s: DesignStyle) {
  const k = s.tokens;
  return `:root{--c-primary:${k.primary};--c-on-primary:${k.primaryText};--c-accent:${k.accent};--c-bg:${k.bg};--c-surface:${k.surface};--c-text:${k.text};--c-muted:${k.muted};--c-border:${k.border};--radius:${k.radius}px;--radius-sm:${Math.max(4, Math.round(k.radius / 2))}px;--shadow:${k.shadow};--font:${k.font};--font-heading:${k.headingFont};--space:8px;--ease:cubic-bezier(.2,.8,.2,1);--dur:180ms;color-scheme:${s.dark ? "dark" : "light"}}`;
}

/** Bản đặc tả thiết kế đưa vào prompt sinh app / sửa app. */
export function designSpec(sel: DesignSelection) {
  const s = pick(STYLES, sel.styleId, DEFAULT_DESIGN.styleId);
  const home = pick(HOME, sel.home, DEFAULT_DESIGN.home);
  const ob = pick(ONBOARDING, sel.onboarding, DEFAULT_DESIGN.onboarding);
  const nav = pick(NAV, sel.nav, DEFAULT_DESIGN.nav);
  const pay = pick(PAY, sel.pay, DEFAULT_DESIGN.pay);
  return `HỆ THIẾT KẾ «${s.name} / ${s.nameEn}» — ${s.mood}.
Dùng đúng các biến CSS sau trong <style> (mọi màu, bo góc, bóng, font đều lấy từ biến, không tự đặt màu khác):
${cssVars(s)}
Đặc trưng: ${s.rules.join("; ")}.
Bố cục:
- Trang chủ: ${home.name} — ${home.desc}.
- Giới thiệu/onboarding: ${ob.name} — ${ob.desc}.
- Điều hướng: ${nav.name} — ${nav.desc}.
- Thanh toán Pi: ${pay.name} — ${pay.desc}.
Chuẩn chung «gọn & mượt»:
- Mobile-first cho Pi Browser: nội dung rộng tối đa 480px giữa màn hình (máy tính vẫn đẹp), padding 16px, khoảng cách theo bội số 8px.
- Chữ thân 16px, dòng 1.5; tiêu đề tối đa 3 cỡ; độ tương phản đạt WCAG AA.
- Vùng chạm ≥ 44px; một hành động chính mỗi màn; nút chính dùng --c-primary, chữ --c-on-primary.
- Chuyển động 150–250ms với var(--ease), chỉ animate transform/opacity; nút nhún nhẹ khi bấm (scale .97); tôn trọng prefers-reduced-motion.
- Trạng thái đầy đủ: đang tải (skeleton/spinner), rỗng (minh hoạ + gợi ý), lỗi (thông báo thân thiện + thử lại), thành công (toast).
- Thanh cố định dùng env(safe-area-inset-bottom); không cuộn ngang; ảnh/biểu tượng dùng emoji hoặc SVG nội tuyến (không tải ảnh ngoài).
- Không sao chép logo, tên, giao diện đặc trưng của thương hiệu khác.`;
}

/** Màn hình mẫu nhỏ để xem trước phong cách + bố cục ngay khi chọn (không cần AI). */
export function sampleHtml(sel: DesignSelection, appName = "Pi App") {
  const s = pick(STYLES, sel.styleId, DEFAULT_DESIGN.styleId);
  const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const name = esc(appName);
  const card = (icon: string, t: string, sub: string) => `<div class="card"><div class="ic">${icon}</div><b>${t}</b><small>${sub}</small></div>`;
  const homeBlocks: Record<string, string> = {
    "hero-cta": `<section class="hero"><h1>${name}</h1><p>Câu giá trị ngắn gọn cho người dùng Pi.</p><button class="btn">Bắt đầu</button></section><div class="grid3">${card("⚡", "Nhanh", "1 chạm")}${card("🔒", "An toàn", "Pi SDK")}${card("🎯", "Dễ dùng", "Gọn")}</div>`,
    "card-grid": `<h2>Khám phá</h2><div class="grid2">${card("☕", "Mục A", "0.5 π")}${card("🍰", "Mục B", "1 π")}${card("📚", "Mục C", "0.2 π")}${card("🎧", "Mục D", "0.8 π")}</div>`,
    feed: `<h2>Mới nhất</h2>${[1, 2, 3].map((i) => `<div class="row"><div class="av">${["🌿", "🎨", "🚀"][i - 1]}</div><div><b>Bài viết ${i}</b><small>Mô tả ngắn cho nội dung…</small></div><span class="chip">♥ ${i * 7}</span></div>`).join("")}`,
    dashboard: `<h2>Tổng quan</h2><div class="grid2">${card("π", "12.5", "Số dư")}${card("📈", "+8%", "Tuần này")}</div><div class="card chart"><svg viewBox="0 0 200 60"><polyline fill="none" stroke="var(--c-primary)" stroke-width="3" points="0,50 40,38 80,42 120,20 160,26 200,8"/></svg></div>`,
    "search-list": `<div class="search">🔍 Tìm kiếm…</div><div class="chips"><span class="chip on">Tất cả</span><span class="chip">Gần đây</span><span class="chip">Nổi bật</span></div>${[1, 2, 3].map((i) => `<div class="row"><div class="av">📍</div><div><b>Kết quả ${i}</b><small>Thông tin phụ</small></div><span class="chip">›</span></div>`).join("")}`,
    bento: `<div class="bento"><div class="card b1"><div class="ic">✨</div><b>Nổi bật hôm nay</b><small>Ô lớn cho nội dung chính</small></div>${card("π", "3.2", "Đã dùng")}${card("🎯", "4/5", "Mục tiêu")}<div class="card b2"><b>Lối tắt</b><div class="chips"><span class="chip on">Mới</span><span class="chip">Đã lưu</span></div></div></div>`,
    stories: `<div class="stories">${["🌅", "🍜", "🎵", "🌿", "📷"].map((e, i) => `<div><div class="st${i ? "" : " on"}">${e}</div><small>Mục ${i + 1}</small></div>`).join("")}</div><div class="card big"><div class="ic">🍜</div><b>Bài nổi bật</b><small>Nội dung lớn bên dưới story</small></div>`,
    timeline: `<h2>Lịch trình</h2><div class="tl">${["08:00 Khai mạc", "10:30 Hội thảo", "14:00 Workshop"].map((t, i) => `<div class="tli${i ? "" : " on"}"><b>${t.slice(0, 5)}</b><span>${t.slice(6)}</span></div>`).join("")}</div>`,
    profile: `<div class="prof"><div class="pav">🙂</div><h1>${name}</h1><p>Mô tả ngắn về bạn</p></div>${["🎨 Dịch vụ thiết kế", "📷 Bộ ảnh", "💬 Liên hệ"].map((t) => `<div class="row lk"><b>${t}</b><span class="chip">›</span></div>`).join("")}`,
    "game-lobby": `<div class="card big"><div class="ic">🎮</div><b>Chơi ngay</b><small>Chế độ thường</small><div class="bar"><i></i></div></div><div class="grid2">${card("🏆", "Xếp hạng", "#12")}${card("⭐", "Huy hiệu", "5/20")}</div>`,
  };
  const pay: Record<string, string> = {
    "pricing-cards": `<div class="grid2"><div class="card"><b>Cơ bản</b><small>0.5 π</small></div><div class="card hl"><b>Nâng cao ★</b><small>1 π</small></div></div>`,
    "unlock-sheet": `<div class="card lock">🔒 Nội dung nâng cao <button class="btn sm">Mở khóa 0.3 π</button></div>`,
    "tip-jar": `<div class="card"><b>Ủng hộ tác giả</b><div class="chips"><span class="chip on">0.1 π</span><span class="chip">0.5 π</span><span class="chip">1 π</span></div></div>`,
    pass: `<div class="card passc"><small>THẺ HỘI VIÊN</small><b>${name} Plus</b><small>Hạn dùng 30 ngày · 2 π</small><button class="btn sm">Gia hạn bằng Pi</button></div>`,
    cart: `<div class="sticky"><span>2 món · <b>1.3 π</b></span><button class="btn sm">Thanh toán bằng Pi</button></div>`,
  };
  const top = sel.nav === "top-bar" ? `<header class="top"><b>${name}</b><span>☰</span></header>` : "";
  const tabs = sel.nav === "bottom-tabs" ? `<nav class="tabs"><span class="on">🏠<small>Trang chủ</small></span><span>🔎<small>Khám phá</small></span><span>👤<small>Tôi</small></span></nav>` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${cssVars(s)}
*{box-sizing:border-box}body{margin:0;background:var(--c-bg);color:var(--c-text);font:15px/1.5 var(--font);padding-bottom:70px}
main{max-width:480px;margin:0 auto;padding:14px}h1,h2{font-family:var(--font-heading);margin:6px 0 10px}h1{font-size:26px}h2{font-size:18px}
small{display:block;color:var(--c-muted);font-size:12px}p{color:var(--c-muted);margin:0 0 12px}
.btn{background:var(--c-primary);color:var(--c-on-primary);border:0;border-radius:var(--radius);padding:12px 20px;font-weight:700;font-size:15px;box-shadow:var(--shadow);transition:transform var(--dur) var(--ease)}.btn:active{transform:scale(.97)}.btn.sm{padding:8px 12px;font-size:13px}
.hero{background:var(--c-surface);border:1px solid var(--c-border);border-radius:var(--radius);padding:20px;box-shadow:var(--shadow);margin-bottom:12px}
.card{background:var(--c-surface);border:1px solid var(--c-border);border-radius:var(--radius);padding:12px;box-shadow:var(--shadow)}.card.hl{outline:2px solid var(--c-accent)}.card.big{padding:18px;margin-bottom:10px}
.ic{font-size:22px;width:38px;height:38px;display:grid;place-items:center;border-radius:var(--radius-sm);background:color-mix(in srgb,var(--c-primary) 14%,transparent);margin-bottom:6px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}
.row{display:flex;gap:10px;align-items:center;background:var(--c-surface);border:1px solid var(--c-border);border-radius:var(--radius);padding:10px;margin-bottom:8px}.row>div:nth-child(2){flex:1}
.av{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--c-accent) 22%,transparent)}
.chip{border:1px solid var(--c-border);border-radius:999px;padding:3px 10px;font-size:12px;background:var(--c-surface)}.chip.on{background:var(--c-primary);color:var(--c-on-primary);border-color:transparent}.chips{display:flex;gap:6px;margin:8px 0}
.search{background:var(--c-surface);border:1px solid var(--c-border);border-radius:var(--radius);padding:10px 12px;color:var(--c-muted)}
.bar{height:8px;border-radius:9px;background:var(--c-border);margin-top:8px}.bar i{display:block;height:100%;width:62%;border-radius:9px;background:var(--c-accent)}
.lock{display:flex;justify-content:space-between;align-items:center}.chart svg{width:100%;height:60px}
.top{display:flex;justify-content:space-between;padding:12px 16px;background:var(--c-surface);border-bottom:1px solid var(--c-border)}
.tabs{position:fixed;bottom:0;left:0;right:0;display:flex;justify-content:space-around;background:var(--c-surface);border-top:1px solid var(--c-border);padding:6px 0 calc(6px + env(safe-area-inset-bottom))}.tabs span{text-align:center;opacity:.6}.tabs .on{opacity:1;color:var(--c-primary)}
.sticky{position:fixed;left:0;right:0;bottom:${sel.nav === "bottom-tabs" ? "54px" : "0"};display:flex;justify-content:space-between;align-items:center;padding:10px 16px;background:var(--c-surface);border-top:1px solid var(--c-border)}
.ob{font-size:11px;text-align:center;color:var(--c-muted);margin-bottom:8px}
.bento{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}.bento .b1{grid-row:span 2;background:linear-gradient(135deg,var(--c-primary),var(--c-accent));color:var(--c-on-primary)}.bento .b1 small{color:inherit;opacity:.85}.bento .b2{grid-column:span 2}
.stories{display:flex;gap:10px;overflow:hidden;margin-bottom:12px}.stories>div{text-align:center}.st{width:56px;height:56px;border-radius:50%;display:grid;place-items:center;font-size:24px;background:var(--c-surface);border:2px solid var(--c-border)}.st.on{border-color:var(--c-primary);box-shadow:0 0 0 2px var(--c-accent)}
.tl{border-left:2px solid var(--c-border);margin-left:8px;padding-left:14px}.tli{position:relative;background:var(--c-surface);border:1px solid var(--c-border);border-radius:var(--radius);padding:10px;margin-bottom:8px;display:flex;gap:10px}.tli:before{content:"";position:absolute;left:-21px;top:14px;width:10px;height:10px;border-radius:50%;background:var(--c-border)}.tli.on:before{background:var(--c-primary)}
.prof{text-align:center;margin:10px 0 14px}.pav{width:84px;height:84px;margin:0 auto 6px;border-radius:50%;display:grid;place-items:center;font-size:40px;background:var(--c-surface);border:3px solid var(--c-primary)}.lk{justify-content:space-between}
.passc{background:linear-gradient(135deg,var(--c-primary),var(--c-accent));color:var(--c-on-primary);display:grid;gap:4px}.passc small{color:inherit;opacity:.85}.passc .btn{background:var(--c-surface);color:var(--c-text);justify-self:start;margin-top:6px}
</style></head><body>${top}<main>${sel.onboarding !== "none" ? `<div class="ob">${sel.onboarding === "steps3" ? "● ○ ○ — có 3 màn giới thiệu trước trang này" : "Có màn chào + «Đăng nhập với Pi» trước trang này"}</div>` : ""}${homeBlocks[sel.home] ?? homeBlocks["hero-cta"]}${pay[sel.pay] ?? ""}</main>${tabs}</body></html>`;
}
