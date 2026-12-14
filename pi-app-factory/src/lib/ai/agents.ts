import { designSpec } from "../design";
import { templatePrompt } from "../templates";
import { featuresPrompt } from "../features";
import { generate, extractJson, extractHtml, buildHoldEstimate } from "./providers";
import { loadSkills, resolveSkills, suggestAppType } from "../skills";
import { quickPolicyCheck, sanitizeGeneratedHtml } from "../policy";
import type { Blueprint, IdeaBrief, PolicyAlternative, Project, ProjectListing } from "../types";
import { HttpError } from "../session";

const RUNTIME_CONTRACT = `
## Hợp đồng runtime (BẮT BUỘC)
App chạy trong Pi Browser. Nền tảng sẽ TỰ ĐỘNG chèn Pi SDK và runtime vào <head>. Bạn KHÔNG được thêm thẻ <script src=...> nào, KHÔNG dùng CDN, font hay thư viện bên ngoài (chúng sẽ bị gỡ). Viết CSS và JavaScript thuần, nội tuyến.
Runtime cung cấp đối tượng toàn cục \`window.PiApp\`:
- \`PiApp.isPiBrowser(): boolean\`
- \`await PiApp.login(): Promise<{ username: string }>\` — đăng nhập bằng Pi (scope username, payments)
- \`PiApp.user: { username } | null\`
- \`await PiApp.pay({ amount: number, memo: string, metadata?: object }): Promise<{ status: "completed", paymentId: string, txid: string }>\` — ném Error khi người dùng hủy hoặc lỗi. Phần approve/complete phía server và thanh toán dở dang đã được runtime xử lý.
- \`PiApp.network\`: "testnet" | "mainnet" | "preview"
- Sự kiện \`window.addEventListener("piapp:ready", ...)\` khi runtime sẵn sàng (có thể gọi ngay vì PiApp có sẵn trước script của bạn).
Runtime cũng cung cấp \`window.PiKit\` — helper giao diện dựng sẵn, ƯU TIÊN dùng thay vì tự viết lại:
- \`PiKit.store.get(key, default)\`, \`.set(key, value)\`, \`.push(key, item, max?)\`, \`.del(key)\` — localStorage JSON, tự có tiền tố theo app
- \`PiKit.toast(msg, "ok"|"err"|"info")\` — thông báo nhanh (không dùng alert)
- \`PiKit.cart\`: \`add({id,name,price}, qty?)\`, \`setQty(id,n)\`, \`remove(id)\`, \`items()\`, \`count()\`, \`total()\`, \`clear()\`; sự kiện "pikit:cart"
- \`PiKit.fav\`: \`toggle(id)\`, \`has(id)\`, \`all()\` · \`PiKit.streak\`: \`hit()\`, \`get()\` → {count,last}
- \`PiKit.theme\`: \`init()\`, \`toggle()\`, \`set("dark"|"light")\` — đặt data-theme trên <html>
- \`PiKit.i18n.init({vi:{…},en:{…}})\`, \`PiKit.i18n.set(lang)\`, \`PiKit.t(key)\` — tự điền phần tử có data-i18n / data-i18n-placeholder
- \`PiKit.router.start("home")\`, \`PiKit.router.go(id)\` — hiện <section data-page="id"> theo hash "#/id", đánh dấu [data-nav="id"] đang chọn; sự kiện "pikit:page"
- \`PiKit.copy(text)\`, \`PiKit.share({title,text,url})\`, \`PiKit.countdown(el, isoDate, onDone?)\`, \`PiKit.fmtPi(n)\`, \`PiKit.norm(s)\` (bỏ dấu để tìm kiếm), \`PiKit.code(s)\` (mã xác nhận 6 ký tự)
Ký hiệu tiền: dùng "π". Không quy đổi Pi ra tiền pháp định, không hứa lợi nhuận, không cá cược.
`;

