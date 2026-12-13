// Lớp lọc chính sách đầu tiên (nhanh, không tốn AI). AI policy-check là lớp thứ hai.
const BLOCKED = [
  "casino", "cờ bạc", "co bac", "cá cược", "ca cuoc", "betting", "xổ số", "xo so", "lottery",
  "đa cấp", "da cap", "ponzi", "lãi suất cao", "x2 tài khoản", "nhân đôi pi", "double pi",
  "đổi pi sang vnd", "bán pi", "mua pi", "sell pi", "buy pi", "pi to usd",
  "passphrase", "seed phrase", "khôi phục ví", "airdrop pi",
  "porn", "sex", "khiêu dâm", "ma túy", "vũ khí",
  "pi core team", "pi network official", "minepi official",
];

/** Bỏ các cụm phủ định ("không cá cược", "no betting", "tránh xổ số") trước khi lọc từ khóa. */
export function stripNegations(text: string) {
  const neg = "(?:không có|không|ko|chẳng|tránh|cấm|loại bỏ|no|not|without|non-|avoid)";
  let t = text.toLowerCase();
  for (const w of BLOCKED) {
    const esc = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    t = t.replace(new RegExp(`${neg}\\s*(?:(?:yếu tố|nội dung|liên quan|đến|tới|các|mọi|hình thức|any)\\s+)*${esc}`, "gi"), " ");
  }
  return t;
}

export function quickPolicyCheck(text: string): { allowed: boolean; reasons: string[] } {
  const t = stripNegations(text);
  // Khớp theo ranh giới từ (Unicode) để "bán pizza", "mua pin", "Essex" không bị chặn nhầm
  const hits = BLOCKED.filter((w) => new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "u").test(t));
  return hits.length
    ? { allowed: false, reasons: hits.map((h) => `Chứa nội dung không được phép: "${h}"`) }
    : { allowed: true, reasons: [] };
}

/** Loại bỏ <script src> trỏ ra ngoài (ngoài Pi SDK & runtime) và các trường nhập passphrase. */
export function sanitizeGeneratedHtml(html: string): { html: string; warnings: string[] } {
  const warnings: string[] = [];
  let out = html.replace(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi, (m, src: string) => {
    if (src.includes("sdk.minepi.com") || src.startsWith("/pi-runtime.js")) return "";
    warnings.push(`Đã gỡ script bên ngoài: ${src}`);
    return "";
  });
  if (/passphrase|seed phrase|24 từ khôi phục/i.test(out)) {
    warnings.push("Nội dung nhắc tới passphrase — cần rà soát thủ công.");
  }
  out = out.replace(/<form\b[^>]*action=["']https?:\/\/[^"']+["'][^>]*>/gi, () => {
    warnings.push("Đã gỡ form gửi dữ liệu ra domain ngoài.");
    return "<form>";
  });
  return { html: out, warnings };
}
