# Pi App Factory (MVP)

Nhà máy sản xuất Pi App bằng AI: theo tài liệu đặc tả [`../PI_APP_STUDIO_SPEC.md`](../PI_APP_STUDIO_SPEC.md).
Người dùng nhập **ý tưởng hoặc domain `.pi`**, AI phân tích, thiết kế, sinh app, rồi hướng dẫn từng bước từ **Testnet** đến **Mainnet**.

## Chạy thử trên máy

```powershell
cd pi-app-factory
npm install
copy .env.example .env.local   # rồi chỉnh các biến
npm run dev                    # http://localhost:3000
```

- `ALLOW_DEV_LOGIN=true` cho phép đăng nhập thử ngoài Pi Browser.
- `AI_MOCK=true` chạy toàn bộ pipeline với AI giả lập (không tốn tiền). Đặt `false` và điền `ANTHROPIC_API_KEY` để dùng AI hệ thống thật (Claude Opus 5.5), hoặc mỗi người dùng tự kết nối khóa riêng (BYOK) ở trang **AI & Credit**.
- `PI_API_KEY`: API key của chính Pi App Factory (đăng ký app trên `develop.pi`) để người dùng nạp credit bằng Pi.

## Đã có gì

| Phần | Vị trí |
|---|---|
| Pipeline 15 bước (Ý tưởng → Blueprint → Sinh app → QA → Testnet → Mainnet → Domain .pi → Vận hành) | `src/lib/pipeline.ts`, `src/lib/projects.ts` |
| AI agents: phân tích ý tưởng/domain, Blueprint, sinh app, sửa bằng chat | `src/lib/ai/agents.ts` |
| Định tuyến AI: System AI (Claude, tính credit) / BYOK (Anthropic, OpenAI-compatible, Gemini) / Mock | `src/lib/ai/providers.ts` |
| Skill Registry tái sử dụng (`skill.json` + `prompt.md` + `guides.json`) | `skills/` |
| Guide Card hướng dẫn thao tác trên Developer Portal | `skills/*/guides.json`, `src/components/GuideCard.tsx` |
| Đăng nhập bằng Pi (xác minh `accessToken` qua `/v2/me`) | `src/app/api/auth/pi` |
| Nạp credit bằng Pi (U2A: approve/complete phía server, thanh toán dở dang) | `src/lib/payments.ts`, `src/app/api/credits` |
| Runtime `PiApp` chèn vào mọi app sinh ra (login, pay, preview giả lập) | `public/pi-runtime.js`, `src/lib/render.ts` |
| Backend thanh toán dùng chung cho app sinh ra (API key từng app, mã hóa AES-256-GCM) | `src/app/api/apps/[host]/payments` |
| Hosting app: `/a/<slug>` hoặc subdomain `<slug>.APPS_BASE_DOMAIN`, tự phục vụ `validation-key.txt` | `src/app/a/[host]`, `src/proxy.ts` |
| Phiên bản, quay lui, phát hành Mainnet chủ động, xuất mã nguồn | `src/app/api/projects/[id]/*` |
| Sản xuất hàng loạt (song song, dừng ở bước duyệt preview) | `src/lib/batch.ts`, `/batch` |
| **Thư viện mẫu** (24 mẫu, 7 ngành, xem trước tức thì, lọc & tìm kiếm) | `src/lib/templates.ts`, `/templates` |
| **Feature Kit** (23 tính năng dựng sẵn: giỏ hàng, đơn hàng, yêu thích, chuỗi ngày, đặt giờ, song ngữ, chế độ tối…) | `src/lib/features.ts` |
| Helper `PiKit` trong runtime (store, toast, cart, fav, streak, theme, i18n, router, share, countdown…) | `public/pi-runtime.js` |
| Hệ thiết kế: 16 phong cách, 10 bố cục trang chủ, 5 kiểu thanh toán | `src/lib/design.ts` |
| Lọc chính sách (cờ bạc, đa cấp, mua bán Pi, passphrase, mạo danh…) + gỡ script ngoài | `src/lib/policy.ts` |

## Kiểm thử

```powershell
npm test        # vitest: thư viện mẫu, hệ thiết kế, Feature Kit, PiKit, lọc chính sách, chống CSRF
```

## Thêm một mẫu app mới

Thêm một mục vào `TEMPLATES` trong `src/lib/templates.ts` (id mới, không đổi id cũ vì đã lưu trong dự án): chọn `category`, `design` (phong cách + bố cục trong `design.ts`), `features` (id trong `features.ts`), `pages`, `piModel`, `rules`. Chạy `npm test`: bài test tự kiểm tra mọi tham chiếu hợp lệ và màn xem trước dựng được.

## Thêm một Skill mới

Tạo thư mục `skills/<id>/` gồm:
- `skill.json`: `id, name, version, type (app-type|feature|content|process|quality|domain), requires, fitsKeywords, priceCreditsPerUse…`
- `prompt.md`: hướng dẫn cho AI khi dùng Skill này
- `guides.json` (tùy chọn): Guide Card cho các bước người dùng tự làm

Skill `app-type` mới sẽ tự xuất hiện trong danh mục AI chọn khi phân tích ý tưởng.

## Triển khai lên VPS

Xem [`deploy/DEPLOY.md`](deploy/DEPLOY.md): Cloudflare + nginx + systemd, deploy một lệnh từ Windows (`deploy\deploy.ps1`), tự quay lui khi lỗi, sao lưu hằng ngày.

## Lưu ý khi triển khai thật

- **Dữ liệu**: MVP lưu file JSON ở `.data/db.json`. Production cần PostgreSQL (mô hình ở §12 tài liệu đặc tả).
- **Chạy nền**: các bước AI/batch chạy nền trong tiến trình Node (`next start` trên máy chủ chạy lâu dài). Trên nền tảng serverless cần chuyển sang hàng đợi/durable workflow.
- **Validation key**: Pi Developer Portal kiểm tra `validation-key.txt` ở **gốc domain**, nên production nên đặt `APPS_BASE_DOMAIN` (wildcard DNS + HTTPS) để mỗi app có subdomain riêng.
- **Bí mật**: đổi `SESSION_SECRET`, `ENCRYPTION_KEY`; tắt `ALLOW_DEV_LOGIN` và `AI_MOCK`.
- Đối chiếu Pi SDK / Pi Platform API với tài liệu chính thức mới nhất của Pi trước khi lên Mainnet.
- App sinh ra lưu dữ liệu người dùng bằng `localStorage` (MVP); app cần dữ liệu dùng chung sẽ cần backend riêng.
