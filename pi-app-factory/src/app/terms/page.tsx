import type { Metadata } from "next";
import Legal, { type Section } from "@/components/Legal";

export const metadata: Metadata = { title: "Điều khoản sử dụng — Pi App Factory" };

const CONTACT = "kienphuc82@gmail.com";

const vi: Section[] = [
  { h: "1. Chấp nhận điều khoản", p: ["Khi đăng nhập hoặc sử dụng Pi App Factory (topfine.io, studio.topfine.io), bạn đồng ý với các điều khoản này và Chính sách quyền riêng tư. Nếu không đồng ý, vui lòng không sử dụng dịch vụ."] },
  { h: "2. Dịch vụ", p: ["Factory dùng AI để giúp bạn lên ý tưởng, tạo nội dung, sinh mã nguồn và hướng dẫn đưa Pi App từ Testnet lên Mainnet. Factory là công cụ độc lập, không phải sản phẩm chính thức và không được Pi Network bảo trợ. Các bước trên Pi Developer Portal (KYC, ví, xác minh domain, claim domain .pi) do chính bạn thực hiện."] },
  { h: "3. Tài khoản", p: ["Bạn đăng nhập bằng tài khoản Pi và chịu trách nhiệm cho mọi hoạt động dưới tài khoản của mình. Không bao giờ chia sẻ passphrase ví với bất kỳ ai, kể cả chúng tôi."] },
  {
    h: "4. Credit và thanh toán Pi",
    p: [
      [
        "Credit dùng để chi trả cho AI hệ thống; giá quy đổi hiển thị trong phần Cài đặt.",
        "Trên Testnet, thanh toán dùng Test-π và không có giá trị tiền tệ.",
        "Thanh toán Pi đã hoàn tất trên blockchain không thể đảo ngược. Credit không hoàn lại, trừ khi lỗi hệ thống khiến bạn bị trừ Pi mà không nhận được credit — khi đó liên hệ chúng tôi để được xử lý.",
        "Credit không có giá trị ngoài Factory và không thể đổi lại thành Pi.",
      ],
    ],
  },
  { h: "5. Nội dung và quyền sở hữu", p: ["Bạn giữ quyền đối với ý tưởng, nội dung bạn cung cấp và app được tạo cho bạn, trong phạm vi pháp luật cho phép. Bạn cho phép chúng tôi lưu trữ và xử lý nội dung đó để vận hành dịch vụ. Nội dung do AI tạo có thể sai sót hoặc trùng ý với nội dung khác; bạn có trách nhiệm kiểm tra trước khi phát hành."] },
  {
    h: "6. Hành vi bị cấm",
    p: [
      [
        "Tạo app cờ bạc, cá cược, lừa đảo, đa cấp, hứa hẹn lợi nhuận đầu tư, hoặc mạo danh Pi Network hay tổ chức khác.",
        "Thu thập passphrase, mật khẩu, thông tin thanh toán của người khác.",
        "Vi phạm bản quyền, nhãn hiệu hoặc quyền riêng tư của người khác.",
        "Nội dung bất hợp pháp, bạo lực, khiêu dâm, thù ghét, hoặc gây hại cho trẻ em.",
        "Tấn công, dò quét, làm quá tải hoặc lạm dụng hệ thống.",
        "Vi phạm Điều khoản dành cho nhà phát triển của Pi Network.",
      ],
      "Chúng tôi có thể tạm ngưng hoặc xóa tài khoản và app vi phạm.",
    ],
  },
  { h: "7. Khóa API của bạn", p: ["Nếu bạn dùng khóa API của nhà cung cấp AI khác, bạn chịu trách nhiệm về chi phí và việc tuân thủ điều khoản của nhà cung cấp đó."] },
  { h: "8. Miễn trừ trách nhiệm", p: ["Dịch vụ được cung cấp \"nguyên trạng\". Chúng tôi không bảo đảm dịch vụ luôn liên tục, không lỗi, hay app được tạo sẽ được Pi Network duyệt hoặc niêm yết. Trong phạm vi pháp luật cho phép, chúng tôi không chịu trách nhiệm cho thiệt hại gián tiếp, mất dữ liệu hoặc mất Pi phát sinh từ việc sử dụng dịch vụ. Factory không đưa ra lời khuyên đầu tư hay tài chính."] },
  { h: "9. Thay đổi và chấm dứt", p: ["Chúng tôi có thể thay đổi, tạm ngưng dịch vụ hoặc cập nhật điều khoản; ngày cập nhật ghi ở đầu trang. Bạn có thể ngừng sử dụng và yêu cầu xóa tài khoản bất cứ lúc nào."] },
  { h: "10. Luật áp dụng", p: ["Điều khoản này được điều chỉnh bởi pháp luật Việt Nam."] },
  { h: "11. Liên hệ", p: ["Email: " + CONTACT] },
];

