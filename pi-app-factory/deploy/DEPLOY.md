# Triển khai Pi App Factory lên VPS

Mô hình: **Cloudflare (DNS + HTTPS + chống DDoS) → nginx → Next.js (systemd)** trên một VPS Ubuntu.

```
Người dùng ──HTTPS──> Cloudflare ──HTTPS (Origin cert)──> nginx :443 ──> Next.js 127.0.0.1:3000
                       tenmien.com          → Pi App Factory
                       <slug>.tenmien.com   → app sinh ra (Mainnet)
                       <slug>-test.tenmien.com → app sinh ra (Testnet)
```

| Trên máy chủ | Đường dẫn |
|---|---|
| Mã nguồn (bản đang chạy) | `/opt/pi-app-factory/app` → symlink tới `/opt/pi-app-factory/releases/<thời điểm>` |
| Dữ liệu | `/var/lib/pi-app-factory/db.json` |
| Cấu hình & bí mật | `/etc/pi-app-factory/env` (chỉ root đọc) |
| Sao lưu | `/var/backups/pi-app-factory/` (3:00 hằng ngày + trước mỗi lần deploy, giữ 14 bản) |
| Dịch vụ | `pi-app-factory.service` (chạy bằng user `piapp`) |

## 1. Chuẩn bị

- **VPS**: Ubuntu 24.04 (hoặc 22.04), tối thiểu 2 vCPU / 2 GB RAM / 25 GB ổ đĩa. Nên chọn vùng **Singapore**.
- **Tên miền** (ví dụ `tenmien.com`) và tài khoản **Cloudflare** miễn phí.
- **SSH key** trên máy Windows (để không phải gõ mật khẩu nhiều lần):

```powershell
ssh-keygen -t ed25519
```

```powershell
type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh root@IP_VPS "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"
```

## 2. Cấu hình Cloudflare

1. **Add a domain** → nhập `tenmien.com` → gói Free → đổi nameserver tại nơi mua tên miền theo hướng dẫn của Cloudflare.
2. **DNS → Records**, thêm 2 bản ghi, đều bật **Proxied** (đám mây màu cam):
   - `A` | `@` | `IP_VPS`
   - `A` | `*` | `IP_VPS`
3. **SSL/TLS → Overview**: chọn **Full (strict)**.
4. **SSL/TLS → Origin Server → Create Certificate**: giữ mặc định (hostnames `tenmien.com`, `*.tenmien.com`, 15 năm) → **Create**. Giữ trang này mở, bước 4 sẽ dán hai khối *Origin Certificate* và *Private Key* lên máy chủ.

> Chứng chỉ miễn phí của Cloudflare phủ `*.tenmien.com` (một cấp). Vì vậy app sinh ra dùng `<slug>.tenmien.com`, không dùng `<slug>.apps.tenmien.com`.

## 3. Cài đặt máy chủ + deploy lần đầu

Trong PowerShell, tại thư mục `pi-app-factory`:

```powershell
.\deploy\deploy.ps1 -Server root@IP_VPS -Domain tenmien.com -Setup
```

Script sẽ: đóng gói mã nguồn → tải lên → cài Node 26, nginx, tường lửa, swap, user `piapp`, systemd, sao lưu tự động → tạo `/etc/pi-app-factory/env` với `SESSION_SECRET`/`ENCRYPTION_KEY` ngẫu nhiên → `npm ci` + `build` → khởi động.

Nếu đăng nhập bằng user thường thay cho root (ví dụ `ubuntu@IP_VPS`), script tự dùng `sudo` và sẽ hỏi mật khẩu sudo.

## 4. Dán chứng chỉ Origin

```powershell
ssh root@IP_VPS
```

Trên máy chủ:

```bash
nano /etc/ssl/cloudflare/origin.pem   # dán "Origin Certificate", Ctrl+O, Enter, Ctrl+X
nano /etc/ssl/cloudflare/origin.key   # dán "Private Key"
chmod 600 /etc/ssl/cloudflare/origin.key
nginx -t && systemctl reload nginx
```

Mở `https://tenmien.com` để kiểm tra.

## 5. Điền khóa dịch vụ

```bash
nano /etc/pi-app-factory/env
systemctl restart pi-app-factory
```

| Biến | Ý nghĩa |
|---|---|
| `ANTHROPIC_API_KEY` | AI hệ thống (Claude). Để trống nếu chỉ cho người dùng dùng khóa riêng (BYOK) |
| `PI_API_KEY` | API key của Pi App Factory trên Pi Developer Portal, để nhận nạp credit bằng Pi |
| `NEXT_PUBLIC_PI_SANDBOX` | `true` khi thử trên trình duyệt thường với Pi Sandbox. **Đổi biến này phải deploy lại** (nhúng lúc build) |
| `ALLOW_DEV_LOGIN` | Chỉ bật **tạm thời** để thử ngoài Pi Browser: khi bật, ai cũng đăng nhập được bằng tên bất kỳ |
| `ENCRYPTION_KEY` | **Không bao giờ đổi** sau khi đã có dữ liệu: API key đã lưu sẽ không giải mã được nữa |

