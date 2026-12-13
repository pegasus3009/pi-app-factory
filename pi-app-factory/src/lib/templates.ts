// Thư viện mẫu app theo ngành: gợi ý ý tưởng, hệ thiết kế, tính năng dựng sẵn, cách thu Pi và quy tắc nội dung.
// Dữ liệu thuần: dùng cho trang /templates, form tạo dự án và prompt AI. Giữ nguyên id cũ (đã lưu trong dự án).
import type { DesignSelection } from "./design";

export type TemplateCategory = "commerce" | "service" | "learn" | "community" | "play" | "content" | "tools";

export const TEMPLATE_CATEGORIES: Record<TemplateCategory, { icon: string; name: string }> = {
  commerce: { icon: "🛍️", name: "Bán hàng" },
  service: { icon: "🧑‍🔧", name: "Dịch vụ" },
  learn: { icon: "🎓", name: "Học tập" },
  community: { icon: "💬", name: "Cộng đồng" },
  play: { icon: "🎮", name: "Giải trí" },
  content: { icon: "📰", name: "Nội dung" },
  tools: { icon: "🧰", name: "Tiện ích" },
};

export interface AppTemplate {
  id: string;
  icon: string;
  name: string;
  desc: string;
  category: TemplateCategory;
  ideaExample: string;
  appType: string; // skill app-type gợi ý
  design: DesignSelection;
  /** Tính năng dựng sẵn bật mặc định (id trong lib/features.ts) */
  features: string[];
  /** Các trang chính gợi ý */
  pages: string[];
  piModel: string;
  rules: string[];
  /** Đánh dấu mẫu mới để nổi bật trong gallery */
  isNew?: boolean;
}

