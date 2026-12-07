import type { Metadata } from "next";
import Legal, { type Section } from "@/components/Legal";

export const metadata: Metadata = { title: "Chính sách quyền riêng tư — Pi App Factory" };

const CONTACT = "kienphuc82@gmail.com";

const vi: Section[] = [
  { h: "1. Giới thiệu", p: ["Pi App Factory (\"chúng tôi\", \"Factory\") là công cụ độc lập giúp người dùng tạo Pi App bằng AI, vận hành tại topfine.io và studio.topfine.io. Factory không phải sản phẩm chính thức của Pi Network. Chính sách này mô tả dữ liệu chúng tôi thu thập, lý do và cách bạn kiểm soát dữ liệu của mình."] },
  {
    h: "2. Dữ liệu chúng tôi thu thập",
    p: [
      [
        "Thông tin tài khoản Pi: mã định danh người dùng (uid) và tên người dùng Pi, nhận được khi bạn đăng nhập bằng Pi qua Pi SDK và được xác minh với máy chủ Pi Network.",
        "Nội dung dự án: ý tưởng, domain .pi, nội dung trao đổi với AI, mã nguồn và tài liệu do AI tạo ra cho các app của bạn.",
        "Khóa API của riêng bạn (nếu bạn tự cung cấp): được mã hóa trước khi lưu và chỉ dùng để gọi dịch vụ AI theo yêu cầu của bạn.",
        "Giao dịch Pi: mã thanh toán, số Pi, mã giao dịch blockchain và trạng thái, để cộng credit và đối soát.",
        "Cookie phiên đăng nhập (httpOnly) để duy trì đăng nhập; chúng tôi không dùng cookie quảng cáo hay theo dõi.",
        "Nhật ký kỹ thuật cơ bản (thời gian, lỗi) để vận hành và bảo mật dịch vụ.",
      ],
      "Chúng tôi KHÔNG BAO GIỜ yêu cầu, thu thập hay lưu cụm mật khẩu (passphrase) ví Pi, khóa riêng tư hay mật khẩu tài khoản Pi của bạn.",
    ],
  },
  {
    h: "3. Mục đích sử dụng",
    p: [["Cung cấp tính năng tạo, lưu và triển khai app.", "Xử lý thanh toán Pi và quản lý credit.", "Gửi yêu cầu của bạn tới nhà cung cấp AI để sinh nội dung.", "Bảo mật, chống gian lận và khắc phục sự cố."], "Chúng tôi không bán dữ liệu cá nhân của bạn."],
  },
  {
    h: "4. Chia sẻ với bên thứ ba",
    p: [
      [
        "Pi Network: để xác minh đăng nhập và xử lý thanh toán.",
        "Nhà cung cấp AI (ví dụ Anthropic, hoặc dịch vụ bạn tự chọn khi dùng khóa riêng): nội dung yêu cầu được gửi đi để tạo kết quả.",
        "Hạ tầng: máy chủ VPS (Hostinger) và Cloudflare (DNS, chuyển tiếp lưu lượng).",
        "Cơ quan có thẩm quyền khi pháp luật yêu cầu.",
      ],
    ],
  },
  { h: "5. Lưu trữ và bảo mật", p: ["Dữ liệu lưu trên máy chủ của chúng tôi, kết nối được mã hóa HTTPS; khóa API được mã hóa khi lưu. Chúng tôi giữ dữ liệu trong thời gian tài khoản còn hoạt động hoặc theo yêu cầu pháp luật. Không có hệ thống nào an toàn tuyệt đối; chúng tôi áp dụng biện pháp hợp lý để bảo vệ dữ liệu."] },
  { h: "6. Quyền của bạn", p: ["Bạn có thể yêu cầu xem, sửa hoặc xóa dữ liệu và tài khoản của mình, hoặc xóa khóa API đã lưu trong phần Cài đặt. Gửi yêu cầu tới " + CONTACT + ". Giao dịch đã ghi trên blockchain Pi không thể xóa."] },
  { h: "7. Trẻ em", p: ["Dịch vụ không dành cho người dưới độ tuổi mà Pi Network cho phép sử dụng tài khoản."] },
  { h: "8. Thay đổi chính sách", p: ["Chúng tôi có thể cập nhật chính sách này; ngày cập nhật ghi ở đầu trang. Tiếp tục sử dụng sau khi cập nhật nghĩa là bạn đồng ý với bản mới."] },
  { h: "9. Liên hệ", p: ["Email: " + CONTACT] },
];

const en: Section[] = [
  { h: "1. Introduction", p: ["Pi App Factory (\"we\", \"Factory\") is an independent tool that helps users build Pi Apps with AI, operated at topfine.io and studio.topfine.io. Factory is not an official Pi Network product. This policy explains what data we collect, why, and how you control it."] },
  {
    h: "2. Data we collect",
    p: [
      [
        "Pi account information: your Pi user ID (uid) and username, received when you sign in with Pi via the Pi SDK and verified with Pi Network servers.",
        "Project content: ideas, .pi domains, conversations with the AI, and code and documents generated for your apps.",
        "Your own API keys (if you provide them): encrypted before storage and used only to call AI services at your request.",
        "Pi transactions: payment ID, amount, blockchain transaction ID and status, used to credit your account and reconcile payments.",
        "A session cookie (httpOnly) to keep you signed in; we do not use advertising or tracking cookies.",
        "Basic technical logs (timestamps, errors) to operate and secure the service.",
      ],
      "We NEVER ask for, collect or store your Pi wallet passphrase, private keys or Pi account password.",
    ],
  },
  { h: "3. How we use data", p: [["To create, store and deploy your apps.", "To process Pi payments and manage credits.", "To send your requests to AI providers to generate content.", "For security, fraud prevention and troubleshooting."], "We do not sell your personal data."] },
  {
    h: "4. Sharing with third parties",
    p: [["Pi Network: to verify sign-in and process payments.", "AI providers (e.g. Anthropic, or a service you choose with your own key): request content is sent to generate results.", "Infrastructure: our VPS host (Hostinger) and Cloudflare (DNS, traffic proxy).", "Authorities, when required by law."]],
  },
  { h: "5. Storage and security", p: ["Data is stored on our servers, connections use HTTPS, and API keys are encrypted at rest. We keep data while your account is active or as required by law. No system is perfectly secure; we take reasonable measures to protect your data."] },
  { h: "6. Your rights", p: ["You may request access to, correction of, or deletion of your data and account, or remove stored API keys in Settings. Send requests to " + CONTACT + ". Transactions recorded on the Pi blockchain cannot be deleted."] },
  { h: "7. Children", p: ["The service is not intended for anyone below the age Pi Network permits to hold an account."] },
  { h: "8. Changes", p: ["We may update this policy; the date at the top shows the latest version. Continued use after an update means you accept it."] },
  { h: "9. Contact", p: ["Email: " + CONTACT] },
];

export default function Privacy() {
  return <Legal title="Chính sách quyền riêng tư" titleEn="Privacy Policy" updated="08/12/2026" vi={vi} en={en} />;
}