const DESIGN_RULES = `
## Quy tắc thiết kế
- Một file HTML hoàn chỉnh (<!doctype html> … </html>), có <meta name="viewport" content="width=device-width, initial-scale=1">, <meta charset="utf-8">, <title>.
- Ưu tiên di động (Pi Browser), chiều rộng 360–430px trông đẹp; điều hướng dạng tab/section bằng JS (SPA đơn giản, hash routing).
- Dùng bảng màu trong Blueprint qua biến CSS. Bo góc, khoảng trắng hợp lý, chữ dễ đọc (font hệ thống).
- Khả năng truy cập: nút có nhãn, tương phản đủ, alt cho hình (dùng emoji/SVG nội tuyến thay ảnh ngoài).
- Phải có chân trang với link "Điều khoản sử dụng" và "Chính sách bảo mật" mở nội dung trong app (id="terms" và id="privacy").
- Dữ liệu người dùng chỉ lưu localStorage (MVP), có khóa tiền tố theo tên app.
`;

export async function analyzeIdea(p: Project): Promise<IdeaBrief> {
  const input = [
    p.domainPi ? `Domain .pi: ${p.domainPi}` : "",
    `Ý tưởng: ${p.idea}`,
    p.direction ? `Định hướng nội dung người dùng đã chọn (ƯU TIÊN, thay thế ý nghĩa nhạy cảm của tên domain): ${p.direction}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  // Khi đã có định hướng, lọc nhanh trên định hướng (tên domain có thể mang nghĩa nhạy cảm nhưng nội dung đã đổi hướng)
  const quick = quickPolicyCheck(p.direction ? p.direction : input);
  if (!quick.allowed) {
    return {
      appName: p.name,
      tagline: "",
      goal: "",
      audience: "",
      features: [],
      piUsage: "",
      language: p.language,
      style: "",
      suggestedSkills: [],
      policy: quick,
    };
  }
  const reg = await loadSkills();
  const catalog = [...reg.values()]
    .filter((s) => s.type === "app-type")
    .map((s) => `- ${s.id}: ${s.description}`)
    .join("\n");
  const policy = reg.get("policy-check")?.prompt ?? "";

  const out = await generate({
    userId: p.userId,
    projectId: p.id,
    stage: "analyze",
    effort: "low",
    minCredits: 3,
    system:
      "Bạn là chuyên gia phân tích sản phẩm cho hệ sinh thái Pi Network. Bạn giúp người dùng phổ thông biến ý tưởng hoặc domain .pi thành Pi App khả thi, hữu ích, tuân thủ chính sách. Trả lời CHỈ bằng một khối JSON.",
    prompt: `${input}
Ngôn ngữ app: ${p.language}
${templatePrompt(p.templateId)}

Danh mục loại app (app-type skill) hiện có:
${catalog}

${policy}
${
  p.direction
    ? `Người dùng đã chọn định hướng nội dung ở trên để tránh vi phạm. Hãy đánh giá chính sách dựa trên NỘI DUNG app theo định hướng đó: chấp nhận nếu app không có cá cược, đặt cược, trao thưởng ngẫu nhiên, đầu tư/làm giàu hay mạo danh. Tên app, tagline và tính năng phải trung lập, không gợi ý dịch vụ bị cấm; nếu tên domain dễ gây hiểu lầm thì thêm tính năng/ghi chú làm rõ mục đích (ví dụ "chỉ mang tính giáo dục, không cá cược").`
    : ""
}
Trả về JSON đúng cấu trúc:
{
  "appName": "tên app ngắn gọn, không chứa 'Pi Network' hay 'official'",
  "tagline": "khẩu hiệu 1 câu",
  "goal": "mục tiêu app",
  "audience": "đối tượng người dùng trong cộng đồng Pi",
  "features": ["4–7 tính năng cụ thể"],
  "piUsage": "cách app dùng Pi (thanh toán/ủng hộ/mở khóa nội dung)",
  "language": "${p.language}",
  "style": "phong cách giao diện gợi ý",
  "suggestedSkills": ["một id app-type từ danh mục trên"],
  "domainProfile": { "keywords": ["..."], "industry": "...", "concepts": [{"name":"...","description":"..."}] },
  "policy": { "allowed": true, "reasons": [] }
}`,
  });
  const brief = extractJson<IdeaBrief>(out.text);
  if (!brief.suggestedSkills?.length || !reg.has(brief.suggestedSkills[0])) {
    brief.suggestedSkills = [await suggestAppType(input)];
  }
  brief.policy ??= { allowed: true, reasons: [] };
  return brief;
}

/** Khi ý tưởng/domain vướng chính sách: AI đề xuất 3–4 hướng đi tuân thủ để người dùng chọn. */
export async function suggestCompliantDirections(p: Project, reasons: string[]): Promise<PolicyAlternative[]> {
  try {
    const out = await generate({
      userId: p.userId,
      projectId: p.id,
      stage: "policy_redirect",
      effort: "low",
      minCredits: 2,
      system:
        "Bạn là cố vấn sản phẩm tuân thủ Pi Developer Terms. Khi một ý tưởng hoặc tên domain .pi chạm vùng nhạy cảm, bạn đề xuất các hướng đi HỢP LỆ, hữu ích, vẫn tận dụng được tên domain. Trả lời CHỈ bằng JSON.",
      prompt: `${p.domainPi ? `Domain .pi: ${p.domainPi}\n` : ""}Ý tưởng ban đầu: ${p.idea}
${p.direction ? `Định hướng đã thử: ${p.direction}\n` : ""}Lý do bị chặn: ${reasons.join("; ")}
Ngôn ngữ trả lời: ${p.language}

Đề xuất 4 hướng đi khác nhau cho website/app, mỗi hướng:
- tuyệt đối không có cá cược, đặt cược, quay thưởng, trao thưởng ngẫu nhiên, đầu tư/làm giàu, mua bán/quy đổi Pi, mạo danh tổ chức thật;
- vẫn liên quan tên domain (giáo dục, công cụ, cộng đồng, nội dung, thương mại hợp pháp…);
- viết "direction" thành 2–3 câu mô tả rõ app làm gì, cho ai, dùng Pi thế nào (thanh toán dịch vụ/ủng hộ/mở khóa nội dung);
- trong "direction" KHÔNG nhắc lại các từ bị cấm (kể cả dạng phủ định), chỉ mô tả điều app làm.

JSON:
{ "alternatives": [ { "title": "tên hướng đi ngắn", "direction": "mô tả 2–3 câu", "why": "vì sao tuân thủ" } ] }`,
    });
    const r = extractJson<{ alternatives?: PolicyAlternative[] }>(out.text);
    return (r.alternatives ?? [])
      .filter((a) => a?.title && a?.direction)
      .slice(0, 4)
      .map((a) => ({ title: String(a.title), direction: String(a.direction), why: String(a.why ?? "") }));
  } catch {
    return [];
  }
}

export async function makeBlueprint(p: Project): Promise<Blueprint> {
  if (!p.brief) throw new HttpError(400, "Chưa có Idea Brief");
  const appType = p.brief.suggestedSkills[0];
  const skills = await resolveSkills([appType]);
  const out = await generate({
    userId: p.userId,
    projectId: p.id,
    stage: "blueprint",
    effort: "low",
    minCredits: 5,
    system: "Bạn là kiến trúc sư Pi App. Thiết kế app đơn giản, chạy tốt trên Pi Browser di động. Trả lời CHỈ bằng một khối JSON.",
    prompt: `Idea Brief:
${JSON.stringify(p.brief, null, 2)}
${templatePrompt(p.templateId)}
${featuresPrompt(p.features)}

Skill đã chọn:
${skills.map((s) => s.prompt).join("\n\n")}

Trả về JSON:
{
  "appType": "${appType}",
  "skills": ${JSON.stringify(skills.map((s) => s.id))},
  "pages": [{"id":"home","title":"...","purpose":"..."}],
  "products": [{"id":"p1","name":"...","description":"...","pricePi": 0.5}],
  "paymentFlows": ["mô tả từng luồng thanh toán"],
  "colors": {"primary":"#hex","background":"#hex","text":"#hex"},
  "estimatedCredits": 0
}
"products" là danh sách sản phẩm/dịch vụ/mức ủng hộ/gói nội dung (để mảng rỗng nếu không cần). Giá Pi nhỏ, hợp lý (0.01–10 π).`,
  });
  const bp = extractJson<Blueprint>(out.text);
  bp.appType = appType;
  bp.skills = skills.map((s) => s.id);
  bp.estimatedCredits = buildHoldEstimate(); // số credit giữ chỗ tối đa cho bước build (System AI); phần dư được trả lại
  return bp;
}

export async function buildApp(p: Project, onText?: (s: string) => void): Promise<{ html: string; warnings: string[] }> {
  if (!p.brief || !p.blueprint) throw new HttpError(400, "Thiếu Idea Brief hoặc Blueprint");
  const skills = await resolveSkills(p.blueprint.skills);
  const out = await generate({
    userId: p.userId,
    projectId: p.id,
    stage: "build",
    effort: "medium",
    minCredits: 40,
    onText,
    system: `Bạn là kỹ sư front-end cấp cao chuyên làm Pi App. Bạn viết một file HTML duy nhất, hoàn chỉnh, chạy ngay, không lỗi.
${RUNTIME_CONTRACT}
${DESIGN_RULES}
Chỉ trả về tài liệu HTML trong một khối \`\`\`html.`,
    prompt: `Idea Brief:
${JSON.stringify(p.brief, null, 2)}

Blueprint:
${JSON.stringify(p.blueprint, null, 2)}

Hướng dẫn từ các Skill:
${skills.map((s) => s.prompt).join("\n\n")}

${featuresPrompt(p.features)}
${p.blueprint.design ? `${designSpec(p.blueprint.design)}\n` : ""}${p.blueprint.styleNotes ? `Yêu cầu giao diện của chủ app (ƯU TIÊN làm đúng):\n${p.blueprint.styleNotes}\n` : ""}
Hãy viết app hoàn chỉnh bằng ngôn ngữ "${p.language}". Viết phần <style> và bố cục trang chủ TRƯỚC, script ở cuối <body> (để xem trước trực tiếp hiển thị sớm).`,
  });
  return sanitizeGeneratedHtml(extractHtml(out.text));
}