const en: Section[] = [
  { h: "1. Acceptance", p: ["By signing in to or using Pi App Factory (topfine.io, studio.topfine.io), you agree to these terms and the Privacy Policy. If you do not agree, please do not use the service."] },
  { h: "2. The service", p: ["Factory uses AI to help you shape ideas, write content, generate code and guide your Pi App from Testnet to Mainnet. Factory is an independent tool, not an official product of, nor endorsed by, Pi Network. Steps on the Pi Developer Portal (KYC, wallets, domain verification, claiming .pi domains) are performed by you."] },
  { h: "3. Accounts", p: ["You sign in with your Pi account and are responsible for all activity under it. Never share your wallet passphrase with anyone, including us."] },
  {
    h: "4. Credits and Pi payments",
    p: [
      [
        "Credits pay for the system AI; the conversion rate is shown in Settings.",
        "On Testnet, payments use Test-π, which has no monetary value.",
        "Pi payments completed on the blockchain cannot be reversed. Credits are non-refundable, except where a system error charged your Pi without crediting your account — contact us to resolve it.",
        "Credits have no value outside Factory and cannot be exchanged back into Pi.",
      ],
    ],
  },
  { h: "5. Content and ownership", p: ["You retain your rights to the ideas and content you provide and to the apps generated for you, to the extent permitted by law. You allow us to store and process that content to operate the service. AI-generated content may contain errors or resemble other content; you are responsible for reviewing it before publishing."] },
  {
    h: "6. Prohibited conduct",
    p: [
      [
        "Building gambling, betting, scam or pyramid apps, promising investment returns, or impersonating Pi Network or any other organization.",
        "Collecting other people's passphrases, passwords or payment details.",
        "Infringing copyright, trademarks or privacy of others.",
        "Illegal, violent, sexual or hateful content, or content that harms children.",
        "Attacking, scanning, overloading or abusing the system.",
        "Violating the Pi Network Developer Terms.",
      ],
      "We may suspend or remove violating accounts and apps.",
    ],
  },
  { h: "7. Your API keys", p: ["If you use your own AI provider key, you are responsible for its costs and for complying with that provider's terms."] },
  { h: "8. Disclaimer", p: ["The service is provided \"as is\". We do not guarantee uninterrupted or error-free operation, or that generated apps will be approved or listed by Pi Network. To the extent permitted by law, we are not liable for indirect damages, data loss or loss of Pi arising from use of the service. Factory does not provide investment or financial advice."] },
  { h: "9. Changes and termination", p: ["We may change or suspend the service or update these terms; the date at the top shows the latest version. You may stop using the service and request account deletion at any time."] },
  { h: "10. Governing law", p: ["These terms are governed by the laws of Vietnam."] },
  { h: "11. Contact", p: ["Email: " + CONTACT] },
];

export default function Terms() {
  return <Legal title="Điều khoản sử dụng" titleEn="Terms of Service" updated="08/12/2026" vi={vi} en={en} />;
}