export const TEMPLATES: AppTemplate[] = [
  // ─── Bán hàng ───
  {
    id: "shop",
    icon: "🛍️",
    name: "Cửa hàng nhỏ",
    desc: "Bán sản phẩm, giỏ hàng, thanh toán Pi",
    category: "commerce",
    ideaExample: "Cửa hàng nhỏ bán cà phê hạt rang mộc, có giỏ hàng và thanh toán bằng Pi, giao hàng nội thành.",
    appType: "ecommerce-basic",
    design: { styleId: "commerce-clean", home: "card-grid", onboarding: "none", nav: "bottom-tabs", pay: "cart" },
    features: ["router", "cart", "orders", "search-filter", "favorites", "toast"],
    pages: ["Trang chủ", "Chi tiết sản phẩm", "Giỏ hàng", "Đơn của tôi"],
    piModel: "Khách trả Pi cho từng đơn hàng (giỏ hàng → thanh toán U2A).",
    rules: ["Không bán hàng cấm, hàng giả, thuốc kê đơn, vũ khí", "Giá niêm yết bằng Pi, ghi rõ phí giao hàng", "Có chính sách đổi trả và liên hệ hỗ trợ"],
  },
  {
    id: "food-order",
    icon: "🍜",
    name: "Quán ăn gọi món",
    desc: "Thực đơn theo danh mục, gọi món, mã nhận món",
    category: "commerce",
    ideaExample: "Quán phở gia đình cho khách xem thực đơn, gọi món mang về, trả bằng Pi và nhận mã lấy món tại quầy.",
    appType: "ecommerce-basic",
    design: { styleId: "sunset-warm", home: "card-grid", onboarding: "none", nav: "bottom-tabs", pay: "cart" },
    features: ["router", "cart", "orders", "qr-receipt", "search-filter", "toast"],
    pages: ["Thực đơn", "Giỏ món", "Mã nhận món", "Thông tin quán"],
    piModel: "Khách trả Pi khi đặt món; hiển thị mã xác nhận 6 ký tự để nhận món.",
    rules: ["Ghi rõ giờ mở cửa và thời gian chuẩn bị", "Ghi chú dị ứng/thành phần chính của món", "Có chính sách huỷ đơn"],
    isNew: true,
  },
  {
    id: "handmade",
    icon: "🧶",
    name: "Đồ thủ công & quà tặng",
    desc: "Gian hàng thủ công, mã giảm giá, đánh giá",
    category: "commerce",
    ideaExample: "Gian hàng len móc thủ công: thú bông, khăn, móc khoá; có mã giảm giá dịp lễ và khách để lại đánh giá.",
    appType: "ecommerce-basic",
    design: { styleId: "candy-pop", home: "card-grid", onboarding: "welcome", nav: "bottom-tabs", pay: "cart" },
    features: ["router", "cart", "coupons", "reviews", "favorites", "share", "toast"],
    pages: ["Trang chủ", "Sản phẩm", "Giỏ hàng", "Câu chuyện thương hiệu"],
    piModel: "Bán sản phẩm bằng Pi, mã giảm giá áp dụng trước khi thanh toán.",
    rules: ["Ảnh/nội dung là sản phẩm thật của bạn", "Ghi rõ thời gian làm hàng theo đơn", "Không bán hàng nhái thương hiệu"],
    isNew: true,
  },
  {
    id: "farm",
    icon: "🌾",
    name: "Nông sản sạch",
    desc: "Nông sản theo mùa, đặt trước, nguồn gốc rõ",
    category: "commerce",
    ideaExample: "Nông trại rau hữu cơ Lâm Đồng nhận đặt trước rau củ theo mùa, giao hằng tuần, thanh toán bằng Pi.",
    appType: "ecommerce-basic",
    design: { styleId: "natural", home: "stories", onboarding: "none", nav: "bottom-tabs", pay: "cart" },
    features: ["router", "cart", "orders", "announcements", "faq", "toast"],
    pages: ["Mùa vụ", "Đặt rau", "Nhật ký nông trại", "Hỏi đáp"],
    piModel: "Đặt trước giỏ nông sản theo tuần bằng Pi.",
    rules: ["Ghi rõ nguồn gốc, ngày thu hoạch", "Không quảng cáo công dụng chữa bệnh", "Chính sách đổi khi hàng hư hỏng"],
    isNew: true,
  },

  // ─── Dịch vụ ───
  {
    id: "booking",
    icon: "📅",
    name: "Đặt lịch dịch vụ",
    desc: "Đặt hẹn, đặt cọc bằng Pi",
    category: "service",
    ideaExample: "Tiệm cắt tóc nam cho khách đặt lịch theo khung giờ, chọn thợ và đặt cọc bằng Pi.",
    appType: "booking",
    design: { styleId: "trust-business", home: "search-list", onboarding: "welcome", nav: "top-bar", pay: "pricing-cards" },
    features: ["router", "booking-slots", "qr-receipt", "orders", "toast"],
    pages: ["Dịch vụ", "Chọn giờ", "Lịch hẹn của tôi", "Liên hệ"],
    piModel: "Đặt cọc hoặc trả trước dịch vụ bằng Pi.",
    rules: ["Ghi rõ chính sách huỷ lịch và hoàn cọc", "Không thu thập dữ liệu cá nhân quá mức cần thiết"],
  },
  {
    id: "spa",
    icon: "🧖",
    name: "Spa & chăm sóc",
    desc: "Gói liệu trình, đặt giờ, thẻ hội viên",
    category: "service",
    ideaExample: "Spa thư giãn nhỏ với gói massage, chăm sóc da; khách đặt giờ, mua thẻ hội viên tháng bằng Pi.",
    appType: "booking",
    design: { styleId: "ocean-calm", home: "hero-cta", onboarding: "welcome", nav: "bottom-tabs", pay: "pass" },
    features: ["router", "booking-slots", "reviews", "faq", "qr-receipt", "toast"],
    pages: ["Trang chủ", "Liệu trình", "Đặt giờ", "Thẻ hội viên"],
    piModel: "Trả trước liệu trình hoặc mua thẻ hội viên theo tháng (gia hạn thủ công).",
    rules: ["Không cam kết hiệu quả y khoa", "Ghi rõ thời lượng, giá từng gói", "Chính sách đổi lịch rõ ràng"],
    isNew: true,
  },
  {
    id: "tutor",
    icon: "👩‍🏫",
    name: "Gia sư & tư vấn 1–1",
    desc: "Hồ sơ chuyên gia, đặt buổi, thanh toán",
    category: "service",
    ideaExample: "Gia sư toán lớp 9 nhận đặt buổi học online 60 phút, xem hồ sơ, đánh giá và trả học phí bằng Pi.",
    appType: "booking",
    design: { styleId: "edu-bright", home: "profile", onboarding: "none", nav: "single", pay: "pricing-cards" },
    features: ["booking-slots", "reviews", "faq", "contact", "toast"],
    pages: ["Hồ sơ", "Gói buổi học", "Đặt lịch", "Đánh giá"],
    piModel: "Trả theo buổi hoặc gói nhiều buổi bằng Pi.",
    rules: ["Thông tin bằng cấp/kinh nghiệm phải trung thực", "Chính sách hoàn tiền khi huỷ buổi"],
    isNew: true,
  },
  {
    id: "portfolio",
    icon: "✨",
    name: "Hồ sơ & thương hiệu",
    desc: "Trang giới thiệu, dịch vụ, liên hệ",
    category: "service",
    ideaExample: "Trang giới thiệu nhiếp ảnh gia tự do: bộ ảnh, bảng giá chụp và nhận đặt cọc bằng Pi.",
    appType: "landing-portfolio",
    design: { styleId: "luxe", home: "hero-cta", onboarding: "none", nav: "single", pay: "pricing-cards" },
    features: ["contact", "faq", "share", "pwa-install"],
    pages: ["Giới thiệu", "Tác phẩm", "Bảng giá", "Liên hệ"],
    piModel: "Đặt cọc dịch vụ hoặc mua gói bằng Pi.",
    rules: ["Chỉ dùng ảnh/nội dung bạn sở hữu", "Ghi rõ thông tin liên hệ thật"],
  },
  {
    id: "link-bio",
    icon: "🔗",
    name: "Link-in-bio nhà sáng tạo",
    desc: "Một trang gom liên kết, sản phẩm số, ủng hộ",
    category: "service",
    ideaExample: "Trang link-in-bio cho họa sĩ minh họa: liên kết mạng xã hội, bán bộ sticker số và nhận ủng hộ Pi.",
    appType: "landing-portfolio",
    design: { styleId: "neo-brutal", home: "profile", onboarding: "none", nav: "single", pay: "tip-jar" },
    features: ["tips", "unlock", "share", "dark-mode", "toast"],
    pages: ["Hồ sơ & liên kết", "Sản phẩm số", "Ủng hộ"],
    piModel: "Ủng hộ tuỳ tâm và mua sản phẩm số (mở khoá tải về) bằng Pi.",
    rules: ["Liên kết chỉ tới trang của chính bạn", "Sản phẩm số phải là tác phẩm gốc"],
    isNew: true,
  },

  // ─── Học tập ───
  {
    id: "quiz",
    icon: "🧠",
    name: "Quiz & học tập",
    desc: "Bài học, câu đố, mở khoá nội dung",
    category: "learn",
    ideaExample: "App luyện từ vựng tiếng Anh theo chủ đề với quiz hằng ngày, chuỗi ngày học và mở khoá khoá nâng cao bằng Pi.",
    appType: "quiz-game",
    design: { styleId: "edu-bright", home: "card-grid", onboarding: "steps3", nav: "bottom-tabs", pay: "unlock-sheet" },
    features: ["router", "streak", "unlock", "progress", "leaderboard", "toast"],
    pages: ["Bài học", "Quiz", "Tiến độ", "Hồ sơ"],
    piModel: "Mở khoá bài học/khoá nâng cao bằng Pi; phần cơ bản miễn phí.",
    rules: ["Không thưởng Pi theo kết quả (tránh bị coi là cá cược)", "Nội dung gốc, không sao chép giáo trình có bản quyền"],
  },
  {
    id: "flashcards",
    icon: "🗂️",
    name: "Thẻ ghi nhớ",
    desc: "Lật thẻ, lặp lại ngắt quãng, bộ thẻ nâng cao",
    category: "learn",
    ideaExample: "Ứng dụng thẻ ghi nhớ tiếng Nhật N5 với lật thẻ, ôn tập ngắt quãng và mua thêm bộ thẻ chủ đề bằng Pi.",
    appType: "quiz-game",
    design: { styleId: "mint-fresh", home: "bento", onboarding: "steps3", nav: "bottom-tabs", pay: "unlock-sheet" },
    features: ["router", "streak", "progress", "unlock", "favorites", "i18n"],
    pages: ["Hôm nay", "Bộ thẻ", "Ôn tập", "Thống kê"],
    piModel: "Bộ thẻ cơ bản miễn phí; mở khoá bộ thẻ chủ đề bằng Pi.",
    rules: ["Nội dung tự biên soạn", "Không hứa đỗ chứng chỉ"],
    isNew: true,
  },
  {
    id: "course",
    icon: "📚",
    name: "Khoá học mini",
    desc: "Chương, bài, tiến độ, mở khoá trọn khoá",
    category: "learn",
    ideaExample: "Khoá học mini 'Chụp ảnh đẹp bằng điện thoại' gồm 10 bài ngắn, bài 1–2 miễn phí, mở trọn khoá bằng Pi.",
    appType: "quiz-game",
    design: { styleId: "pi-violet", home: "timeline", onboarding: "welcome", nav: "bottom-tabs", pay: "unlock-sheet" },
    features: ["router", "progress", "unlock", "faq", "reviews", "toast"],
    pages: ["Giới thiệu khoá", "Danh sách bài", "Bài học", "Chứng nhận hoàn thành"],
    piModel: "Học thử miễn phí, mở khoá trọn khoá một lần bằng Pi.",
    rules: ["Nội dung gốc, ghi nguồn khi trích dẫn", "Chứng nhận chỉ mang tính ghi nhận, không phải văn bằng"],
    isNew: true,
  },

  // ─── Cộng đồng ───
  {
    id: "community",
    icon: "💬",
    name: "Cộng đồng & bảng tin",
    desc: "Đăng bài, bình luận, ủng hộ tác giả",
    category: "community",
    ideaExample: "Cộng đồng chia sẻ công thức nấu ăn chay, thành viên đăng bài, thả tim và ủng hộ tác giả bằng Pi.",
    appType: "donation",
    design: { styleId: "friendly-pastel", home: "feed", onboarding: "welcome", nav: "bottom-tabs", pay: "tip-jar" },
    features: ["router", "favorites", "tips", "share", "search-filter", "toast"],
    pages: ["Bảng tin", "Đăng bài", "Đã lưu", "Hồ sơ"],
    piModel: "Ủng hộ (tip) tác giả hoặc cộng đồng bằng Pi.",
    rules: ["Có kiểm duyệt nội dung và nút báo cáo vi phạm", "Cấm nội dung thù ghét, người lớn, lừa đảo"],
  },
  {
    id: "donation",
    icon: "🤝",
    name: "Ủng hộ & gây quỹ",
    desc: "Quyên góp minh bạch cho dự án",
    category: "community",
    ideaExample: "Trang gây quỹ trồng cây xanh cho trường học vùng cao, công khai mục tiêu và tiến độ, nhận ủng hộ bằng Pi.",
    appType: "donation",
    design: { styleId: "natural", home: "hero-cta", onboarding: "none", nav: "single", pay: "tip-jar" },
    features: ["tips", "progress", "announcements", "share", "faq"],
    pages: ["Câu chuyện", "Tiến độ quỹ", "Ủng hộ", "Báo cáo sử dụng"],
    piModel: "Ủng hộ một lần với số Pi tuỳ chọn.",
    rules: ["Công khai mục tiêu, người nhận và báo cáo sử dụng", "Không hứa lợi nhuận hay quà đổi Pi"],
  },
  {
    id: "club",
    icon: "🎟️",
    name: "Câu lạc bộ hội viên",
    desc: "Thẻ hội viên, đặc quyền, bảng tin nội bộ",
    category: "community",
    ideaExample: "Câu lạc bộ chạy bộ cuối tuần: thẻ hội viên tháng bằng Pi, lịch chạy nhóm, thông báo và bảng thành tích.",
    appType: "donation",
    design: { styleId: "midnight-gold", home: "bento", onboarding: "welcome", nav: "bottom-tabs", pay: "pass" },
    features: ["router", "announcements", "leaderboard", "countdown", "qr-receipt", "toast"],
    pages: ["Tổng quan", "Lịch hoạt động", "Thẻ hội viên", "Thành tích"],
    piModel: "Thẻ hội viên trả trước theo tháng/quý bằng Pi.",
    rules: ["Ghi rõ đặc quyền và thời hạn thẻ", "Không hứa lợi nhuận, không đa cấp giới thiệu"],
    isNew: true,
  },
  {
    id: "places",
    icon: "📍",
    name: "Danh bạ địa điểm",
    desc: "Nơi nhận Pi, đánh giá, lọc theo khu vực",
    category: "community",
    ideaExample: "Danh bạ quán ăn và cửa hàng nhận thanh toán Pi tại Đà Nẵng, lọc theo khu vực và đánh giá.",
    appType: "landing-portfolio",
    design: { styleId: "natural", home: "search-list", onboarding: "welcome", nav: "bottom-tabs", pay: "pricing-cards" },
    features: ["router", "search-filter", "reviews", "favorites", "share"],
    pages: ["Khám phá", "Chi tiết địa điểm", "Đã lưu", "Đăng ký cửa hàng"],
    piModel: "Cửa hàng trả phí xác minh hoặc gói nổi bật bằng Pi; người dùng tra cứu miễn phí.",
    rules: ["Có cơ chế báo cáo cửa hàng gian lận", "Không đăng thông tin cá nhân của người khác khi chưa đồng ý"],
  },

  // ─── Giải trí ───
  {
    id: "collection",
    icon: "🎴",
    name: "Bộ sưu tập thẻ",
    desc: "Sưu tầm, mở hộp có công bố tỉ lệ",
    category: "play",
    ideaExample: "Game sưu tầm thẻ thần thú phương Đông, mở hộp thẻ có công bố tỉ lệ, ghép và nâng cấp thẻ.",
    appType: "quiz-game",
    design: { styleId: "playful-game", home: "game-lobby", onboarding: "steps3", nav: "bottom-tabs", pay: "unlock-sheet" },
    features: ["router", "favorites", "leaderboard", "streak", "toast"],
    pages: ["Sảnh", "Bộ sưu tập", "Cửa hàng", "Tỉ lệ & quy định"],
    piModel: "Mua hộp thẻ/vật phẩm trang trí bằng Pi (không đổi ngược ra Pi).",
    rules: ["Công bố tỉ lệ rơi từng độ hiếm", "Bảo hiểm: sau N hộp chắc chắn ra thẻ hiếm", "Không cho đổi thẻ/vật phẩm ra Pi", "Giới hạn chi tiêu mỗi ngày, gắn nhãn độ tuổi"],
  },
  {
    id: "puzzle",
    icon: "🧩",
    name: "Game giải đố hằng ngày",
    desc: "Một câu đố mỗi ngày, chuỗi ngày, gợi ý",
    category: "play",
    ideaExample: "Game đoán chữ tiếng Việt mỗi ngày một từ, có chuỗi ngày chơi, chia sẻ kết quả và mua gói gợi ý bằng Pi.",
    appType: "quiz-game",
    design: { styleId: "dark-neon", home: "game-lobby", onboarding: "steps3", nav: "top-bar", pay: "unlock-sheet" },
    features: ["streak", "share", "leaderboard", "unlock", "dark-mode", "toast"],
    pages: ["Câu đố hôm nay", "Thống kê", "Cách chơi"],
    piModel: "Chơi miễn phí; mua gói gợi ý hoặc giao diện trang trí bằng Pi.",
    rules: ["Không thưởng Pi theo kết quả", "Không bán lợi thế xếp hạng"],
    isNew: true,
  },
  {
    id: "events",
    icon: "🎫",
    name: "Sự kiện & vé",
    desc: "Lịch sự kiện, đếm ngược, vé có mã",
    category: "play",
    ideaExample: "Trang sự kiện đêm nhạc acoustic cuối tháng: lịch trình, đếm ngược, mua vé bằng Pi và nhận mã vé.",
    appType: "booking",
    design: { styleId: "sunset-warm", home: "timeline", onboarding: "none", nav: "single", pay: "pricing-cards" },
    features: ["countdown", "qr-receipt", "orders", "faq", "share", "toast"],
    pages: ["Sự kiện", "Lịch trình", "Mua vé", "Vé của tôi"],
    piModel: "Mua vé (thường/VIP) bằng Pi, nhận mã vé để check-in.",
    rules: ["Ghi rõ thời gian, địa điểm, chính sách hoàn vé", "Giới hạn số vé mỗi người"],
    isNew: true,
  },

  // ─── Nội dung ───
  {
    id: "blog",
    icon: "✍️",
    name: "Blog & bản tin",
    desc: "Bài viết, chuyên mục, bài premium",
    category: "content",
    ideaExample: "Blog du lịch bụi Đông Nam Á với bài viết theo chuyên mục, bài hướng dẫn chi tiết mở khoá bằng Pi.",
    appType: "landing-portfolio",
    design: { styleId: "minimal-light", home: "feed", onboarding: "none", nav: "top-bar", pay: "unlock-sheet" },
    features: ["router", "search-filter", "unlock", "favorites", "share", "dark-mode"],
    pages: ["Bài mới", "Chuyên mục", "Bài viết", "Đã lưu"],
    piModel: "Đọc miễn phí; mở khoá bài chuyên sâu hoặc ủng hộ tác giả bằng Pi.",
    rules: ["Nội dung gốc, ghi nguồn ảnh/trích dẫn", "Không đăng tin giả, nội dung gây hại"],
    isNew: true,
  },
  {
    id: "recipes",
    icon: "🥗",
    name: "Sổ tay công thức",
    desc: "Công thức, nguyên liệu, danh sách đi chợ",
    category: "content",
    ideaExample: "Sổ tay công thức món Việt healthy: lọc theo nguyên liệu, lưu yêu thích, mở khoá thực đơn 7 ngày bằng Pi.",
    appType: "landing-portfolio",
    design: { styleId: "friendly-pastel", home: "stories", onboarding: "none", nav: "bottom-tabs", pay: "unlock-sheet" },
    features: ["router", "search-filter", "favorites", "unlock", "share", "toast"],
    pages: ["Khám phá", "Công thức", "Đi chợ", "Yêu thích"],
    piModel: "Công thức cơ bản miễn phí; mở khoá thực đơn theo tuần bằng Pi.",
    rules: ["Không đưa lời khuyên y tế/dinh dưỡng điều trị", "Ghi rõ nguyên liệu dễ gây dị ứng"],
    isNew: true,
  },

  // ─── Tiện ích ───
  {
    id: "habit",
    icon: "✅",
    name: "Theo dõi thói quen",
    desc: "Mục tiêu ngày, chuỗi, thống kê",
    category: "tools",
    ideaExample: "App theo dõi thói quen uống nước, đọc sách, tập thể dục; chuỗi ngày, biểu đồ tuần và mở giao diện premium bằng Pi.",
    appType: "quiz-game",
    design: { styleId: "mint-fresh", home: "dashboard", onboarding: "steps3", nav: "bottom-tabs", pay: "unlock-sheet" },
    features: ["router", "streak", "progress", "dark-mode", "i18n", "toast"],
    pages: ["Hôm nay", "Thói quen", "Thống kê", "Cài đặt"],
    piModel: "Miễn phí 3 thói quen; mở khoá không giới hạn và giao diện premium bằng Pi.",
    rules: ["Dữ liệu chỉ lưu trên máy người dùng", "Không đưa lời khuyên y tế"],
    isNew: true,
  },
  {
    id: "expense",
    icon: "💰",
    name: "Sổ chi tiêu",
    desc: "Ghi thu chi, danh mục, biểu đồ tháng",
    category: "tools",
    ideaExample: "Sổ chi tiêu cá nhân ghi nhanh thu chi theo danh mục, biểu đồ tháng, xuất báo cáo; mở tính năng nâng cao bằng Pi.",
    appType: "quiz-game",
    design: { styleId: "dark-neon", home: "dashboard", onboarding: "welcome", nav: "bottom-tabs", pay: "unlock-sheet" },
    features: ["router", "progress", "search-filter", "dark-mode", "toast"],
    pages: ["Tổng quan", "Thêm giao dịch", "Báo cáo", "Cài đặt"],
    piModel: "Bản cơ bản miễn phí; mở khoá báo cáo nâng cao bằng Pi.",
    rules: ["Không tư vấn đầu tư, không hứa lợi nhuận", "Không quy đổi Pi ra tiền pháp định", "Dữ liệu chỉ lưu trên máy"],
    isNew: true,
  },
  {
    id: "waitlist",
    icon: "🚀",
    name: "Trang ra mắt sản phẩm",
    desc: "Landing, đếm ngược, đặt trước, FAQ",
    category: "tools",
    ideaExample: "Trang ra mắt bình giữ nhiệt in tên riêng: giới thiệu, đếm ngược ngày mở bán, đặt trước bằng Pi.",
    appType: "landing-portfolio",
    design: { styleId: "pi-violet", home: "hero-cta", onboarding: "none", nav: "single", pay: "pricing-cards" },
    features: ["countdown", "faq", "share", "contact", "pwa-install"],
    pages: ["Giới thiệu", "Tính năng", "Đặt trước", "Hỏi đáp"],
    piModel: "Đặt trước sản phẩm bằng Pi (hoàn lại nếu huỷ trước ngày giao).",
    rules: ["Ghi rõ ngày giao dự kiến và chính sách hoàn tiền", "Không hứa lợi nhuận/giá trị tăng"],
    isNew: true,
  },
];

export const templateById = (id?: string) => TEMPLATES.find((t) => t.id === id);

/** Tìm mẫu theo từ khoá (tên, mô tả, ý tưởng), không phân biệt dấu. */
export function searchTemplates(q: string, category?: TemplateCategory | "") {
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").toLowerCase();
  const words = norm(q).split(/\s+/).filter(Boolean);
  return TEMPLATES.filter((t) => {
    if (category && t.category !== category) return false;
    const hay = norm(`${t.name} ${t.desc} ${t.ideaExample} ${t.pages.join(" ")}`);
    return words.every((w) => hay.includes(w));
  });
}

/** Đoạn bổ sung vào prompt phân tích / thiết kế khi dự án tạo từ mẫu. */
export function templatePrompt(id?: string) {
  const t = templateById(id);
  if (!t) return "";
  return `Mẫu app người dùng chọn: «${t.name}» — ${t.desc}.
Loại app (app-type) ưu tiên: ${t.appType}.
Các trang chính gợi ý: ${t.pages.join(", ")}.
Cách thu Pi gợi ý: ${t.piModel}
Quy tắc nội dung bắt buộc của mẫu: ${t.rules.join("; ")}.`;
}