Máy chủ **từ chối khởi động** nếu `SESSION_SECRET` hoặc `ENCRYPTION_KEY` để mặc định hay ngắn hơn 32 ký tự.

## 6. Đăng ký Pi App Factory trên Pi Developer Portal

Trong Pi Browser, mở `develop.pi` → tạo app → App URL: `https://tenmien.com` → lấy **API key** dán vào `PI_API_KEY` (bước 5).
Các app người dùng tạo ra sẽ tự có URL `https://<slug>-test.tenmien.com` (Testnet) và `https://<slug>.tenmien.com` (Mainnet), kèm `validation-key.txt` ở gốc.

## 7. Cập nhật phiên bản mới

```powershell
.\deploy\deploy.ps1 -Server root@IP_VPS
```

Mỗi lần deploy: sao lưu dữ liệu → build bản mới ở thư mục riêng → chuyển sang bản mới → kiểm tra phản hồi. **Nếu bản mới không chạy, script tự quay về bản cũ.** Giữ 3 bản gần nhất.

## 8. Vận hành

| Việc | Lệnh (trên máy chủ) |
|---|---|
| Xem log trực tiếp | `journalctl -u pi-app-factory -f` |
| Trạng thái / khởi động lại | `systemctl status pi-app-factory` / `systemctl restart pi-app-factory` |
| Quay lui thủ công | `ls /opt/pi-app-factory/releases` → `ln -sfn /opt/pi-app-factory/releases/<bản cũ> /opt/pi-app-factory/app && systemctl restart pi-app-factory` |
| Sao lưu ngay | `pi-app-factory-backup` |
| Khôi phục bản sao lưu | `systemctl stop pi-app-factory && tar -xzf /var/backups/pi-app-factory/<file>.tgz -C / && systemctl start pi-app-factory` |

**Bản sao lưu ngoài máy chủ**: xem mục 10 (VPS tự đẩy bản mã hóa lên GitHub mỗi ngày).

Bản sao lưu chứa cả `ENCRYPTION_KEY` và API key đã mã hóa. Hãy cất giữ cẩn thận.

## 9. Tự deploy từ GitHub (sau mỗi lần push lên `main`)

1. Tạo SSH key **riêng cho GitHub Actions** trên máy Windows (không đặt passphrase):

```powershell
ssh-keygen -t ed25519 -N '""' -C github-actions -f $env:USERPROFILE\.ssh\paf_actions
```

```powershell
type $env:USERPROFILE\.ssh\paf_actions.pub | ssh root@IP_VPS "cat >> ~/.ssh/authorized_keys"
```

2. Lấy known_hosts của VPS:

```powershell
ssh-keyscan -H IP_VPS
```

3. Trên GitHub → repo `pi-app-factory` → **Settings → Secrets and variables → Actions → New repository secret**, tạo:
   - `VPS_HOST`: IP của VPS
   - `VPS_USER`: `root`
   - `VPS_SSH_KEY`: toàn bộ nội dung file `paf_actions` (private key)
   - `VPS_KNOWN_HOSTS`: kết quả bước 2

Từ đó mọi lần `.\sync.ps1` (hay push hoặc sửa trên GitHub) vào `main` sẽ chạy kiểm tra → deploy. Theo dõi ở tab **Actions**. Khi chưa có secrets, bước deploy tự bỏ qua, chỉ chạy kiểm tra.

> `deploy.ps1` vẫn dùng được để deploy tay từ máy (ví dụ lần đầu với `-Setup`).

## 10. Sao lưu mã hóa lên GitHub

1. Trên Windows, tạo cặp khóa (một lần). **Private key không bao giờ rời máy bạn.** Hãy cất thêm một bản ở nơi an toàn, vì mất nó là không mở được bản sao lưu nào:

```powershell
.\scripts\new-backup-key.ps1
```

2. Đưa **chứng chỉ công khai** lên VPS và cấu hình:

```powershell
scp $env:USERPROFILE\.pi-app-factory\backup-cert.pem root@IP_VPS:/tmp/backup-cert.pem
```

```powershell
ssh -t root@IP_VPS "bash /opt/pi-app-factory/app/deploy/setup-backup-repo.sh git@github.com:pegasus3009/pi-app-factory-backups.git /tmp/backup-cert.pem"
```

   Script in ra một public key: thêm nó vào repo `pi-app-factory-backups` → **Settings → Deploy keys → Add deploy key**, tick **Allow write access**, rồi nhấn Enter để script đẩy bản sao lưu đầu tiên.

3. Từ đó VPS đẩy bản sao lưu lúc 3:15 hằng ngày và trước mỗi lần deploy. Nếu dữ liệu không đổi thì bỏ qua.

4. Kéo bản mới nhất về máy và giải mã (kiểm tra cả checksum):

