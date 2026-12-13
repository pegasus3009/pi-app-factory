// Feature Kit: thư viện tính năng dựng sẵn cho app sinh ra.
// Mỗi tính năng = mô tả cho người dùng + đặc tả ngắn cho AI, dựa trên helper `PiKit` có sẵn trong runtime
// (public/pi-runtime.js) để app sinh ra gọn, ít lỗi và đồng nhất. Dữ liệu thuần, dùng chung client/server.

export type FeatureGroup = "core" | "commerce" | "engage" | "content" | "utility";

export interface AppFeature {
  id: string;
  icon: string;
  name: string;
  desc: string;
  group: FeatureGroup;
  /** Đặc tả cho AI: cách làm, dùng helper PiKit nào. */
  spec: string;
}

export const FEATURE_GROUPS: Record<FeatureGroup, string> = {
  core: "Nền tảng",
  commerce: "Bán hàng & thanh toán",
  engage: "Giữ chân người dùng",
  content: "Nội dung",
  utility: "Tiện ích",
};

export const FEATURES: AppFeature[] = [
  // — Nền tảng —
  { id: "router", icon: "🧭", name: "Điều hướng nhiều trang", desc: "Hash routing mượt, nút quay lại hoạt động", group: "core",
    spec: "Mỗi trang là <section data-page=\"id\">; gọi PiKit.router.start(\"home\") để chỉ hiện trang theo location.hash; liên kết dùng href=\"#/id\"; lắng nghe sự kiện \"pikit:page\" để cập nhật tab đang chọn." },
  { id: "dark-mode", icon: "🌓", name: "Chế độ tối", desc: "Bật/tắt sáng–tối, nhớ lựa chọn", group: "core",
    spec: "Khai báo biến màu tối trong [data-theme=dark]{…}; nút chuyển gọi PiKit.theme.toggle(); khởi tạo bằng PiKit.theme.init() (tôn trọng prefers-color-scheme)." },
  { id: "i18n", icon: "🌐", name: "Song ngữ Việt–Anh", desc: "Chuyển ngôn ngữ tức thì", group: "core",
    spec: "PiKit.i18n.init({vi:{…},en:{…}}); gắn data-i18n=\"key\" lên phần tử văn bản; nút đổi ngôn ngữ gọi PiKit.i18n.set(\"en\"|\"vi\"); trong JS dùng PiKit.t(\"key\")." },
  { id: "toast", icon: "🔔", name: "Thông báo nhanh", desc: "Toast thành công/lỗi thân thiện", group: "core",
    spec: "Mọi phản hồi hành động (đã lưu, đã thanh toán, lỗi) hiển thị bằng PiKit.toast(\"…\", \"ok\"|\"err\"|\"info\"); không dùng alert()." },
  { id: "pwa-install", icon: "📲", name: "Thêm vào màn hình chính", desc: "Biểu tượng & màu theme chuẩn PWA", group: "core",
    spec: "Thêm <meta name=\"theme-color\"> theo --c-primary, <link rel=\"icon\"> bằng SVG data-URI emoji; không đăng ký service worker." },

  // — Bán hàng & thanh toán —
  { id: "cart", icon: "🛒", name: "Giỏ hàng", desc: "Thêm/bớt món, tổng Pi, thanh toán 1 lần", group: "commerce",
    spec: "Dùng PiKit.cart (add(item), setQty(id,n), remove(id), items(), total(), clear()); huy hiệu số lượng trên tab giỏ; nút thanh toán gọi PiApp.pay({amount: PiKit.cart.total(), memo, metadata:{items}}) rồi PiKit.cart.clear() và lưu đơn vào lịch sử." },
  { id: "orders", icon: "🧾", name: "Lịch sử đơn & biên nhận", desc: "Danh sách giao dịch, mã txid", group: "commerce",
    spec: "Sau mỗi PiApp.pay thành công, PiKit.store.push(\"orders\", {id, items, amount, txid, at}); trang «Đơn của tôi» liệt kê mới nhất trước, hiện txid rút gọn và nút sao chép (PiKit.copy)." },
  { id: "tips", icon: "💝", name: "Ủng hộ nhanh", desc: "Chọn 0.1/0.5/1 π hoặc tự nhập", group: "commerce",
    spec: "Chip số Pi chọn nhanh + ô nhập số (min 0.01, max 100) + lời nhắn ≤ 100 ký tự đưa vào memo; cảm ơn bằng toast + hiệu ứng nhẹ." },
  { id: "unlock", icon: "🔓", name: "Mở khoá nội dung", desc: "Trả Pi một lần để mở phần nâng cao", group: "commerce",
    spec: "Danh sách id đã mở lưu bằng PiKit.store (\"unlocked\"); nội dung khoá hiển thị ổ khoá + giá; bấm mở bottom sheet xác nhận rồi PiApp.pay; thành công thì mở ngay." },
  { id: "coupons", icon: "🏷️", name: "Mã giảm giá", desc: "Nhập mã, giảm % hoặc số Pi cố định", group: "commerce",
    spec: "Bảng mã tĩnh trong JS ({CODE:{type:'pct'|'fixed', value}}); áp dụng vào tổng giỏ trước khi thanh toán; hiện dòng giảm giá rõ ràng; không cho tổng < 0.01 π." },

  // — Giữ chân người dùng —
  { id: "favorites", icon: "❤️", name: "Yêu thích", desc: "Lưu mục ưa thích, xem lại nhanh", group: "engage",
    spec: "Nút tim trên mỗi mục gọi PiKit.fav.toggle(id) (trả về true/false); tab «Yêu thích» lọc theo PiKit.fav.has(id); có trạng thái rỗng." },
  { id: "streak", icon: "🔥", name: "Chuỗi ngày & huy hiệu", desc: "Đếm ngày hoạt động liên tiếp", group: "engage",
    spec: "Gọi PiKit.streak.hit() khi người dùng hoàn thành hoạt động trong ngày; hiển thị PiKit.streak.get().count kèm huy hiệu mốc 3/7/30 ngày. Không thưởng Pi." },
  { id: "leaderboard", icon: "🏆", name: "Bảng xếp hạng (cục bộ)", desc: "Điểm cao nhất của bạn & bạn bè giả lập", group: "engage",
    spec: "Lưu điểm cao bằng PiKit.store; bảng xếp hạng ghi rõ «trên máy này»; không trao thưởng Pi theo thứ hạng." },
  { id: "reviews", icon: "⭐", name: "Đánh giá & nhận xét", desc: "Chấm sao 1–5 và bình luận ngắn", group: "engage",
    spec: "Form sao 1–5 + nhận xét ≤ 280 ký tự, lưu bằng PiKit.store.push(\"reviews:<id>\"); hiển thị điểm trung bình; lọc từ ngữ thô tục đơn giản; nút báo cáo." },
  { id: "share", icon: "🔗", name: "Chia sẻ", desc: "Chia sẻ mục/app cho bạn bè", group: "engage",
    spec: "Nút chia sẻ gọi PiKit.share({title, text, url}) (dùng Web Share, tự rơi về sao chép liên kết + toast)." },

  // — Nội dung —
  { id: "search-filter", icon: "🔎", name: "Tìm kiếm & lọc", desc: "Ô tìm, chip lọc, sắp xếp", group: "content",
    spec: "Ô tìm kiếm lọc theo tên/mô tả (bỏ dấu tiếng Việt bằng PiKit.norm), chip danh mục, sắp xếp giá/mới nhất; trạng thái «không tìm thấy» có gợi ý." },
  { id: "faq", icon: "❓", name: "Hỏi đáp (FAQ)", desc: "Câu hỏi thường gặp dạng gập/mở", group: "content",
    spec: "Dùng <details><summary> cho 5–8 câu hỏi thật sự hữu ích (gồm cách thanh toán Pi, hoàn tiền, liên hệ)." },
  { id: "contact", icon: "✉️", name: "Liên hệ & góp ý", desc: "Form góp ý lưu cục bộ, mở mail", group: "content",
    spec: "Form tên + nội dung; lưu bằng PiKit.store.push(\"feedback\") và mở mailto: tới địa chỉ liên hệ của chủ app nếu có; xác nhận bằng toast." },
  { id: "announcements", icon: "📣", name: "Bảng tin thông báo", desc: "Tin mới, đánh dấu đã đọc", group: "content",
    spec: "Mảng thông báo tĩnh trong JS, chấm đỏ cho tin chưa đọc (PiKit.store \"read\"), trang danh sách tin mới nhất trước." },

  // — Tiện ích —
  { id: "booking-slots", icon: "🗓️", name: "Chọn ngày & khung giờ", desc: "Lịch 7 ngày, khung giờ còn trống", group: "utility",
    spec: "Dải 7 ngày tới (chip), lưới khung giờ 30–60 phút; khung đã đặt (PiKit.store \"bookings\") bị khoá; xác nhận + đặt cọc qua PiApp.pay; lưu lịch hẹn kèm txid." },
  { id: "countdown", icon: "⏳", name: "Đếm ngược sự kiện", desc: "Đồng hồ đếm ngược tới mốc", group: "utility",
    spec: "PiKit.countdown(el, isoDate, onDone) hiển thị ngày:giờ:phút:giây, cập nhật mỗi giây, có trạng thái «đã diễn ra»." },
  { id: "qr-receipt", icon: "🔲", name: "Mã xác nhận", desc: "Mã đặt chỗ/vé ngắn dễ đọc", group: "utility",
    spec: "Sinh mã xác nhận 6 ký tự từ paymentId (PiKit.code(paymentId)), hiển thị to rõ + nút sao chép để xuất trình tại quầy." },
  { id: "progress", icon: "📊", name: "Tiến độ & mục tiêu", desc: "Thanh tiến độ, % hoàn thành", group: "utility",
    spec: "Thanh tiến độ có nhãn % và aria-valuenow; mục tiêu/tiến độ lưu bằng PiKit.store; hiệu ứng tăng dần khi cập nhật." },
];

export const featureById = (id: string) => FEATURES.find((f) => f.id === id);

/** Lọc danh sách id hợp lệ (bỏ trùng, bỏ id lạ), tối đa 12. */
export function normalizeFeatures(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const ids = [...new Set(v.filter((x): x is string => typeof x === "string" && !!featureById(x)))];
  return ids.length ? ids.slice(0, 12) : undefined;
}

/** Đoạn prompt mô tả các tính năng dựng sẵn cần đưa vào app. */
export function featuresPrompt(ids?: string[]) {
  const list = (ids ?? []).map(featureById).filter((f): f is AppFeature => !!f);
  if (!list.length) return "";
  return `Tính năng dựng sẵn BẮT BUỘC có (dùng helper PiKit của runtime, không tự viết lại):
${list.map((f) => `- ${f.name}: ${f.spec}`).join("\n")}`;
}
