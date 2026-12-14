// Cấu hình trung tâm, đọc từ biến môi trường (.env.local)
export const config = {
  appName: process.env.NEXT_PUBLIC_APP_NAME || "Pi App Factory",
  // Bí mật ký cookie phiên & khóa mã hóa (AES-256-GCM) cho API key lưu trong DB
  sessionSecret: process.env.SESSION_SECRET || "dev-session-secret-change-me",
  encryptionKey: process.env.ENCRYPTION_KEY || "dev-encryption-key-change-me-32bytes!",
  // Cho phép đăng nhập thử (không qua Pi) khi phát triển trên máy tính
  allowDevLogin: process.env.ALLOW_DEV_LOGIN === "true",

  // Pi Platform API
  piApiBase: process.env.PI_API_BASE || "https://api.minepi.com",
  // API key của chính Pi App Factory (dùng cho luồng nạp credit)
  studioPiApiKey: process.env.PI_API_KEY || "",
  studioPiSandbox: process.env.NEXT_PUBLIC_PI_SANDBOX === "true",
  // Pi Sign-in (OAuth implicit) cho trình duyệt thường. Client ID là mã CÔNG KHAI do Portal cấp.
  // Redirect URI đăng ký trên Portal phải là https://<host>/auth/pi/callback với host thuộc piOAuthHosts.
  piOAuthClientId: process.env.PI_OAUTH_CLIENT_ID ?? "j9fYsWskKvtoW7D2N-2Q-8EmitTEuOHMImYivnpGW3M",
  piOAuthHosts: (process.env.PI_OAUTH_HOSTS ?? "studio.topfine.io")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean),

  // AI hệ thống (System AI)
  systemModel: process.env.SYSTEM_AI_MODEL || "claude-opus-5-5",
  // Giá model (USD / 1 triệu token) — Claude Opus 5.5
  systemPriceIn: Number(process.env.SYSTEM_AI_PRICE_IN || 4),
  systemPriceOut: Number(process.env.SYSTEM_AI_PRICE_OUT || 20),

  // Kinh tế credit
  usdPerCredit: Number(process.env.USD_PER_CREDIT || 0.01), // 1 credit = 0.01 USD chi phí AI
  creditMarkup: Number(process.env.CREDIT_MARKUP || 1.5), // hệ số lợi nhuận trên chi phí AI
  creditsPerPi: Number(process.env.CREDITS_PER_PI || 100), // 1 Pi = 100 credit
  byokFeeCredits: Number(process.env.BYOK_FEE_CREDITS || 0), // phí nền tảng mỗi lần gọi BYOK
  signupBonusCredits: Number(process.env.SIGNUP_BONUS_CREDITS || 50),
  // Số credit được phép âm tối đa khi giữ chỗ chi phí AI (0 = không cho âm)
  creditOverdraft: Number(process.env.CREDIT_OVERDRAFT || 0),
  // Số lời gọi AI hệ thống chạy đồng thời tối đa cho mỗi người dùng
  maxConcurrentAI: Math.max(1, Number(process.env.MAX_CONCURRENT_AI || 0) || Math.max(3, Number(process.env.BATCH_CONCURRENCY || 0))),

  // Hosting app sinh ra: nếu đặt APPS_BASE_DOMAIN=apps.example.com thì
  // <slug>.apps.example.com sẽ được rewrite sang /a/<slug>
  appsBaseDomain: process.env.APPS_BASE_DOMAIN || "",
  publicBaseUrl: process.env.PUBLIC_BASE_URL || "http://localhost:3000",

  // Quản trị (được dùng Plugin kết nối ngoài): tên Pi, cách nhau dấu phẩy
  adminUsernames: (process.env.ADMIN_PI_USERNAMES ?? "pegasus3009")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),

  // Ghim quản trị theo Pi UID (an toàn nhất). Đặt thì CHỈ các UID này là quản trị, bất kể tên.
  // UID của bạn hiện ở trang «AI & Credit». Mỗi app Pi (Testnet/Mainnet) cấp một UID riêng → liệt kê đủ.
  adminUids: (process.env.ADMIN_PI_UIDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),

  // Giới hạn chống spam
  maxProjectsPerDay: Number(process.env.MAX_PROJECTS_PER_DAY || 30),
  maxBatchSize: Number(process.env.MAX_BATCH_SIZE || 20),
};

export function appPublicUrl(hostSlug: string) {
  if (config.appsBaseDomain) return `https://${hostSlug}.${config.appsBaseDomain}`;
  return `${config.publicBaseUrl}/a/${hostSlug}`;
}

// Chặn chạy production với bí mật mặc định (bỏ qua lúc `next build`)
if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
  const weak = (v?: string) => !v || v.length < 32 || v.startsWith("change-me") || v.startsWith("dev-");
  if (weak(process.env.SESSION_SECRET) || weak(process.env.ENCRYPTION_KEY)) {
    throw new Error("SESSION_SECRET và ENCRYPTION_KEY phải được đặt (chuỗi ngẫu nhiên ≥ 32 ký tự) khi chạy production.");
  }
  if (!config.appsBaseDomain && process.env.APPS_PATH_SANDBOX === "false") {
    console.warn("⚠️  App sinh ra chạy chung origin với Studio (APPS_BASE_DOMAIN trống, APPS_PATH_SANDBOX=false): app độc hại có thể chiếm phiên đăng nhập của người xem!");
  }
  if (config.allowDevLogin) console.warn("⚠️  ALLOW_DEV_LOGIN=true trên production: ai cũng đăng nhập được bằng tên bất kỳ!");
}