```powershell
.\scripts\pull-backup.ps1 -Repo https://github.com/pegasus3009/pi-app-factory-backups.git
```

   Muốn lấy bản cũ hơn: `git -C .\backups\repo log --oneline`, rồi thêm `-Ref <commit>`. File giải mã nằm ở `backups\`, thư mục này không bao giờ được commit.

## Lưu ý

- Trong lúc restart (deploy), các bước AI đang chạy dở sẽ bị ngắt. Người dùng bấm **Chạy lại** ở bước đó.
- Muốn chỉ cho Cloudflare truy cập vào máy chủ (chặn truy cập thẳng IP), có thể giới hạn cổng 443 trong `ufw` theo dải IP của Cloudflare (`https://www.cloudflare.com/ips/`). nginx hiện đã từ chối mọi host lạ.
- Subdomain dành riêng cho Factory, không cấp cho app: `www, api, admin, studio, app, mail, static, cdn, a`.

## 11. Chạy song song bản Testnet (studio.tenmien.com)

Mỗi app trên Pi Developer Portal cần một URL riêng. Vì vậy Factory chạy **2 bản trên cùng VPS, dùng chung một bản build**:

| | Testnet | Mainnet |
|---|---|---|
| Domain (App URL trên Portal) | `https://studio.tenmien.com` | `https://tenmien.com` |
| Dịch vụ | `pi-app-factory-testnet` (cổng 3001) | `pi-app-factory` (cổng 3000) |
| Cấu hình | `/etc/pi-app-factory/env-testnet` | `/etc/pi-app-factory/env` |
| Dữ liệu | `/var/lib/pi-app-factory-testnet` | `/var/lib/pi-app-factory` |
| App người dùng tạo ra | xem tại `studio.tenmien.com/a/<slug>` (chạy trong **CSP sandbox**) | `<slug>.tenmien.com`, `<slug>-test.tenmien.com` |

Bật bản testnet (1 lần, sau khi đã deploy):

```bash
sudo bash /opt/pi-app-factory/app/deploy/setup-testnet.sh tenmien.com
nano /etc/pi-app-factory/env-testnet   # PI_API_KEY, PI_VALIDATION_KEY của app TESTNET; ANTHROPIC_API_KEY nếu cần
systemctl restart pi-app-factory-testnet
```

Bản chính chuyển sang mainnet khi app Mainnet trên Portal đã sẵn sàng: trong `/etc/pi-app-factory/env` đặt `PI_NETWORK=mainnet`, `PI_API_KEY` và `PI_VALIDATION_KEY` của app **Mainnet**, rồi `systemctl restart pi-app-factory`.

### Cô lập app sinh ra khỏi Studio (bảo mật)

App người dùng tạo ra là mã tuỳ ý, nên **không bao giờ được chạy trên origin của Studio** (nơi lưu phiên đăng nhập):

- Bản chính (`APPS_BASE_DOMAIN=tenmien.com`): app chạy ở `<slug>.tenmien.com`. Mọi đường dẫn `/a/<slug>` trên `tenmien.com` hay `studio.tenmien.com` tự chuyển hướng (308) sang subdomain của app. Trên subdomain của app chỉ gọi được backend thanh toán của chính app đó.
- Bản testnet (`APPS_BASE_DOMAIN` trống): `/a/<slug>` được phục vụ kèm header `Content-Security-Policy: sandbox …`. Trình duyệt coi app là origin `null`, không đọc được cookie/localStorage của Studio. Dữ liệu `localStorage` của app khi đó chỉ nằm trong RAM (mất khi tải lại trang). Để app lưu dữ liệu bền và đăng ký được với Pi (validation key ở gốc domain), hãy xem app trên subdomain của bản chính.
- `APPS_PATH_SANDBOX=false` tắt sandbox — **không khuyến nghị**, chỉ dùng khi chạy thử trên máy.

### Quản trị theo Pi UID

Pi UID là định danh **riêng theo từng app Pi**: token lấy từ app Pi khác sẽ cho UID khác. Factory đánh dấu tài khoản trùng tên nhưng khác UID là «bí danh» và không cấp quyền quản trị cho nó. Để chắc chắn tuyệt đối, xem UID của bạn ở trang **AI & Credit** (trên từng bản Testnet/Mainnet), rồi đặt `ADMIN_PI_UIDS=uid1,uid2` trong env và khởi động lại.

### Credit

- `CREDITS_PER_PI_TESTNET` mặc định `0`: Test-π vẫn thanh toán thử được nhưng không đổi ra credit (credit trả chi phí AI thật).
- Mỗi lời gọi AI hệ thống **giữ chỗ trước chi phí tối đa** của bước đó (token vào ước tính + trần token ra), trừ chi phí thật rồi trả phần dư. `MAX_CONCURRENT_AI` (mặc định 3) giới hạn số tác vụ chạy song song mỗi người; `CREDIT_OVERDRAFT` (mặc định 0) cho phép âm tối đa.

Mỗi lần deploy, `remote-deploy.sh` khởi động lại cả hai bản. Sao lưu hằng ngày gồm cả dữ liệu và env của bản testnet. Cloudflare: bản ghi `*` đã phủ `studio`, chứng chỉ Origin `*.tenmien.com` dùng được luôn.
