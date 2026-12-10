// Thư viện mẫu app theo ngành: gợi ý ý tưởng, hệ thiết kế, cách thu Pi và quy tắc nội dung.
import type { DesignSelection } from "./design";

export interface AppTemplate {
  id: string;
  icon: string;
  name: string;
  desc: string;
  ideaExample: string;
  appType: string; // skill app-type gợi ý
  design: DesignSelection;
  piModel: string;
  rules: string[];
}

export const TEMPLATES: AppTemplate[] = [
  {
    id: "shop",
    icon: "🛍️",
    name: "Cửa hàng nhỏ",
    desc: "Bán sản phẩm, giỏ hàng, thanh toán Pi",
    ideaExample: "Cửa hàng nhỏ bán cà phê hạt rang mộc, có giỏ hàng và thanh toán bằng Pi, giao hàng nội thành.",
    appType: "ecommerce-basic",
    design: { styleId: "commerce-clean", home: "card-grid", onboarding: "none", nav: "bottom-tabs", pay: "cart" },
    piModel: "Khách trả Pi cho từng đơn hàng (giỏ hàng → thanh toán U2A).",
    rules: ["Không bán hàng cấm, hàng giả, thuốc kê đơn, vũ khí", "Giá niêm yết bằng Pi, ghi rõ phí giao hàng", "Có chính sách đổi trả và liên hệ hỗ trợ"],
  },
  {
    id: "booking",
    icon: "📅",
    name: "Đặt lịch dịch vụ",
    desc: "Đặt hẹn, đặt cọc bằng Pi",
    ideaExample: "Tiệm cắt tóc nam cho khách đặt lịch theo khung giờ, chọn thợ và đặt cọc bằng Pi.",
    appType: "booking",
    design: { styleId: "trust-business", home: "search-list", onboarding: "welcome", nav: "top-bar", pay: "pricing-cards" },
    piModel: "Đặt cọc hoặc trả trước dịch vụ bằng Pi.",
    rules: ["Ghi rõ chính sách huỷ lịch và hoàn cọc", "Không thu thập dữ liệu cá nhân quá mức cần thiết"],
  },
  {
    id: "quiz",
    icon: "🧠",
    name: "Quiz & học tập",
    desc: "Bài học, câu đố, mở khoá nội dung",
    ideaExample: "App luyện từ vựng tiếng Anh theo chủ đề với quiz hằng ngày, chuỗi ngày học và mở khoá khoá nâng cao bằng Pi.",
    appType: "quiz-game",
    design: { styleId: "edu-bright", home: "card-grid", onboarding: "steps3", nav: "bottom-tabs", pay: "unlock-sheet" },
    piModel: "Mở khoá bài học/khoá nâng cao bằng Pi; phần cơ bản miễn phí.",
    rules: ["Không thưởng Pi theo kết quả (tránh bị coi là cá cược)", "Nội dung gốc, không sao chép giáo trình có bản quyền"],
  },
  {
    id: "community",
    icon: "💬",
    name: "Cộng đồng & bảng tin",
    desc: "Đăng bài, bình luận, ủng hộ tác giả",
    ideaExample: "Cộng đồng chia sẻ công thức nấu ăn chay, thành viên đăng bài, thả tim và ủng hộ tác giả bằng Pi.",
    appType: "donation",
    design: { styleId: "friendly-pastel", home: "feed", onboarding: "welcome", nav: "bottom-tabs", pay: "tip-jar" },
    piModel: "Ủng hộ (tip) tác giả hoặc cộng đồng bằng Pi.",
    rules: ["Có kiểm duyệt nội dung và nút báo cáo vi phạm", "Cấm nội dung thù ghét, người lớn, lừa đảo"],
  },
  {
    id: "collection",
    icon: "🎴",
    name: "Bộ sưu tập thẻ",
    desc: "Sưu tầm, mở hộp có công bố tỉ lệ",
    ideaExample: "Game sưu tầm thẻ thần thú phương Đông, mở hộp thẻ có công bố tỉ lệ, ghép và nâng cấp thẻ.",
    appType: "quiz-game",
    design: { styleId: "playful-game", home: "game-lobby", onboarding: "steps3", nav: "bottom-tabs", pay: "unlock-sheet" },
    piModel: "Mua hộp thẻ/vật phẩm trang trí bằng Pi (không đổi ngược ra Pi).",
    rules: ["Công bố tỉ lệ rơi từng độ hiếm", "Bảo hiểm: sau N hộp chắc chắn ra thẻ hiếm", "Không cho đổi thẻ/vật phẩm ra Pi", "Giới hạn chi tiêu mỗi ngày, gắn nhãn độ tuổi"],
  },
  {
    id: "donation",
    icon: "🤝",
    name: "Ủng hộ & gây quỹ",
    desc: "Quyên góp minh bạch cho dự án",
    ideaExample: "Trang gây quỹ trồng cây xanh cho trường học vùng cao, công khai mục tiêu và tiến độ, nhận ủng hộ bằng Pi.",
    appType: "donation",
    design: { styleId: "natural", home: "hero-cta", onboarding: "none", nav: "single", pay: "tip-jar" },
    piModel: "Ủng hộ một lần với số Pi tuỳ chọn.",
    rules: ["Công khai mục tiêu, người nhận và báo cáo sử dụng", "Không hứa lợi nhuận hay quà đổi Pi"],
  },
  {
    id: "portfolio",
    icon: "✨",
    name: "Hồ sơ & thương hiệu",
    desc: "Trang giới thiệu, dịch vụ, liên hệ",
    ideaExample: "Trang giới thiệu nhiếp ảnh gia tự do: bộ ảnh, bảng giá chụp và nhận đặt cọc bằng Pi.",
    appType: "landing-portfolio",
    design: { styleId: "luxe", home: "hero-cta", onboarding: "none", nav: "single", pay: "pricing-cards" },
    piModel: "Đặt cọc dịch vụ hoặc mua gói bằng Pi.",
    rules: ["Chỉ dùng ảnh/nội dung bạn sở hữu", "Ghi rõ thông tin liên hệ thật"],
  },
  {
    id: "places",
    icon: "📍",
    name: "Danh bạ địa điểm",
    desc: "Nơi nhận Pi, đánh giá, lọc theo khu vực",
    ideaExample: "Danh bạ quán ăn và cửa hàng nhận thanh toán Pi tại Đà Nẵng, lọc theo khu vực và đánh giá.",
    appType: "landing-portfolio",
    design: { styleId: "natural", home: "search-list", onboarding: "welcome", nav: "bottom-tabs", pay: "pricing-cards" },
    piModel: "Cửa hàng trả phí xác minh hoặc gói nổi bật bằng Pi; người dùng tra cứu miễn phí.",
    rules: ["Có cơ chế báo cáo cửa hàng gian lận", "Không đăng thông tin cá nhân của người khác khi chưa đồng ý"],
  },
];

export const templateById = (id?: string) => TEMPLATES.find((t) => t.id === id);

/** Đoạn bổ sung vào prompt phân tích / thiết kế khi dự án tạo từ mẫu. */
export function templatePrompt(id?: string) {
  const t = templateById(id);
  if (!t) return "";
  return `Mẫu app người dùng chọn: «${t.name}» — ${t.desc}.
Loại app (app-type) ưu tiên: ${t.appType}.
Cách thu Pi gợi ý: ${t.piModel}
Quy tắc nội dung bắt buộc của mẫu: ${t.rules.join("; ")}.`;
}
