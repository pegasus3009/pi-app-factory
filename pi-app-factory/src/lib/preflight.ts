// Kiểm tra trước khi phát hành: gom yêu cầu Testnet/Mainnet, niêm yết hệ sinh thái và hackathon Pi Next.
import { autoChecklist } from "./projects";
import type { Project } from "./types";

export type FixAction = "generate_listing" | "listing" | "capture" | "demo" | "hackathon" | `step:${string}` | `tab:${string}`;

export interface PreflightItem {
  key: string;
  label: string;
  ok: boolean;
  hint: string;
  fix?: FixAction;
  required: "testnet" | "listing" | "mainnet";
}

/** Hạn nộp Pi Next (theo minepi.com/pi-next): 5/1/2027 23:59 PST = 6/1/2027 07:59 UTC. */
export const PI_NEXT_DEADLINE = "2027-01-06T07:59:00Z";

export async function computePreflight(p: Project) {
  const auto = await autoChecklist(p);
  const step = (k: string) => p.steps.find((s) => s.key === k)?.state === "done";
  const l = p.listing ?? {};
  const h = p.hackathon ?? {};
  const members = h.members ?? [];
  const items: PreflightItem[] = [
    { key: "policy", required: "testnet", label: "Nội dung hợp lệ với quy định Pi", ok: !!p.external || (p.brief?.policy?.allowed !== false && !!p.brief), hint: "AI đã kiểm tra ý tưởng: không cờ bạc, không đầu tư/làm giàu, không mạo danh.", fix: "step:analyze" },
    { key: "built", required: "testnet", label: "App đã được sinh và qua kiểm thử tự động", ok: step("qa"), hint: "App có đủ cấu trúc, runtime Pi và hiển thị tốt trên điện thoại.", fix: "step:build" },
    { key: "legal", required: "testnet", label: "Có Điều khoản sử dụng & Chính sách bảo mật trong app", ok: !!auto.has_legal, hint: "Pi yêu cầu privacy policy khi niêm yết và nộp hackathon. Nếu thiếu, nhờ AI thêm qua «Chỉnh sửa».", fix: "tab:chat" },
    { key: "mobile", required: "testnet", label: "Hiển thị chuẩn trên Pi Browser di động", ok: !!auto.mobile_ready, hint: "Có thẻ viewport, bố cục mobile-first.", fix: "tab:chat" },
    { key: "runtime", required: "testnet", label: "Đăng nhập & thanh toán Pi an toàn (xử lý giao dịch dở dang)", ok: !!auto.uses_runtime, hint: "App dùng runtime chuẩn: duyệt và hoàn tất thanh toán ở máy chủ.", fix: "tab:chat" },
    { key: "registered", required: "testnet", label: "Đã đăng ký app Testnet với Pi", ok: step("testnet_register"), hint: "Tạo app trên Developer Console và dán API key + validation key.", fix: "step:testnet_register" },
    { key: "verified", required: "testnet", label: "Pi đã xác minh địa chỉ app", ok: step("testnet_verify"), hint: "Bấm Verify trên trang của Pi.", fix: "step:testnet_verify" },
    { key: "test_payment", required: "testnet", label: "Đã thanh toán thử Test-π thành công", ok: !!auto.testnet_payment_ok, hint: "Mở trang thử thanh toán trong Pi Browser và bấm một nút.", fix: "step:testnet_payment" },
    { key: "name_en", required: "listing", label: "Tên & khẩu hiệu tiếng Anh", ok: !!(l.nameEn && l.taglineEn), hint: "Hackathon và danh mục hệ sinh thái yêu cầu tên, mô tả bằng tiếng Anh.", fix: "generate_listing" },
    { key: "desc_en", required: "listing", label: "Mô tả ngắn & mô tả dài tiếng Anh", ok: !!(l.descShortEn && l.descLongEn), hint: "Mô tả rõ vấn đề, giải pháp, tính năng và cách dùng Pi.", fix: "generate_listing" },
    { key: "logo", required: "listing", label: "Logo app", ok: !!l.logoSvg, hint: "AI vẽ logo phẳng, tải về PNG 512×512 để nộp.", fix: "generate_listing" },
    { key: "previews", required: "listing", label: "Ít nhất 3 ảnh xem trước (preview images)", ok: (l.previews?.length ?? 0) >= 3, hint: "Chụp tự động từ bản xem trước hoặc tải ảnh chụp màn hình lên.", fix: "capture" },
    { key: "demo_video", required: "listing", label: "Video demo ≤ 3 phút", ok: !!l.demoVideoDone, hint: "Quay màn hình điện thoại theo kịch bản AI soạn sẵn, rồi đánh dấu đã xong.", fix: "demo" },
    { key: "pinet", required: "listing", label: "Tích hợp PiNet (app mở được ngoài Pi Browser)", ok: !!h.pinetDone, hint: "Pi Next bắt buộc PiNet: bật subdomain *.pinet.com trong Developer Portal (cần domain đã xác minh và app đã niêm yết).", fix: "hackathon" },
    { key: "team", required: "listing", label: "Danh sách đội, mọi thành viên đã đăng ký Hackathon", ok: members.length > 0 && members.every((m) => m.registered), hint: "Mỗi thành viên tự đăng ký ở tab Hackathon trong Developer Console; một người nộp bài.", fix: "hackathon" },
    { key: "mainnet_registered", required: "mainnet", label: "Đã tạo app Mainnet và triển khai", ok: step("mainnet_register"), hint: "Bản chính thức cần app riêng, khoá riêng trên Developer Console.", fix: "step:mainnet_register" },
    { key: "mainnet_payment", required: "mainnet", label: "Đã thanh toán thật (số nhỏ) thành công", ok: step("mainnet_smoke"), hint: "Đảm bảo khách hàng đầu tiên thanh toán trơn tru.", fix: "step:mainnet_smoke" },
  ];
  const groups = (["testnet", "listing", "mainnet"] as const).map((g) => ({
    id: g,
    title: g === "testnet" ? "1. Sẵn sàng chạy thử (Testnet)" : g === "listing" ? "2. Hồ sơ niêm yết & hackathon" : "3. Phát hành chính thức (Mainnet)",
    items: items.filter((i) => i.required === g),
  }));
  const ok = items.filter((i) => i.ok).length;
  return { groups, score: Math.round((ok / items.length) * 100), done: ok, total: items.length, deadline: PI_NEXT_DEADLINE };
}
