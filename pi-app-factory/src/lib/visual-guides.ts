// Hướng dẫn bằng hình động cho các việc CHỈ người dùng tự làm. Màn hình là mô phỏng chung (không phải ảnh chụp
// giao diện thật) — mục đích chỉ ra thứ tự thao tác. Giao diện thật có thể khác theo phiên bản Pi app.
export type Screen =
  | { kind: "desktop"; title: string; lines: string[]; qr?: boolean; button?: string }
  | { kind: "phone"; title: string; lines: string[]; button?: string; qr?: "scan"; list?: string[]; check?: number };

export interface GuideStep { caption: string; captionEn: string; screen: Screen; tip?: string }
export interface VisualGuide {
  id: string;
  icon: string;
  title: string;
  titleEn: string;
  who: string;
  when: string;
  steps: GuideStep[];
  note?: string;
  link?: { href: string; label: string };
}

export const GUIDES: VisualGuide[] = [
  {
    id: "console-signin",
    icon: "🔑",
    title: "Đăng nhập Developer Console bằng mã QR",
    titleEn: "Sign in to the Developer Console with a QR code",
    who: "Bạn (chủ app)",
    when: "Khi muốn quản lý app trên máy tính",
    link: { href: "https://developers.minepi.com", label: "developers.minepi.com" },
    steps: [
      { caption: "Trên máy tính, mở developers.minepi.com và bấm đăng nhập bằng Pi.", captionEn: "On a computer, open developers.minepi.com and choose sign in with Pi.", screen: { kind: "desktop", title: "developers.minepi.com", lines: ["Pi Developer Console"], button: "Sign in with Pi" } },
      { caption: "Màn hình hiện một mã QR. Giữ nguyên trang này.", captionEn: "A QR code appears. Keep this page open.", screen: { kind: "desktop", title: "developers.minepi.com", lines: ["Quét bằng điện thoại / Scan with your phone"], qr: true } },
      { caption: "Trên điện thoại, mở Pi app/Pi Browser và dùng chức năng quét mã để quét QR.", captionEn: "On your phone, open the Pi app / Pi Browser and scan the QR.", screen: { kind: "phone", title: "Pi", lines: ["Đưa camera vào mã QR"], qr: "scan" } },
      { caption: "Xác nhận đăng nhập trên điện thoại. Máy tính tự vào Console.", captionEn: "Approve on your phone. The computer opens the Console.", screen: { kind: "phone", title: "Pi", lines: ["Cho phép đăng nhập Developer Console?"], button: "Xác nhận / Approve" } },
    ],
    note: "Không ai cần mật khẩu hay passphrase của bạn cho bước này. Ai xin passphrase là lừa đảo.",
  },
  {
    id: "register-testnet",
    icon: "🧪",
    title: "Đăng ký app Testnet trên Developer Portal",
    titleEn: "Register a Testnet app on the Developer Portal",
    who: "Bạn (chủ app)",
    when: "Bước Đăng ký Testnet của dự án",
    link: { href: "https://develop.pi", label: "develop.pi (trong Pi Browser)" },
    steps: [
      { caption: "Trong Pi Browser mở develop.pi (hoặc Console trên máy tính), bấm tạo app mới.", captionEn: "In Pi Browser open develop.pi (or the Console), create a new app.", screen: { kind: "phone", title: "develop.pi", lines: ["Ứng dụng của bạn"], button: "+ New App" } },
      { caption: "Đặt tên, chọn mạng Pi Testnet. Lựa chọn mạng KHÔNG đổi được về sau.", captionEn: "Name it and choose Pi Testnet. The network cannot be changed later.", screen: { kind: "phone", title: "New App", lines: ["Tên app", "Mạng: ● Testnet  ○ Mainnet"], button: "Submit" } },
      { caption: "Dán App URL Testnet mà Factory đưa (nút Sao chép ở bước dự án).", captionEn: "Paste the Testnet App URL that the Factory gives you.", screen: { kind: "phone", title: "App Configuration", lines: ["App URL", "https://…-test.topfine.io"], button: "Save" } },
      { caption: "Chép API key và Validation Key từ Portal, dán vào 2 ô ở bước dự án; rồi bấm Verify trên Portal.", captionEn: "Copy the Validation Key, paste it into the Factory, then press Verify.", screen: { kind: "phone", title: "Domain verification", lines: ["Validation Key: ••••••", "Đã đặt file /validation-key.txt?"], button: "Verify" } },
      { caption: "Làm lần lượt checklist của Portal đến khi tất cả có dấu ✓.", captionEn: "Work through the Portal checklist until every item is ticked.", screen: { kind: "phone", title: "Checklist", lines: [], list: ["Tạo ví Testnet", "Đặt URL", "Xác minh domain", "Chạy app trong Pi Browser", "Giao dịch thử"], check: 3 } },
    ],
    note: "API key của app: chỉ dán vào ô API key ở bước dự án (Factory mã hoá trên máy chủ). Không gửi key qua chat, tin nhắn hay cho bất kỳ ai.",
  },
  {
    id: "testnet-wallet",
    icon: "👛",
    title: "Tạo ví Testnet và nhận Test-π",
    titleEn: "Create a Testnet wallet and get Test-π",
    who: "Bạn",
    when: "Trước khi thử thanh toán Testnet",
    steps: [
      { caption: "Trong checklist của app trên Portal, chọn bước tạo ví (wallet).", captionEn: "In the app checklist on the Portal, open the wallet step.", screen: { kind: "phone", title: "Checklist", lines: [], list: ["Tạo ví Testnet", "…"], check: 0 } },
      { caption: "Pi Browser mở trang ví. Chọn tạo ví mới cho Testnet.", captionEn: "Pi Browser opens the wallet. Create a new Testnet wallet.", screen: { kind: "phone", title: "wallet.pi", lines: ["Pi Wallet (Testnet)"], button: "Tạo ví mới / Create" } },
      { caption: "Chép 24 từ passphrase ra giấy, cất kỹ. Không chụp màn hình, không gửi cho ai — kể cả Factory.", captionEn: "Write the 24-word passphrase on paper. Never screenshot or share it.", screen: { kind: "phone", title: "wallet.pi", lines: ["▢ ▢ ▢ ▢ ▢ ▢", "▢ ▢ ▢ ▢ ▢ ▢", "Chỉ mình bạn được biết"], button: "Tôi đã ghi lại" }, tip: "Passphrase là chìa khoá duy nhất của ví." },
      { caption: "Quay lại Portal, dùng mục nhận Test-π (faucet) để nạp tiền thử vào ví.", captionEn: "Back on the Portal, use the faucet to receive Test-π.", screen: { kind: "phone", title: "develop.pi", lines: ["Số dư Testnet: 0 → 100 Test-π"], button: "Nhận Test-π" } },
    ],
    note: "Test-π không có giá trị thật, chỉ dùng để thử thanh toán.",
  },
  {
    id: "kyc",
    icon: "🪪",
    title: "Xác minh danh tính (KYC)",
    titleEn: "Identity verification (KYC)",
    who: "Chỉ chính bạn",
    when: "Cần trước khi lên Mainnet và nhận Pi thật",
    steps: [
      { caption: "Mở Pi app (app đào Pi), vào menu và chọn mục KYC.", captionEn: "Open the Pi app, go to the menu and choose KYC.", screen: { kind: "phone", title: "Pi", lines: ["Menu"], list: ["Ví", "KYC", "Hồ sơ"], check: -1 } },
      { caption: "Đọc yêu cầu, chuẩn bị giấy tờ tuỳ thân hợp lệ của chính bạn.", captionEn: "Read the requirements and prepare your own valid ID.", screen: { kind: "phone", title: "KYC", lines: ["Giấy tờ được chấp nhận", "Ánh sáng tốt, ảnh rõ nét"], button: "Bắt đầu / Start" } },
      { caption: "Làm theo từng bước trong app: chụp giấy tờ, quay video khuôn mặt.", captionEn: "Follow the in-app steps: capture your ID and a face video.", screen: { kind: "phone", title: "KYC", lines: ["📄 Giấy tờ ✓", "🙂 Khuôn mặt…"] } },
      { caption: "Gửi và chờ kết quả trong app. Thời gian duyệt thay đổi tuỳ khu vực.", captionEn: "Submit and wait for the result in the app.", screen: { kind: "phone", title: "KYC", lines: ["Đang chờ duyệt / Pending"] } },
    ],
    note: "Factory không bao giờ nhận ảnh giấy tờ hay thông tin KYC của bạn. Chỉ làm KYC trong Pi app chính thức.",
  },
  {
    id: "domain-claim",
    icon: "🌐",
    title: "Chuẩn bị claim domain .pi",
    titleEn: "Get ready to claim your .pi domain",
    who: "Bạn (chủ domain)",
    when: "Sau khi app đã chạy Mainnet",
    steps: [
      { caption: "Đưa app lên Mainnet và để người dùng thật dùng app (cần có hoạt động thật, tự nhiên).", captionEn: "Ship on Mainnet and get real, organic usage.", screen: { kind: "phone", title: "Mainnet", lines: ["App đang chạy ✓", "Người dùng thật ↑"] } },
      { caption: "Khi Pi mở đợt claim, kết nối app với tên .pi bạn đã thắng trong mục Domain của App Studio / Portal.", captionEn: "When claiming opens, connect your app to the .pi name in the Domain section.", screen: { kind: "phone", title: "Domain", lines: ["tenapp.pi", "Kết nối với app: …"], button: "Connect app" } },
      { caption: "Giữ app hoạt động. Pi xét điều kiện trong thời hạn quy định (đến khoảng 1 năm).", captionEn: "Keep the app active while Pi reviews the conditions.", screen: { kind: "phone", title: "Domain", lines: ["Trạng thái: đang xét / under review"] } },
    ],
    note: "Hiện Pi chưa công bố ngày mở claim. Factory sẽ cập nhật hướng dẫn khi có thông tin chính thức — đừng tin bên nào hứa claim hộ có thu phí.",
  },
];

export const guideById = (id: string) => GUIDES.find((g) => g.id === id);
/** Hướng dẫn hình động gợi ý cho từng bước pipeline. */
export const GUIDE_FOR_STEP: Record<string, string[]> = {
  testnet_register: ["console-signin", "register-testnet"],
  testnet_payment: ["testnet-wallet"],
  mainnet_register: ["kyc", "console-signin"],
  domain_link: ["domain-claim"],
};
