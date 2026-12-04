# Pi App Studio — Tài liệu đặc tả sản phẩm

> **Phiên bản:** 1.0 (bản nháp) · **Ngày:** 03/12/2026
> **Loại tài liệu:** Đặc tả sản phẩm + kiến trúc + quy trình (PRD/SRS rút gọn)
> **Ghi chú:** Các chi tiết kỹ thuật về Pi Network (Pi SDK, Developer Portal, Testnet/Mainnet, domain `.pi`) cần được đối chiếu lại với tài liệu chính thức mới nhất của Pi Core Team trước khi triển khai.

---

## Mục lục

1. [Tổng quan](#1-tổng-quan)
2. [Mục tiêu & phạm vi](#2-mục-tiêu--phạm-vi)
3. [Đối tượng người dùng](#3-đối-tượng-người-dùng)
4. [Khái niệm cốt lõi](#4-khái-niệm-cốt-lõi)
5. [Hành trình người dùng tổng thể](#5-hành-trình-người-dùng-tổng-thể)
6. [Quy trình Step-by-step: từ ý tưởng đến Mainnet](#6-quy-trình-step-by-step-từ-ý-tưởng-đến-mainnet)
7. [Hệ thống Skill tái sử dụng](#7-hệ-thống-skill-tái-sử-dụng)
8. [Bộ máy AI](#8-bộ-máy-ai)
9. [Sản xuất hàng loạt (Batch Factory)](#9-sản-xuất-hàng-loạt-batch-factory)
10. [Tín dụng, thanh toán & mô hình kinh doanh](#10-tín-dụng-thanh-toán--mô-hình-kinh-doanh)
11. [Kiến trúc kỹ thuật](#11-kiến-trúc-kỹ-thuật)
12. [Mô hình dữ liệu](#12-mô-hình-dữ-liệu)
13. [Bảo mật, tuân thủ & kiểm duyệt nội dung](#13-bảo-mật-tuân-thủ--kiểm-duyệt-nội-dung)
14. [Yêu cầu phi chức năng](#14-yêu-cầu-phi-chức-năng)
15. [Lộ trình phát triển](#15-lộ-trình-phát-triển)
16. [Chỉ số đo lường (KPI)](#16-chỉ-số-đo-lường-kpi)
17. [Rủi ro & phương án xử lý](#17-rủi-ro--phương-án-xử-lý)
18. [Phụ lục](#18-phụ-lục)

---

## 1. Tổng quan

**Pi App Studio** là nền tảng "nhà máy sản xuất Pi App" chạy bằng AI. Người dùng **chỉ cần có ý tưởng** (hoặc một domain `.pi` muốn claim); AI sẽ:

- phân tích ý tưởng / domain và đề xuất loại ứng dụng phù hợp;
- viết toàn bộ nội dung, giao diện và mã nguồn;
- **hướng dẫn từng bước (step-by-step)** để người dùng thực hiện các thao tác bắt buộc phải làm thủ công trên Pi Browser / Pi Developer Portal;
- đưa app từ **Testnet** lên **Mainnet**;
- tiếp tục bảo trì, nâng cấp app theo yêu cầu của người dùng.

Người dùng trả phí bằng **Pi** (tín dụng nội bộ), **hoặc** tự kết nối mô hình AI phổ biến của mình (BYOK — Bring Your Own Key), **hoặc** dùng **AI hệ thống** (có tính phí).

Mọi kiến thức để xây dựng một loại app / một nhóm domain được đóng gói thành **Skill** — có thể **tái sử dụng**, kết hợp và chia sẻ, giúp sản xuất app hàng loạt nhanh và đồng đều chất lượng.

### 1.1. Tuyên bố giá trị

| Với ai | Giá trị |
|---|---|
| Người dùng phổ thông (Pioneer) | Có Pi App riêng mà không cần biết lập trình |
| Người sở hữu domain `.pi` | Biến domain thành app hoạt động thật, tạo giá trị cho domain |
| Nhà phát triển / agency | Sản xuất hàng loạt app theo mẫu, giảm 80–90% thời gian |
| Tác giả Skill | Kiếm Pi khi Skill của mình được người khác dùng |
| Hệ sinh thái Pi | Tăng số lượng app có chất lượng, đạt chuẩn để lên Mainnet |

### 1.2. Lưu ý về tên gọi

Pi Core Team từng công bố một công cụ tạo app bằng AI có tên tương tự. Trước khi ra mắt cần **kiểm tra xung đột thương hiệu** và cân nhắc tên khác (ví dụ: *PiForge*, *Pi App Factory*, *PiBuilder AI*) để tránh bị hiểu nhầm là sản phẩm chính thức của Pi Network. Không sử dụng logo, nhận diện thương hiệu của Pi Network khi chưa được phép theo Pi Brand Guidelines.

---

## 2. Mục tiêu & phạm vi

### 2.1. Mục tiêu

1. **Không cần code:** 100% thao tác viết code, nội dung, cấu hình do AI thực hiện.
2. **Có dẫn dắt:** Mỗi bước người dùng phải tự làm (ví dụ đăng ký app trong Developer Portal, dán validation key) đều có hướng dẫn chi tiết, ảnh minh họa, nút "Tôi đã làm xong" và cơ chế kiểm tra tự động.
3. **Từ Testnet đến Mainnet:** Pipeline chuẩn hóa, có checklist, có kiểm thử trước khi chuyển mạng.
4. **Hàng loạt:** Một người dùng có thể tạo nhiều app từ danh sách ý tưởng/domain.
5. **Tái sử dụng:** Skill được đóng gói, phiên bản hóa, dùng lại cho nhiều app.
6. **Linh hoạt chi phí:** Pi credit / BYOK / AI hệ thống.

### 2.2. Trong phạm vi (In-scope)

- Web app chạy trong **Pi Browser**, tích hợp **Pi SDK** (xác thực, thanh toán User-to-App, App-to-User nếu cần).
- Sinh nội dung (văn bản, hình ảnh minh họa, FAQ, điều khoản, chính sách bảo mật).
- Hosting tự động (subdomain của nền tảng hoặc domain riêng).
- Quy trình gắn app với domain `.pi` (khi cơ chế của Pi cho phép).
- Bảng điều khiển quản lý app, phiên bản, nhật ký AI, chi phí.
- Marketplace Skill.

### 2.3. Ngoài phạm vi (giai đoạn đầu)

- Ứng dụng native (iOS/Android) ngoài Pi Browser.
- Smart contract phức tạp trên Pi blockchain (sẽ xem xét khi Pi mở rộng hỗ trợ).
- Thay mặt người dùng thực hiện KYC, ký giao dịch ví, hoặc giữ seed phrase / passphrase của người dùng (**tuyệt đối không**).

---

## 3. Đối tượng người dùng

| Persona | Mô tả | Nhu cầu chính |
|---|---|---|
| **Pioneer phổ thông** | Không biết code, có ý tưởng nhỏ (cửa hàng, blog, mini game) | Giao diện đơn giản, tiếng Việt, hướng dẫn kỹ |
| **Chủ domain `.pi`** | Đã/đang claim domain, muốn khai thác | Gợi ý app hợp domain, nhanh có sản phẩm |
| **Doanh nghiệp nhỏ** | Muốn nhận thanh toán Pi | Cửa hàng, đặt lịch, thẻ thành viên |
| **Developer / Agency** | Làm app cho khách | Batch, API, xuất mã nguồn, tùy biến sâu |
| **Tác giả Skill** | Chuyên gia một lĩnh vực | Đóng gói kiến thức, bán Skill lấy Pi |
| **Quản trị viên nền tảng** | Vận hành Studio | Kiểm duyệt, giám sát chi phí AI, hỗ trợ |

---

## 4. Khái niệm cốt lõi

| Khái niệm | Định nghĩa |
|---|---|
| **Project (Dự án)** | Một Pi App do người dùng tạo; gồm ý tưởng, đặc tả, mã nguồn, nội dung, các phiên bản, trạng thái pipeline. |
| **Idea Brief** | Bản mô tả ý tưởng đã được AI chuẩn hóa (mục tiêu, người dùng, tính năng, mô hình thu Pi). |
| **Domain Profile** | Hồ sơ phân tích một domain `.pi`: ngữ nghĩa, ngành, đối tượng, gợi ý loại app. |
| **Skill** | Gói kiến thức + mẫu + prompt + kiểm thử để xây dựng một loại app hoặc một tính năng. Có thể tái sử dụng. |
| **Blueprint** | Kế hoạch xây dựng app = tổ hợp các Skill + cấu hình cụ thể. |
| **Pipeline** | Chuỗi các bước (Stage) đưa app từ ý tưởng tới Mainnet. |
| **Stage / Step** | Một bước trong pipeline; loại `AI` (AI tự làm), `USER` (người dùng phải làm), `VERIFY` (hệ thống kiểm tra). |
| **Guide Card** | Thẻ hướng dẫn từng bước cho bước loại `USER`: mô tả, ảnh, link, ô nhập, nút xác nhận. |
| **Credit** | Đơn vị tín dụng nội bộ; nạp bằng Pi; trừ khi dùng AI hệ thống hoặc dịch vụ trả phí. |
| **AI Provider** | Nguồn AI: AI hệ thống (System AI) hoặc khóa API do người dùng kết nối (BYOK). |
| **Environment** | `sandbox` (thử nghiệm), `testnet`, `mainnet`. |

---

## 5. Hành trình người dùng tổng thể

```
[Đăng nhập bằng Pi] → [Nhập ý tưởng / domain .pi] → [AI phỏng vấn làm rõ]
      → [AI đề xuất Blueprint + báo giá credit] → [Người dùng duyệt]
      → [AI sinh app] → [Xem trước & chỉnh sửa bằng lời nói/chat]
      → [Hướng dẫn đăng ký app Testnet trên Developer Portal]
      → [Deploy Testnet + kiểm thử tự động + người dùng thử thanh toán Test-Pi]
      → [Checklist sẵn sàng Mainnet] → [Hướng dẫn chuyển Mainnet]
      → [Gắn domain .pi / listing] → [Vận hành, cập nhật, phân tích]
```

Nguyên tắc trải nghiệm:

1. **Một màn hình, một việc:** mỗi bước chỉ yêu cầu người dùng làm đúng một hành động.
2. **Luôn biết mình đang ở đâu:** thanh tiến trình pipeline hiển thị % hoàn thành và bước tiếp theo.
3. **Có thể dừng và quay lại:** trạng thái được lưu; AI tóm tắt lại bối cảnh khi người dùng quay lại.
4. **Chat là giao diện chính:** người dùng ra lệnh bằng ngôn ngữ tự nhiên ("đổi màu chủ đạo sang xanh lá", "thêm trang đặt lịch").
5. **Đa ngôn ngữ:** mặc định tiếng Việt và tiếng Anh; nội dung app có thể sinh đa ngôn ngữ.

---

## 6. Quy trình Step-by-step: từ ý tưởng đến Mainnet

Ký hiệu loại bước: 🤖 AI tự làm · 👤 Người dùng làm (có Guide Card) · ✅ Hệ thống kiểm tra.

### Giai đoạn 0 — Khởi tạo tài khoản

| # | Bước | Loại | Chi tiết |
|---|---|---|---|
| 0.1 | Mở Pi App Studio trong Pi Browser | 👤 | Hướng dẫn cài Pi Browser nếu chưa có |
| 0.2 | Đăng nhập bằng Pi (Pi SDK `authenticate`) | 👤 | Chỉ xin các scope cần thiết: `username`, `payments` (và `wallet_address` nếu dùng App-to-User) |
| 0.3 | Chọn nguồn AI | 👤 | System AI (trả credit) hoặc kết nối BYOK |
| 0.4 | Nạp credit (nếu dùng System AI) | 👤 | Thanh toán Pi qua luồng U2A |
| 0.5 | Xác minh số dư & cấu hình | ✅ | Hiển thị số credit, nhà cung cấp AI đã kết nối |

### Giai đoạn 1 — Ý tưởng & phân tích

| # | Bước | Loại | Chi tiết |
|---|---|---|---|
| 1.1 | Nhập ý tưởng (văn bản, giọng nói) **hoặc** domain `.pi` | 👤 | Có thể nhập nhiều dòng để chạy batch |
| 1.2 | Phân tích domain | 🤖 | Tách từ khóa, xác định ngành, đối tượng, mức độ cạnh tranh, gợi ý 3–5 concept app |
| 1.3 | Phỏng vấn làm rõ (tối đa 5–7 câu hỏi) | 🤖👤 | Mục tiêu, đối tượng, cách thu Pi, ngôn ngữ, phong cách |
| 1.4 | Sinh **Idea Brief** | 🤖 | Tài liệu 1 trang; người dùng duyệt hoặc sửa |
| 1.5 | Kiểm tra chính sách | ✅ | Lọc ý tưởng vi phạm (cờ bạc, lừa đảo, đa cấp, nội dung cấm, mạo danh) |

### Giai đoạn 2 — Thiết kế giải pháp

| # | Bước | Loại | Chi tiết |
|---|---|---|---|
| 2.1 | Chọn Skill phù hợp từ Registry | 🤖 | Ví dụ: `ecommerce-basic` + `pi-payment-u2a` + `i18n-vi-en` |
| 2.2 | Sinh **Blueprint** | 🤖 | Danh sách trang, tính năng, mô hình dữ liệu, luồng thanh toán |
| 2.3 | Ước tính chi phí credit & thời gian | 🤖 | Hiển thị rõ trước khi chạy |
| 2.4 | Sinh wireframe / bản xem trước giao diện | 🤖 | Theo phong cách người dùng chọn |
| 2.5 | Người dùng duyệt Blueprint | 👤 | Có thể yêu cầu sửa bằng chat |

### Giai đoạn 3 — Sinh ứng dụng (Build)

| # | Bước | Loại | Chi tiết |
|---|---|---|---|
| 3.1 | Khởi tạo mã nguồn từ template của Skill | 🤖 | Stack chuẩn (xem §11) |
| 3.2 | Viết nội dung | 🤖 | Tiêu đề, mô tả, sản phẩm mẫu, FAQ, **Điều khoản sử dụng**, **Chính sách bảo mật** |
| 3.3 | Sinh hình ảnh / icon | 🤖 | Logo, ảnh minh họa, icon app theo kích thước yêu cầu |
| 3.4 | Tích hợp Pi SDK | 🤖 | `Pi.init`, `Pi.authenticate`, `Pi.createPayment` + backend approve/complete, xử lý `onIncompletePaymentFound` |
| 3.5 | Kiểm thử tự động | ✅ | Lint, build, unit test, kiểm tra luồng thanh toán giả lập, kiểm tra hiển thị trên viewport di động |
| 3.6 | Xem trước (Preview URL) | 👤 | Người dùng xem và chỉnh sửa qua chat; mỗi lần sửa tạo phiên bản mới |

### Giai đoạn 4 — Đăng ký & triển khai Testnet

| # | Bước | Loại | Chi tiết |
|---|---|---|---|
| 4.1 | Hướng dẫn mở **Pi Developer Portal** (`develop.pi` trong Pi Browser) | 👤 | Guide Card có ảnh chụp từng màn hình |
| 4.2 | Tạo app mới, chọn mạng **Pi Testnet** | 👤 | AI điền sẵn tên app, mô tả để người dùng copy |
| 4.3 | Khai báo App URL (hosting) | 👤 | Studio cấp sẵn URL, người dùng copy-dán |
| 4.4 | Tạo / kết nối **App Wallet** cho Testnet | 👤 | **Người dùng tự giữ passphrase**; Studio chỉ nhận địa chỉ ví công khai nếu cần |
| 4.5 | Dán **API Key** của app vào Studio | 👤 | Lưu mã hóa trong kho bí mật (secret vault), không hiển thị lại |
| 4.6 | Xác minh domain bằng **validation key** | 👤🤖 | Người dùng copy key; Studio tự đặt file `validation-key.txt` tại đúng đường dẫn |
| 4.7 | Kiểm tra kết nối | ✅ | Gọi API Pi bằng key; xác nhận URL, validation thành công |
| 4.8 | Cấu hình Development URL / Sandbox (nếu cần) | 👤 | Hướng dẫn thử app trong sandbox trên máy tính |
| 4.9 | Deploy bản Testnet | 🤖 | Gắn biến môi trường `PI_NETWORK=testnet` |

### Giai đoạn 5 — Kiểm thử trên Testnet

| # | Bước | Loại | Chi tiết |
|---|---|---|---|
| 5.1 | Kịch bản kiểm thử do AI sinh | 🤖 | Đăng nhập, điều hướng, thanh toán, hủy thanh toán, thanh toán dở dang |
| 5.2 | Người dùng thực hiện **giao dịch Test-Pi** | 👤 | Guide Card hướng dẫn; đây cũng thường là một mục trong checklist của Developer Portal |
| 5.3 | Theo dõi giao dịch & log | ✅ | Xác nhận approve → complete thành công, có `txid` |
| 5.4 | Đánh giá chất lượng tự động | ✅ | Hiệu năng, khả năng truy cập, nội dung nhạy cảm, link hỏng |
| 5.5 | Mời người thử (beta) | 👤 | Chia sẻ link; thu thập phản hồi; AI tổng hợp & đề xuất sửa |
| 5.6 | Vòng sửa lỗi | 🤖 | AI tự sửa và chạy lại kiểm thử |

### Giai đoạn 6 — Chuẩn bị & chuyển Mainnet

| # | Bước | Loại | Chi tiết |
|---|---|---|---|
| 6.1 | **Mainnet Readiness Checklist** | ✅ | Xem §18.3 |
| 6.2 | Kiểm tra điều kiện tài khoản người dùng | 👤 | Ví dụ: KYC, Mainnet wallet đã sẵn sàng — chỉ hướng dẫn, **không** thao tác thay |
| 6.3 | Hoàn tất checklist trong Developer Portal | 👤 | Guide Card theo từng mục còn thiếu |
| 6.4 | Tạo app Mainnet / chuyển cấu hình mạng | 👤 | Theo quy trình hiện hành của Pi |
| 6.5 | Cấu hình API Key & ví Mainnet | 👤 | Tách biệt hoàn toàn với Testnet |
| 6.6 | Deploy bản Mainnet | 🤖 | `PI_NETWORK=mainnet`; giữ bản Testnet làm staging |
| 6.7 | Smoke test Mainnet | ✅👤 | Giao dịch Pi thật giá trị nhỏ (người dùng tự xác nhận) |
| 6.8 | Nộp app để được liệt kê / duyệt (nếu áp dụng) | 👤 | AI soạn sẵn mô tả, ảnh chụp màn hình, danh mục |

### Giai đoạn 7 — Gắn domain `.pi` & phát hành

| # | Bước | Loại | Chi tiết |
|---|---|---|---|
| 7.1 | Kiểm tra trạng thái domain `.pi` của người dùng | 👤✅ | Domain đã sở hữu / đang đấu giá / chưa có |
| 7.2 | Hướng dẫn trỏ domain `.pi` tới app | 👤 | Theo cơ chế Pi hỗ trợ tại thời điểm triển khai |
| 7.3 | Sinh tài liệu quảng bá | 🤖 | Bài giới thiệu, nội dung mạng xã hội, banner |
| 7.4 | Công bố phát hành | 👤 | Người dùng tự đăng; Studio không đăng thay khi chưa được cho phép |

### Giai đoạn 8 — Vận hành & phát triển tiếp

| # | Bước | Loại | Chi tiết |
|---|---|---|---|
| 8.1 | Bảng điều khiển | ✅ | Lượt truy cập, người dùng, doanh thu Pi, lỗi |
| 8.2 | Yêu cầu tính năng bằng chat | 👤🤖 | AI cập nhật → kiểm thử trên Testnet → người dùng duyệt → đẩy Mainnet |
| 8.3 | Cảnh báo | ✅ | SDK Pi thay đổi, lỗi thanh toán, chính sách mới |
| 8.4 | Quay lui phiên bản (rollback) | 👤 | Một chạm |
| 8.5 | Xuất mã nguồn | 👤 | Người dùng sở hữu mã nguồn (tùy gói) |

### 6.x. Máy trạng thái Pipeline

```
DRAFT → BRIEF_APPROVED → BLUEPRINT_APPROVED → BUILT → PREVIEWED
     → TESTNET_REGISTERED → TESTNET_DEPLOYED → TESTNET_VERIFIED
     → MAINNET_READY → MAINNET_DEPLOYED → LISTED → MAINTAINING
(Bất kỳ trạng thái nào) → BLOCKED (chờ người dùng) | FAILED (cần xử lý) | ARCHIVED
```

Mỗi chuyển trạng thái phải có **điều kiện vào (entry criteria)** và **bằng chứng (evidence)** được lưu lại (log kiểm thử, ảnh chụp, txid…).

---

## 7. Hệ thống Skill tái sử dụng

### 7.1. Định nghĩa

**Skill** là đơn vị tri thức có thể tái sử dụng, mô tả **cách xây dựng** một loại app, một tính năng, hoặc cách **xử lý một nhóm domain**. Skill tách biệt khỏi dự án cụ thể nên có thể dùng cho hàng trăm app.

### 7.2. Phân loại Skill

| Loại | Ví dụ | Vai trò |
|---|---|---|
| **Domain Skill** | `domain-food`, `domain-education`, `domain-travel` | Hiểu ngành: thuật ngữ, cấu trúc nội dung, tính năng điển hình |
| **App-type Skill** | `ecommerce-basic`, `booking`, `blog-cms`, `quiz-game`, `membership`, `donation`, `directory`, `portfolio` | Template kiến trúc + trang + dữ liệu |
| **Feature Skill** | `pi-auth`, `pi-payment-u2a`, `pi-payment-a2u`, `reviews`, `i18n`, `seo`, `push-notice` | Tính năng ghép vào app |
| **Content Skill** | `copywriting-vi`, `legal-tos-privacy`, `product-catalog-gen`, `image-style-minimal` | Sinh nội dung theo giọng điệu |
| **Process Skill** | `testnet-onboarding-guide`, `mainnet-migration`, `qa-checklist` | Quy trình & Guide Card |
| **Quality Skill** | `a11y-check`, `perf-check`, `policy-check` | Kiểm thử / kiểm duyệt |

### 7.3. Cấu trúc một Skill

```
skills/
└── ecommerce-basic/
    ├── skill.yaml            # metadata, phiên bản, phụ thuộc, tham số
    ├── README.md             # mô tả cho người và AI
    ├── prompts/
    │   ├── plan.md           # prompt lập Blueprint
    │   ├── build.md          # prompt sinh code
    │   └── content.md        # prompt sinh nội dung
    ├── templates/            # mã nguồn mẫu (có placeholder)
    ├── schemas/              # JSON Schema cho dữ liệu / cấu hình
    ├── guides/               # Guide Card (nếu Skill có bước USER)
    ├── tests/                # kịch bản kiểm thử & bộ đánh giá (eval)
    └── examples/             # app mẫu đã sinh, dùng làm few-shot
```

Ví dụ `skill.yaml`:

```yaml
id: ecommerce-basic
name: Cửa hàng cơ bản thanh toán Pi
version: 1.3.0
type: app-type
author: studio-official
license: studio-standard        # hoặc: free, paid, private
price_credit_per_use: 0
requires:
  - pi-auth@^1.0
  - pi-payment-u2a@^2.0
optional:
  - i18n@^1.0
  - reviews@^1.0
params:
  shop_name: { type: string, required: true }
  currency_display: { type: enum, values: [PI], default: PI }
  max_products: { type: integer, default: 50 }
fits_domains: [shop, store, market, ban, cuahang, mua]
stages: [plan, build, content, test]
evals:
  min_pass_rate: 0.9
```

### 7.4. Vòng đời & tái sử dụng Skill

1. **Tạo:** từ một app đã thành công, AI đề xuất "đóng gói thành Skill" (trích template, prompt, kiểm thử).
2. **Kiểm định:** chạy bộ eval trên tập ý tưởng mẫu; đạt ngưỡng mới được công bố.
3. **Phiên bản hóa:** Semantic Versioning; app ghim phiên bản (`^1.3`) để không vỡ khi Skill cập nhật.
4. **Kết hợp:** Blueprint = tổ hợp nhiều Skill; bộ giải phụ thuộc (resolver) kiểm tra xung đột.
5. **Kế thừa:** Skill con có thể `extends` Skill cha (ví dụ `ecommerce-coffee` extends `ecommerce-basic`).
6. **Chia sẻ / bán:** Marketplace; tác giả nhận phần trăm credit mỗi lượt dùng.
7. **Ngừng hỗ trợ:** đánh dấu `deprecated`, gợi ý Skill thay thế, hỗ trợ migrate.

### 7.5. Chọn Skill tự động

```
Ý tưởng / domain → trích xuất ý định & ngành (embedding + phân loại)
   → truy vấn Skill Registry (lọc theo fits_domains, type, đánh giá)
   → xếp hạng (độ phù hợp × chất lượng eval × chi phí)
   → đề xuất Blueprint; người dùng có thể thêm/bớt Skill
```

---

## 8. Bộ máy AI

### 8.1. Ba chế độ AI

| Chế độ | Mô tả | Chi phí cho người dùng |
|---|---|---|
| **System AI** | Nền tảng cung cấp mô hình đã tối ưu | Trừ credit (nạp bằng Pi) |
| **BYOK** | Người dùng kết nối khóa API của nhà cung cấp AI phổ biến (Anthropic Claude, OpenAI, Google Gemini, OpenRouter, mô hình tự host tương thích OpenAI API…) | Người dùng tự trả cho nhà cung cấp; Studio thu phí nền tảng nhỏ hoặc miễn phí theo gói |
| **Hybrid** | Tác vụ nặng (sinh code) dùng System AI, tác vụ nhẹ (nội dung) dùng BYOK, hoặc ngược lại | Kết hợp |

Yêu cầu BYOK:
- Khóa API được **mã hóa** khi lưu, chỉ dùng phía server, không bao giờ trả về trình duyệt.
- Người dùng có thể đặt **hạn mức chi tiêu** và xem nhật ký từng lần gọi.
- Kiểm tra khóa hợp lệ khi kết nối; thông báo rõ nếu mô hình không đủ năng lực cho một Skill.

### 8.2. Kiến trúc agent

```
                ┌──────────────────────┐
 Người dùng ⇄   │  Orchestrator Agent  │  ← quản lý pipeline, trạng thái, ngân sách
                └─────────┬────────────┘
     ┌──────────┬─────────┼──────────┬───────────┬────────────┐
  Analyst    Architect  Builder   Content     QA Agent    Guide Agent
 (ý tưởng/  (Blueprint) (code)    (nội dung,  (test,      (Guide Card,
  domain)                          hình ảnh)  kiểm duyệt)  hỗ trợ bước USER)
```

- **Model Router:** chọn mô hình theo tác vụ (mô hình mạnh cho kiến trúc/code, mô hình nhanh-rẻ cho phân loại/nội dung ngắn) và theo chế độ AI của người dùng.
- **Context Store:** lưu Idea Brief, Blueprint, lịch sử chỉnh sửa để AI không "quên" giữa các phiên.
- **Tool layer:** AI được dùng công cụ có kiểm soát: ghi file trong sandbox build, chạy test, deploy, gọi API Pi (chỉ các thao tác server-side được phép).
- **Durable workflow:** mỗi pipeline chạy như một workflow bền vững (tạm dừng chờ người dùng, tiếp tục sau khi người dùng xác nhận, tự thử lại khi lỗi).

### 8.3. Guardrails

- AI **không** tự thực hiện: KYC, ký giao dịch ví, nhập passphrase, chấp nhận điều khoản thay người dùng, gửi Pi thật khi chưa có xác nhận.
- Mọi thao tác ảnh hưởng tiền/Pi thật hoặc công khai đều cần người dùng xác nhận.
- Kiểm duyệt đầu vào/đầu ra: lọc nội dung vi phạm, mạo danh thương hiệu, lừa đảo.
- Giới hạn ngân sách theo dự án; dừng khi vượt và hỏi người dùng.
- Mã sinh ra được quét bảo mật (secret lộ, dependency có lỗ hổng, XSS cơ bản).

### 8.4. Đảm bảo chất lượng đầu ra AI

- Mỗi Skill có **bộ eval** (đầu vào mẫu → tiêu chí chấm).
- **Self-check:** AI tự đối chiếu sản phẩm với Blueprint trước khi báo xong.
- **Build phải xanh:** không qua được build/test thì không chuyển bước.
- Thu thập phản hồi người dùng (👍/👎, chỉnh sửa) để cải tiến prompt/Skill.

---

## 9. Sản xuất hàng loạt (Batch Factory)

### 9.1. Đầu vào

- Danh sách ý tưởng hoặc domain `.pi` (dán văn bản, tải CSV/Google Sheet).
- Cấu hình chung: Skill mặc định, phong cách, ngôn ngữ, ngân sách tối đa, chế độ AI.

Ví dụ CSV:

```csv
domain_or_idea,app_type,language,notes
caphe.pi,ecommerce-basic,vi,quán cà phê nhỏ ở Đà Lạt
hoctienganh.pi,,vi,quiz luyện từ vựng
"Đặt lịch cắt tóc",booking,vi,
```

### 9.2. Luồng xử lý

1. **Phân tích hàng loạt:** mỗi dòng → Domain Profile + Idea Brief (song song).
2. **Duyệt nhanh:** bảng tổng hợp, người dùng tick chọn / sửa / bỏ.
3. **Build song song:** hàng đợi (queue) với giới hạn đồng thời theo gói và ngân sách.
4. **Gom bước USER:** các bước thủ công giống nhau (ví dụ đăng ký app trên Developer Portal) được gom thành **danh sách việc cần làm** để người dùng làm một lượt, kèm dữ liệu đã điền sẵn cho từng app.
5. **Báo cáo:** trạng thái từng app, chi phí, lỗi, việc còn chờ người dùng.

### 9.3. Quy tắc

- Mỗi app vẫn phải qua đủ kiểm thử; không "đi tắt" lên Mainnet.
- Chống spam: giới hạn số app/tài khoản/ngày; kiểm tra trùng lặp nội dung giữa các app để tránh app rác, ảnh hưởng uy tín người dùng và hệ sinh thái.
- Batch phải tạo app **khác biệt có ý nghĩa** (nội dung, tính năng), không nhân bản hàng loạt một app y hệt.

---

## 10. Tín dụng, thanh toán & mô hình kinh doanh

### 10.1. Credit

- Nạp credit bằng **Pi** qua luồng thanh toán User-to-App của Pi SDK (approve/complete phía server, lưu `paymentId` + `txid`).
- Sổ cái credit (ledger) **chỉ ghi thêm** (append-only), mọi giao dịch có mã tham chiếu.
- Hiển thị tỷ giá Pi ↔ credit rõ ràng tại thời điểm nạp.

### 10.2. Đơn vị tính phí (ví dụ minh họa — cần định giá thực tế)

| Hạng mục | Cách tính |
|---|---|
| Phân tích ý tưởng/domain | Cố định X credit/lần |
| Sinh Blueprint | Cố định |
| Build app | Theo số token AI thực dùng × hệ số mô hình |
| Chỉnh sửa qua chat | Theo token |
| Sinh hình ảnh | Theo ảnh |
| Hosting | Theo tháng / theo app |
| Skill trả phí | Giá do tác giả đặt + phí nền tảng |
| BYOK | Phí nền tảng thấp hoặc miễn phí theo gói |

### 10.3. Gói dịch vụ (đề xuất)

| Gói | Đối tượng | Quyền lợi |
|---|---|---|
| **Free / Thử** | Người mới | 1 app sandbox/testnet, credit tặng giới hạn, BYOK |
| **Creator** | Cá nhân | Vài app Mainnet, hosting, domain tùy chỉnh |
| **Pro** | Doanh nghiệp nhỏ | Nhiều app, analytics, ưu tiên hàng đợi |
| **Factory** | Agency/developer | Batch lớn, API, xuất mã nguồn, white-label |

### 10.4. Chia sẻ doanh thu Skill

- Tác giả Skill nhận tỷ lệ % credit mỗi lượt Skill được dùng trong build thành công.
- Rút về Pi qua luồng App-to-User (khi đủ điều kiện và tuân thủ quy định của Pi).

### 10.5. Minh bạch chi phí

- Báo giá trước khi chạy; cảnh báo khi đạt 80% ngân sách.
- Hoàn credit tự động khi lỗi thuộc về hệ thống.

---

## 11. Kiến trúc kỹ thuật

### 11.1. Sơ đồ tổng thể

```
┌───────────────── Pi Browser ─────────────────┐
│  Studio Web App (Next.js) + Pi SDK frontend  │
└───────────────┬──────────────────────────────┘
                │ HTTPS
┌───────────────▼──────────────────────────────┐
│ API Gateway / Backend (Node.js/TypeScript)   │
│  ├─ Auth service (xác thực token Pi /me)     │
│  ├─ Project & Pipeline service               │
│  ├─ Payment & Credit ledger service          │
│  ├─ Skill Registry service                   │
│  ├─ AI Orchestrator (durable workflows)      │
│  └─ Guide service (Guide Card, xác minh)     │
└──┬──────────┬───────────┬───────────┬────────┘
   │          │           │           │
 Postgres   Object      Queue/       Secret
 (dữ liệu)  storage     Workflow     vault
            (mã, ảnh)   engine      (API key)
   │
┌──▼───────────────────────────────────────────┐
│ Build Sandbox (container cô lập): sinh code, │
│ chạy test, build                             │
└──┬───────────────────────────────────────────┘
   │
┌──▼───────────────────────────────────────────┐
│ Hosting các app sinh ra (subdomain/tên miền  │
│ riêng, HTTPS, validation-key.txt tự động)    │
└──────────────────────────────────────────────┘
   ⇅  Pi Platform API (payments, /me) — Testnet & Mainnet tách biệt
   ⇅  AI Providers (System AI qua gateway + BYOK)
```

### 11.2. Stack đề xuất

| Lớp | Lựa chọn |
|---|---|
| Frontend Studio | Next.js (App Router), TypeScript, Tailwind, shadcn/ui |
| App được sinh | Next.js hoặc static + serverless functions (template chuẩn hóa để dễ bảo trì hàng loạt) |
| Backend | Node.js/TypeScript |
| CSDL | PostgreSQL |
| Lưu trữ | Object storage (mã nguồn, ảnh, artifact build) |
| Workflow | Durable workflow engine + hàng đợi |
| Sandbox | Container/microVM cô lập cho build & test |
| AI | AI Gateway (định tuyến, fallback, quan sát chi phí) + adapter BYOK |
| Quan sát | Log tập trung, tracing, metric chi phí AI theo dự án |

### 11.3. Tích hợp Pi SDK (khung chuẩn trong template)

Frontend:

```js
Pi.init({ version: "2.0", sandbox: process.env.NEXT_PUBLIC_PI_SANDBOX === "true" });

const auth = await Pi.authenticate(["username", "payments"], onIncompletePaymentFound);

Pi.createPayment(
  { amount, memo, metadata: { orderId } },
  {
    onReadyForServerApproval: (paymentId) => api.post("/payments/approve", { paymentId }),
    onReadyForServerCompletion: (paymentId, txid) => api.post("/payments/complete", { paymentId, txid }),
    onCancel: (paymentId) => { /* cập nhật đơn hàng */ },
    onError: (error, payment) => { /* log + thông báo */ },
  }
);
```

Backend (rút gọn):

```
POST /payments/approve  → gọi Pi API: POST /v2/payments/{paymentId}/approve   (Header: Authorization: Key <APP_API_KEY>)
POST /payments/complete → gọi Pi API: POST /v2/payments/{paymentId}/complete  { txid }
Xác thực người dùng     → gọi Pi API: GET /v2/me  (Header: Authorization: Bearer <accessToken>)
```

Yêu cầu:
- Luôn xác minh `accessToken` phía server, không tin dữ liệu người dùng từ frontend.
- Xử lý **thanh toán dở dang** (`onIncompletePaymentFound`) để không kẹt người dùng.
- API key Testnet/Mainnet tách biệt, chỉ nằm ở server.
- Idempotency cho approve/complete; ghi log đầy đủ.

### 11.4. Hosting app sinh ra

- Mỗi app có URL HTTPS riêng; hỗ trợ domain tùy chỉnh.
- Tự động phục vụ `validation-key.txt` theo yêu cầu của Developer Portal.
- Môi trường tách biệt: `preview` / `testnet` / `mainnet`.
- Rollback tức thì; sao lưu định kỳ.

---

## 12. Mô hình dữ liệu

```
User(id, pi_uid, username, plan, locale, created_at)
AIProviderConfig(id, user_id, mode[system|byok|hybrid], provider, encrypted_key_ref, spend_limit)
CreditLedger(id, user_id, delta, reason, ref_type, ref_id, pi_payment_id, txid, created_at)
Project(id, user_id, name, domain_pi, idea_brief_json, blueprint_json, status, network, created_at)
ProjectVersion(id, project_id, version, source_ref, changelog, created_by[ai|user], created_at)
PipelineRun(id, project_id, stage, step, type[AI|USER|VERIFY], state, evidence_json, started_at, ended_at)
GuideCard(id, skill_id, step_key, title, body_md, media, inputs_schema, verify_rule)
Skill(id, slug, type, author_id, license, price_credit, latest_version)
SkillVersion(id, skill_id, semver, manifest_json, package_ref, eval_score, status)
ProjectSkill(project_id, skill_version_id, params_json)
Deployment(id, project_id, env[preview|testnet|mainnet], url, version_id, status, created_at)
PiAppRegistration(id, project_id, network, app_name, api_key_ref, wallet_public_address, validated_at)
AppPayment(id, project_id, pi_payment_id, txid, amount, status, metadata_json)
BatchJob(id, user_id, input_ref, config_json, status, summary_json)
AIUsageLog(id, project_id, run_id, provider, model, tokens_in, tokens_out, cost_credit, created_at)
AuditLog(id, actor, action, target, payload_json, created_at)
```

---

## 13. Bảo mật, tuân thủ & kiểm duyệt nội dung

### 13.1. Bảo mật

- **Không bao giờ** yêu cầu/lưu passphrase ví, seed phrase của người dùng.
- API key Pi & khóa BYOK: mã hóa khi lưu (KMS/secret vault), chỉ truy cập phía server, có nhật ký truy cập.
- Build sandbox cô lập, không có quyền truy cập secret của người dùng khác.
- Quét mã sinh ra: lộ secret, dependency có lỗ hổng, cấu hình CORS/CSP.
- Giới hạn tần suất (rate limit), chống bot cho các endpoint tốn chi phí AI.
- Nhật ký kiểm toán cho mọi hành động liên quan Pi/credit.

### 13.2. Tuân thủ

- Tuân thủ **Pi Developer Terms**, **Pi Brand Guidelines** và quy định thanh toán của Pi (ví dụ: không trao đổi Pi lấy tiền pháp định trong app nếu bị cấm, không cờ bạc, không đầu cơ).
- Mỗi app sinh ra **bắt buộc** có Điều khoản sử dụng & Chính sách bảo mật (Content Skill `legal-tos-privacy` sinh nháp, người dùng chịu trách nhiệm cuối cùng).
- Tuân thủ pháp luật nơi người dùng hoạt động (ví dụ Việt Nam: bảo vệ dữ liệu cá nhân, thương mại điện tử).
- Làm rõ trách nhiệm: Studio là công cụ; chủ app chịu trách nhiệm về nội dung và hoạt động kinh doanh của app.

### 13.3. Kiểm duyệt nội dung

- Lọc ý tưởng & nội dung: lừa đảo, đa cấp, cờ bạc, nội dung người lớn, thù ghét, mạo danh tổ chức/cá nhân thật, vi phạm bản quyền.
- Kiểm tra mạo danh thương hiệu trong tên app/domain/logo.
- Quy trình báo cáo vi phạm và gỡ app.

---

## 14. Yêu cầu phi chức năng

| Hạng mục | Mục tiêu |
|---|---|
| Thời gian từ ý tưởng → bản preview | ≤ 15 phút cho app cơ bản |
| Tỷ lệ build thành công lần đầu | ≥ 90% với Skill chính thức |
| Độ sẵn sàng (Studio & hosting) | ≥ 99,5% |
| Tương thích | Pi Browser trên Android/iOS; viewport di động là ưu tiên |
| Khả năng mở rộng | Hàng nghìn pipeline đồng thời qua hàng đợi |
| Đa ngôn ngữ | vi, en (giai đoạn 1); mở rộng sau |
| Khả năng truy cập | Đạt các tiêu chí WCAG cơ bản cho app sinh ra |
| Quan sát | Theo dõi chi phí AI, lỗi, thời gian từng bước pipeline |

---

## 15. Lộ trình phát triển

### Giai đoạn 1 — MVP (≈ 8–10 tuần)

- Đăng nhập Pi, nạp credit bằng Pi (Testnet trước).
- Nhập 1 ý tưởng → Idea Brief → Blueprint → build → preview.
- 3 App-type Skill: `landing-portfolio`, `ecommerce-basic`, `donation`.
- Feature Skill: `pi-auth`, `pi-payment-u2a`.
- Guide Card cho đăng ký Testnet + validation key.
- System AI + BYOK (1–2 nhà cung cấp).

### Giai đoạn 2 — Mainnet & domain (≈ 6–8 tuần)

- Mainnet Readiness Checklist, quy trình chuyển Mainnet.
- Domain Skill & phân tích domain `.pi`; hướng dẫn gắn domain.
- Chỉnh sửa qua chat, quản lý phiên bản, rollback.
- Analytics cơ bản.

### Giai đoạn 3 — Factory & Marketplace (≈ 8–12 tuần)

- Batch Factory (CSV/Sheet), gom bước USER.
- Skill Marketplace, chia sẻ doanh thu, bộ eval công khai.
- Thêm App-type Skill: `booking`, `quiz-game`, `membership`, `directory`, `blog-cms`.
- API cho developer/agency.

### Giai đoạn 4 — Mở rộng

- App-to-User payments, tính năng cộng đồng.
- Tự động đề xuất cải tiến app dựa trên số liệu.
- Đa ngôn ngữ mở rộng, white-label.

---

## 16. Chỉ số đo lường (KPI)

| Nhóm | Chỉ số |
|---|---|
| Kích hoạt | % người dùng có app preview trong phiên đầu |
| Chuyển đổi pipeline | % app Testnet → Mainnet; thời gian trung vị mỗi giai đoạn |
| Bước USER | Tỷ lệ hoàn thành từng Guide Card; điểm rơi (drop-off) |
| Chất lượng | Tỷ lệ build pass lần đầu; số lỗi sau phát hành; điểm eval Skill |
| Kinh tế | Doanh thu credit; chi phí AI/app; biên lợi nhuận theo gói |
| Hệ sinh thái | Số Skill công khai; tỷ lệ tái sử dụng Skill; doanh thu tác giả |
| Giữ chân | Số app còn hoạt động sau 30/90 ngày; tần suất cập nhật |

---

## 17. Rủi ro & phương án xử lý

| Rủi ro | Ảnh hưởng | Phương án |
|---|---|---|
| Pi thay đổi SDK/quy trình Developer Portal/Mainnet | Pipeline lỗi | Process Skill có phiên bản; theo dõi thay đổi; cập nhật Guide Card tập trung |
| Cơ chế domain `.pi` chưa ổn định/khác dự kiến | Không gắn domain được | Thiết kế bước domain dạng plug-in; app vẫn chạy với URL thường |
| App rác hàng loạt | Uy tín bị ảnh hưởng, bị từ chối listing | Giới hạn batch, kiểm tra trùng lặp, ngưỡng chất lượng |
| Chi phí AI vượt dự kiến | Lỗ | Model router, cache, báo giá trước, ngân sách cứng |
| Lộ API key/BYOK | Mất an toàn | Vault, mã hóa, quyền tối thiểu, kiểm toán |
| Nội dung AI sai/vi phạm | Rủi ro pháp lý | Kiểm duyệt nhiều lớp, người dùng duyệt cuối |
| Người dùng kẹt ở bước thủ công | Bỏ cuộc | Guide Card trực quan, video, hỗ trợ chat AI ngay tại bước |
| Xung đột tên/thương hiệu | Pháp lý | Kiểm tra tên trước khi ra mắt (§1.2) |

---

## 18. Phụ lục

### 18.1. Mẫu Guide Card

```yaml
key: testnet.register_app
title: "Bước 4.2 — Tạo app trên Pi Developer Portal (Testnet)"
estimated_time: "3 phút"
steps:
  - "Mở Pi Browser, truy cập develop.pi"
  - "Chọn 'New App'"
  - "Dán tên app: {{project.app_name}}  [nút Copy]"
  - "Dán mô tả: {{project.short_desc}}  [nút Copy]"
  - "Chọn mạng: Pi Testnet"
  - "Bấm Submit"
media: [img/register-1.png, img/register-2.png]
inputs: []
confirm_button: "Tôi đã tạo xong"
verify: none           # bước sau (4.5) sẽ xác minh bằng API key
help_prompt: "Người dùng đang gặp khó ở bước tạo app trên Developer Portal..."
```

### 18.2. Mẫu prompt phân tích domain (rút gọn)

```
Vai trò: Bạn là chuyên gia phân tích sản phẩm cho hệ sinh thái Pi Network.
Đầu vào: domain = "{{domain}}", ngôn ngữ = "{{lang}}", ghi chú = "{{notes}}".
Nhiệm vụ:
1. Tách nghĩa domain (từ khóa, ngôn ngữ, ngành).
2. Xác định đối tượng người dùng tiềm năng trong cộng đồng Pi.
3. Đề xuất 3–5 concept app; mỗi concept gồm: tên, mô tả 1 câu, tính năng chính,
   cách sử dụng Pi (thanh toán/ủng hộ/thành viên), Skill gợi ý, độ phức tạp (1–5).
4. Cảnh báo nếu domain có nguy cơ vi phạm chính sách hoặc mạo danh thương hiệu.
Đầu ra: JSON theo schema DomainProfile.
```

### 18.3. Mainnet Readiness Checklist (gợi ý)

- [ ] App chạy ổn định trên Testnet, không lỗi nghiêm trọng trong N ngày
- [ ] Đã hoàn tất ít nhất một giao dịch Test-Pi thành công (approve → complete, có txid)
- [ ] Xử lý thanh toán dở dang, hủy, lỗi mạng
- [ ] Có Điều khoản sử dụng & Chính sách bảo mật, truy cập được từ app
- [ ] Không vi phạm Pi Developer Terms / Brand Guidelines
- [ ] Nội dung đã được người dùng duyệt cuối
- [ ] Hiển thị tốt trên Pi Browser di động
- [ ] API key & ví Mainnet được cấu hình riêng, không dùng chung với Testnet
- [ ] Hoàn tất các mục bắt buộc trong checklist của Developer Portal
- [ ] Tài khoản người dùng đáp ứng điều kiện của Pi cho Mainnet (người dùng tự thực hiện)
- [ ] Có kế hoạch hỗ trợ khách hàng (email/kênh liên hệ)
- [ ] Đã sao lưu và có phương án rollback

### 18.4. Bảng thuật ngữ

| Thuật ngữ | Giải thích |
|---|---|
| Pi Browser | Trình duyệt của Pi Network, nơi các Pi App chạy |
| Pi Developer Portal | Nơi đăng ký và cấu hình Pi App (`develop.pi`) |
| Pi SDK | Thư viện JavaScript để xác thực và thanh toán Pi |
| Testnet / Mainnet | Mạng thử nghiệm (Test-Pi) / mạng chính (Pi thật) |
| U2A / A2U | Thanh toán người dùng → app / app → người dùng |
| Validation key | Chuỗi xác minh quyền sở hữu URL app |
| BYOK | Bring Your Own Key — người dùng dùng khóa API AI của mình |
| Skill | Gói tri thức tái sử dụng để xây dựng app/tính năng |
| Blueprint | Kế hoạch xây dựng app tổ hợp từ các Skill |
| Guide Card | Thẻ hướng dẫn từng bước cho thao tác người dùng phải tự làm |

---

*Hết tài liệu.*
