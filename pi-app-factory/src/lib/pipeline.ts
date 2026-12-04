import type { Project, StepRun } from "./types";
import { now } from "./db";

export type StepKind = "AI" | "USER" | "VERIFY";

export interface StepDef {
  key: string;
  stage: string;
  title: string;
  kind: StepKind;
  description: string;
  guide?: string; // khóa Guide Card
  optional?: boolean;
}

// Pipeline chuẩn: từ ý tưởng → Testnet → Mainnet → domain .pi → vận hành (xem §6 tài liệu đặc tả)
export const PIPELINE: StepDef[] = [
  { key: "analyze", stage: "1. Ý tưởng", title: "Phân tích ý tưởng / domain", kind: "AI", description: "AI phân tích, kiểm tra chính sách và viết Idea Brief." },
  { key: "brief_review", stage: "1. Ý tưởng", title: "Duyệt Idea Brief", kind: "USER", description: "Xem lại và chỉnh sửa Idea Brief." },
  { key: "blueprint", stage: "2. Thiết kế", title: "Lập Blueprint", kind: "AI", description: "AI chọn Skill, thiết kế trang, sản phẩm, luồng thanh toán và báo giá credit." },
  { key: "blueprint_review", stage: "2. Thiết kế", title: "Duyệt Blueprint", kind: "USER", description: "Duyệt thiết kế trước khi sinh app." },
  { key: "build", stage: "3. Sinh app", title: "Sinh ứng dụng", kind: "AI", description: "AI viết giao diện, nội dung, điều khoản và tích hợp Pi SDK." },
  { key: "qa", stage: "3. Sinh app", title: "Kiểm thử tự động", kind: "VERIFY", description: "Kiểm tra cấu trúc, runtime Pi, điều khoản, nội dung nguy hiểm." },
  { key: "preview_review", stage: "3. Sinh app", title: "Xem trước & chỉnh sửa", kind: "USER", description: "Xem bản preview, yêu cầu sửa qua chat, rồi duyệt." },
  { key: "testnet_register", stage: "4. Testnet", title: "Đăng ký app Testnet", kind: "USER", description: "Tạo app trên Developer Portal và nhập API key, validation key.", guide: "testnet.register_app" },
  { key: "testnet_verify", stage: "4. Testnet", title: "Xác minh URL", kind: "USER", description: "Xác minh validation key trên Developer Portal.", guide: "testnet.verify" },
  { key: "testnet_payment", stage: "5. Kiểm thử Testnet", title: "Giao dịch Test-Pi", kind: "VERIFY", description: "Thực hiện và xác nhận một giao dịch Test-Pi.", guide: "testnet.test_payment" },
  { key: "mainnet_checklist", stage: "6. Mainnet", title: "Checklist sẵn sàng Mainnet", kind: "VERIFY", description: "Kiểm tra tự động + xác nhận thủ công.", guide: "mainnet.checklist" },
  { key: "mainnet_register", stage: "6. Mainnet", title: "Cấu hình & triển khai Mainnet", kind: "USER", description: "API key Mainnet, validation key, deploy.", guide: "mainnet.register_app" },
  { key: "mainnet_smoke", stage: "6. Mainnet", title: "Kiểm tra Mainnet", kind: "VERIFY", description: "Giao dịch nhỏ trên Mainnet do chủ app xác nhận.", guide: "mainnet.smoke_test" },
  { key: "domain_link", stage: "7. Domain .pi", title: "Gắn domain .pi", kind: "USER", description: "Trỏ domain .pi tới app (nếu có).", guide: "domain.link", optional: true },
  { key: "launch", stage: "8. Vận hành", title: "Phát hành & vận hành", kind: "USER", description: "App đã chạy. Tiếp tục cập nhật qua chat." },
];

export const MAINNET_CHECKLIST: { key: string; label: string; auto: boolean }[] = [
  { key: "testnet_payment_ok", label: "Đã có giao dịch Test-Pi hoàn tất (approve → complete, có txid)", auto: true },
  { key: "has_legal", label: "App có Điều khoản sử dụng & Chính sách bảo mật", auto: true },
  { key: "uses_runtime", label: "App dùng runtime Pi chuẩn (xử lý thanh toán dở dang, hủy, lỗi)", auto: true },
  { key: "mobile_ready", label: "Có thẻ viewport cho Pi Browser di động", auto: true },
  { key: "content_reviewed", label: "Tôi đã đọc và duyệt toàn bộ nội dung app", auto: false },
  { key: "terms_ok", label: "App không vi phạm Pi Developer Terms / Brand Guidelines", auto: false },
  { key: "account_ready", label: "Tôi đã tự hoàn tất các yêu cầu tài khoản của Pi cho Mainnet (KYC, ví Mainnet…)", auto: false },
  { key: "support_contact", label: "Tôi có kênh hỗ trợ khách hàng", auto: false },
];

export function initialSteps(): StepRun[] {
  return PIPELINE.map((s, i) => ({ key: s.key, state: i === 0 ? "todo" : "locked", updatedAt: now() }));
}

export function stepDef(key: string) {
  const d = PIPELINE.find((s) => s.key === key);
  if (!d) throw new Error(`Bước không tồn tại: ${key}`);
  return d;
}

export function currentStep(p: Project): StepRun | undefined {
  return p.steps.find((s) => s.state !== "done");
}

export function setStep(p: Project, key: string, state: StepRun["state"], extra: Partial<StepRun> = {}) {
  const s = p.steps.find((x) => x.key === key);
  if (!s) return;
  Object.assign(s, { state, updatedAt: now(), error: undefined }, extra);
  if (state === "done") {
    const i = p.steps.indexOf(s);
    const next = p.steps[i + 1];
    if (next && next.state === "locked") Object.assign(next, { state: "todo", updatedAt: now() });
  }
  p.updatedAt = now();
}

/** Đặt lại các bước từ `key` trở đi (khi người dùng sửa lại bước trước). */
export function resetFrom(p: Project, key: string) {
  const i = p.steps.findIndex((s) => s.key === key);
  p.steps.forEach((s, j) => {
    if (j === i) Object.assign(s, { state: "todo", updatedAt: now(), error: undefined });
    else if (j > i) Object.assign(s, { state: "locked", updatedAt: now(), error: undefined });
  });
}

export function progress(p: Project) {
  const done = p.steps.filter((s) => s.state === "done").length;
  return Math.round((done / p.steps.length) * 100);
}