export async function editApp(p: Project, instruction: string, onText?: (s: string) => void): Promise<{ html: string; summary: string; warnings: string[] }> {
  const current = p.versions.find((v) => v.version === p.currentVersion);
  if (!current) throw new HttpError(400, "App chưa được sinh");
  const q = quickPolicyCheck(instruction);
  if (!q.allowed) throw new HttpError(422, q.reasons.join("; "));
  const out = await generate({
    userId: p.userId,
    projectId: p.id,
    stage: "edit",
    effort: "medium",
    minCredits: 30,
    onText,
    system: `Bạn là kỹ sư front-end chỉnh sửa một Pi App theo yêu cầu của chủ app.
${RUNTIME_CONTRACT}
${DESIGN_RULES}
Giữ nguyên mọi phần không liên quan. Nếu yêu cầu kèm "[Phần tử được chọn: …]" thì chỉ sửa đúng phần tử đó (và CSS liên quan), trừ khi chủ app yêu cầu rộng hơn.
Trả về: 1 dòng tóm tắt thay đổi bắt đầu bằng "TÓM TẮT:", sau đó toàn bộ tài liệu HTML mới trong một khối \`\`\`html.`,
    prompt: `Yêu cầu chỉnh sửa: ${instruction}

HTML hiện tại:
\`\`\`html
${current.html}
\`\`\``,
  });
  const summary = out.text.match(/TÓM TẮT:\s*(.+)/)?.[1]?.trim() ?? "Đã cập nhật theo yêu cầu";
  const { html, warnings } = sanitizeGeneratedHtml(extractHtml(out.text));
  return { html, summary, warnings };
}

