// Chế độ Đơn giản: gom 15 bước kỹ thuật thành 3 giai đoạn, dùng lời lẽ đời thường.
export type UiMode = "simple" | "pro";

export const PHASES = [
  { id: "idea", icon: "💡", title: "Ý tưởng", titleEn: "Idea", steps: ["analyze", "brief_review", "blueprint", "blueprint_review"] },
  { id: "make", icon: "🎨", title: "Xem & chỉnh", titleEn: "Preview & edit", steps: ["build", "qa", "preview_review"] },
  {
    id: "launch",
    icon: "🚀",
    title: "Phát hành",
    titleEn: "Launch",
    steps: ["testnet_register", "testnet_verify", "testnet_payment", "mainnet_checklist", "mainnet_register", "mainnet_smoke", "domain_link", "launch"],
  },
] as const;

/** Tiêu đề, việc cần làm và lời giải thích «Tại sao?» bằng ngôn ngữ dễ hiểu. */
export const SIMPLE: Record<string, { title: string; todo: string; why: string }> = {
  analyze: {
    title: "AI tìm hiểu ý tưởng của bạn",
    todo: "Chờ AI đọc ý tưởng (khoảng 30 giây).",
    why: "AI kiểm tra ý tưởng có hợp lệ với quy định của Pi không, rồi viết bản tóm tắt app để bạn xem.",
  },
  brief_review: {
    title: "Xem bản tóm tắt app",
    todo: "Đọc tên app, khẩu hiệu, tính năng. Sửa nếu muốn, rồi bấm duyệt.",
    why: "Bản tóm tắt là «bản vẽ» đầu tiên. Duyệt kỹ ở đây giúp app sinh ra đúng ý bạn, đỡ sửa về sau.",
  },
  blueprint: {
    title: "AI thiết kế các trang",
    todo: "Chờ AI chia trang, chọn sản phẩm và cách thu Pi.",
    why: "AI lên danh sách trang, sản phẩm/dịch vụ và cách người dùng trả Pi, giống bản kế hoạch trước khi xây.",
  },
  blueprint_review: {
    title: "Chọn giao diện & duyệt thiết kế",
    todo: "Chọn phong cách bạn thích ở khung mẫu, thêm ghi chú nếu có, rồi bấm «Duyệt & sinh app».",
    why: "Phong cách quyết định màu sắc, bố cục và cảm giác của app. Đổi ở đây miễn phí, sau khi sinh app đổi sẽ tốn credit.",
  },
  build: {
    title: "AI đang vẽ app của bạn",
    todo: "Xem AI vẽ trực tiếp trong khung «Xem trước» bên dưới (1–3 phút).",
    why: "AI viết toàn bộ giao diện, nội dung, điều khoản và gắn sẵn đăng nhập + thanh toán Pi.",
  },
  qa: {
    title: "Kiểm tra tự động",
    todo: "Hệ thống tự kiểm tra app, bạn không cần làm gì.",
    why: "Kiểm tra app có đủ đăng nhập Pi, thanh toán an toàn, điều khoản và hiển thị tốt trên điện thoại.",
  },
  preview_review: {
    title: "Xem app & chỉnh sửa",
    todo: "Bấm thử app ở khung «Xem trước». Muốn sửa gì: bật «✏️ Chạm để sửa» rồi chạm vào chỗ đó. Ưng ý thì bấm duyệt.",
    why: "Đây là lúc chỉnh app cho đúng ý. Mỗi lần sửa tạo một phiên bản mới, bạn luôn quay lại được bản cũ.",
  },
  testnet_register: {
    title: "Đăng ký app thử nghiệm với Pi",
    todo: "Làm theo hướng dẫn bên dưới để tạo app trên trang dành cho nhà phát triển của Pi, rồi dán 2 mã vào đây.",
    why: "Pi cần biết app của bạn tồn tại. Bản thử nghiệm (Testnet) dùng Test-π miễn phí để thử thanh toán trước khi chạy thật.",
  },
  testnet_verify: {
    title: "Xác nhận địa chỉ app",
    todo: "Bấm «Verify» trên trang của Pi, thành công thì bấm nút bên dưới.",
    why: "Pi kiểm tra app thật sự thuộc về bạn qua một tệp mã mà Factory đã đặt sẵn.",
  },
  testnet_payment: {
    title: "Thử thanh toán Test-π",
    todo: "Mở trang thử thanh toán trong Pi Browser và bấm một nút. Xong hệ thống tự ghi nhận.",
    why: "Trước khi nhận Pi thật, cần chắc chắn luồng thanh toán chạy trọn vẹn: duyệt → ký ví → xác nhận trên blockchain.",
  },
  mainnet_checklist: {
    title: "Kiểm tra trước khi phát hành thật",
    todo: "Xem tab «✅ Kiểm tra phát hành», đánh dấu các mục bạn tự xác nhận.",
    why: "Pi duyệt app trước khi đưa vào danh mục. Kiểm tra trước giúp tránh bị từ chối.",
  },
  mainnet_register: {
    title: "Phát hành bản chính thức",
    todo: "Tạo app Mainnet trên trang của Pi (giống bước thử nghiệm) và dán mã vào đây.",
    why: "Bản chính thức (Mainnet) nhận Pi thật, nên Pi yêu cầu một app riêng với mã riêng.",
  },
  mainnet_smoke: {
    title: "Thử thanh toán thật (số nhỏ)",
    todo: "Thanh toán một khoản rất nhỏ bằng Pi thật để chắc chắn mọi thứ chạy.",
    why: "Đảm bảo khách hàng đầu tiên của bạn thanh toán trơn tru.",
  },
  domain_link: {
    title: "Gắn tên miền .pi",
    todo: "Nếu bạn có tên miền .pi, làm theo hướng dẫn để trỏ về app. Không có thì bỏ qua.",
    why: "Tên miền .pi giúp người dùng nhớ và tìm app của bạn dễ hơn trong Pi Browser.",
  },
  launch: {
    title: "Hoàn tất 🎉",
    todo: "App đã chạy! Tiếp tục cải tiến bằng «✏️ Chạm để sửa» hoặc chat.",
    why: "Mỗi thay đổi tự cập nhật bản thử nghiệm; bạn chủ động đưa lên bản chính thức khi ưng ý.",
  },
};

const KEY = "paf_ui_mode";
export function getUiMode(): UiMode {
  try {
    return localStorage.getItem(KEY) === "pro" ? "pro" : "simple";
  } catch {
    return "simple";
  }
}
export function setUiMode(m: UiMode) {
  try {
    localStorage.setItem(KEY, m);
  } catch {
    /* bỏ qua */
  }
  window.dispatchEvent(new Event("paf-ui-mode"));
}
export function subscribeUiMode(cb: () => void) {
  window.addEventListener("paf-ui-mode", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("paf-ui-mode", cb);
    window.removeEventListener("storage", cb);
  };
}
