# Pi App Studio / Pi App Factory

| Thư mục | Nội dung |
|---|---|
| [`PI_APP_STUDIO_SPEC.md`](PI_APP_STUDIO_SPEC.md) | Tài liệu đặc tả sản phẩm |
| [`pi-app-factory/`](pi-app-factory/README.md) | Mã nguồn web app (Next.js) |
| [`pi-app-factory/deploy/`](pi-app-factory/deploy/DEPLOY.md) | Triển khai lên VPS |
| [`docs/AUDIT-2026-12.md`](docs/AUDIT-2026-12.md) | Rà soát toàn diện & đề xuất nâng cấp (12/2026) |
| [`sync.ps1`](sync.ps1) | Đồng bộ 2 chiều mã nguồn máy ↔ GitHub |
| [`scripts/`](scripts) | Tạo khóa & kéo bản sao lưu dữ liệu về máy |

## Dòng chảy đồng bộ

```
        MÃ NGUỒN (2 chiều)                          DỮ LIỆU (1 chiều, mã hóa)
 Máy Windows ⇄ GitHub repo (private) ─push main─▶ GitHub Actions ─deploy─▶ VPS
   sync.ps1      pi-app-factory                    (kiểm tra + build)       │
                                                                            │ 3:15 hằng ngày
 Máy Windows ◀── pull-backup.ps1 ── GitHub repo pi-app-factory-backups ◀────┘
 (giải mã bằng private key của bạn)  (chỉ chứa file .cms đã mã hóa)
```

- **Mã nguồn**: sửa ở máy hoặc trực tiếp trên GitHub, đều được. Chạy `.\sync.ps1` để kéo về và đẩy lên. Mỗi lần push lên `main`, GitHub Actions kiểm tra (tsc, eslint, build), rồi tự deploy lên VPS. Nếu bản mới lỗi, VPS tự quay về bản cũ.
- **Dữ liệu** (`db.json`, có cả API key đã mã hóa và số dư credit): **chỉ VPS ghi**. VPS mã hóa bản sao lưu bằng chứng chỉ công khai của bạn rồi đẩy lên repo sao lưu. Mỗi commit là một phiên bản. Chỉ private key trên máy bạn mới giải mã được. Dữ liệu không bao giờ đi ngược từ máy lên VPS một cách tự động, để tránh ghi đè giao dịch thật. Khi cần khôi phục, làm thủ công theo [DEPLOY.md](pi-app-factory/deploy/DEPLOY.md#8-vận-hành).

## Dùng hằng ngày

```powershell
.\sync.ps1 "Mô tả thay đổi"
```

`sync.ps1` dừng lại nếu phát hiện file nhạy cảm (`.env`, `.pem`, `.key`, `db.json`) sắp bị commit.