/** Kiểm thử tự động (không tốn AI). */
export function qaCheck(html: string) {
  const checks = [
    { key: "doctype", label: "Có <!doctype html>", ok: /^\s*<!doctype html>/i.test(html) },
    { key: "viewport", label: "Có meta viewport (di động)", ok: /name=["']viewport["']/i.test(html) },
    { key: "title", label: "Có <title>", ok: /<title>[^<]+<\/title>/i.test(html) },
    { key: "runtime", label: "Dùng runtime PiApp", ok: /PiApp\./.test(html) },
    { key: "terms", label: "Có Điều khoản sử dụng", ok: /id=["']terms["']/i.test(html) },
    { key: "privacy", label: "Có Chính sách bảo mật", ok: /id=["']privacy["']/i.test(html) },
    { key: "no_external", label: "Không dùng script bên ngoài", ok: !/<script\b[^>]*\bsrc=/i.test(html) },
    { key: "no_passphrase", label: "Không yêu cầu passphrase", ok: !/<input[^>]*(passphrase|seed)/i.test(html) },
    { key: "size", label: "Kích thước hợp lý (< 400KB)", ok: html.length < 400_000 },
  ];
  const critical = ["doctype", "viewport", "no_passphrase", "terms", "privacy"];
  const passed = checks.filter((c) => critical.includes(c.key)).every((c) => c.ok);
  return { passed, checks };
}

/** Làm sạch SVG do AI sinh: chỉ giữ thẻ <svg> tĩnh, bỏ script, sự kiện, liên kết ngoài. */
export function sanitizeSvg(svg: string): string | undefined {
  const m = svg.match(/<svg[\s\S]*<\/svg>/i);
  if (!m) return undefined;
  let out = m[0]
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/(href|xlink:href)\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*')/gi, "")
    .replace(/javascript:/gi, "");
  if (!/xmlns=/.test(out)) out = out.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  return out.length <= 20000 ? out : undefined;
}

/** AI soạn hồ sơ niêm yết: tên/mô tả tiếng Anh, logo SVG, từ khoá, kịch bản video demo ≤ 3 phút. */
export async function generateListing(p: Project): Promise<ProjectListing> {
  const b = p.brief;
  const out = await generate({
    userId: p.userId,
    projectId: p.id,
    stage: "listing",
    effort: "low",
    minCredits: 3,
    system:
      "Bạn là chuyên gia ra mắt sản phẩm trên hệ sinh thái Pi Network. Viết hồ sơ niêm yết chuyên nghiệp, trung thực, không hứa lợi nhuận, không nhắc giá trị Pi, không dùng thương hiệu của bên khác. Trả lời CHỈ bằng JSON.",
    prompt: `App: ${b?.appName ?? p.name}${p.domainPi ? ` (domain ${p.domainPi})` : ""}
Khẩu hiệu: ${b?.tagline ?? ""}
Mục tiêu: ${b?.goal ?? p.idea}
Người dùng: ${b?.audience ?? ""}
Tính năng: ${(b?.features ?? []).join("; ")}
Cách dùng Pi: ${b?.piUsage ?? ""}
${p.direction ? `Định hướng: ${p.direction}\n` : ""}Màu chủ đạo: ${p.blueprint?.colors?.primary ?? "#6D28D9"}

Trả về JSON:
{
  "nameEn": "tên app tiếng Anh ≤ 30 ký tự",
  "taglineEn": "khẩu hiệu tiếng Anh ≤ 60 ký tự",
  "descShortEn": "mô tả ngắn tiếng Anh ≤ 120 ký tự",
  "descLongEn": "mô tả dài tiếng Anh 80–150 từ: vấn đề, giải pháp, tính năng chính, cách dùng Pi",
  "category": "một danh mục, vd Education / Utilities / Entertainment / Shopping / Social / Lifestyle",
  "keywords": ["5–8 từ khoá tiếng Anh"],
  "logoSvg": "<svg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'>…</svg> — logo phẳng, hiện đại, nền tròn hoặc bo góc, 2–3 màu, hình biểu tượng đơn giản; KHÔNG chữ dài, KHÔNG dùng logo Pi Network, KHÔNG script/ảnh ngoài",
  "demoScript": "kịch bản video demo ≤ 3 phút bằng tiếng Việt, chia mốc thời gian (0:00–0:20 …), mỗi mốc: màn hình cần quay + lời thoại ngắn (có câu tiếng Anh tương ứng)"
}`,
  });
  const r = extractJson<Partial<ProjectListing> & { logoSvg?: string }>(out.text);
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : undefined);
  return {
    nameEn: str(r.nameEn, 40),
    taglineEn: str(r.taglineEn, 90),
    descShortEn: str(r.descShortEn, 160),
    descLongEn: str(r.descLongEn, 1500),
    category: str(r.category, 40),
    keywords: Array.isArray(r.keywords) ? r.keywords.map((k) => String(k).slice(0, 30)).slice(0, 10) : undefined,
    logoSvg: typeof r.logoSvg === "string" ? sanitizeSvg(r.logoSvg) : undefined,
    demoScript: str(r.demoScript, 4000),
  };
}
