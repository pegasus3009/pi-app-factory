#!/usr/bin/env bash
# Cài đặt máy chủ lần đầu cho Pi App Factory (Ubuntu 22.04 / 24.04).
# Chạy với quyền root:  sudo bash setup-server.sh tenmien.com
set -euo pipefail

DOMAIN="${1:-}"
[[ -z "$DOMAIN" ]] && { echo "Cách dùng: sudo bash setup-server.sh tenmien.com"; exit 1; }
[[ $EUID -ne 0 ]] && { echo "Cần chạy bằng root (sudo)."; exit 1; }
HERE="$(cd "$(dirname "$0")" && pwd)"

echo "==> Cập nhật hệ thống & cài gói cần thiết"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates gnupg nginx ufw tar openssl

echo "==> Swap 2GB (tránh hết RAM khi build Next.js)"
if ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> Node.js 26 LTS"
if ! node -v 2>/dev/null | grep -q '^v26'; then
  curl -fsSL https://deb.nodesource.com/setup_26.x | bash -
  apt-get install -y nodejs
fi
node -v

echo "==> Người dùng hệ thống & thư mục"
id piapp &>/dev/null || useradd --system --create-home --home-dir /var/lib/piapp-home --shell /usr/sbin/nologin piapp
mkdir -p /opt/pi-app-factory/releases /var/lib/pi-app-factory /var/backups/pi-app-factory /etc/pi-app-factory /etc/ssl/cloudflare
chown -R piapp:piapp /var/lib/pi-app-factory
chmod 700 /var/lib/pi-app-factory /var/backups/pi-app-factory

echo "==> File cấu hình /etc/pi-app-factory/env"
if [[ ! -f /etc/pi-app-factory/env ]]; then
  sed -e "s#__DOMAIN__#$DOMAIN#g" \
      -e "s#__SESSION_SECRET__#$(openssl rand -hex 32)#" \
      -e "s#__ENCRYPTION_KEY__#$(openssl rand -hex 32)#" \
      "$HERE/env.production.example" | tr -d '\r' > /etc/pi-app-factory/env
  chmod 600 /etc/pi-app-factory/env
  echo "    Đã tạo (bí mật sinh ngẫu nhiên). Nhớ điền ANTHROPIC_API_KEY, PI_API_KEY."
else
  echo "    Đã có — giữ nguyên."
fi

echo "==> systemd service"
cp "$HERE/pi-app-factory.service" /etc/systemd/system/pi-app-factory.service
systemctl daemon-reload
systemctl enable pi-app-factory >/dev/null

echo "==> nginx"
{
  echo "# IP của Cloudflare — tự sinh bởi setup-server.sh"
  for ip in $(curl -fsSL https://www.cloudflare.com/ips-v4) $(curl -fsSL https://www.cloudflare.com/ips-v6); do
    echo "set_real_ip_from $ip;"
  done
  echo "real_ip_header CF-Connecting-IP;"
} > /etc/nginx/snippets/cloudflare-realip.conf
sed "s#__DOMAIN__#$DOMAIN#g" "$HERE/nginx.conf.template" | tr -d '\r' > /etc/nginx/sites-available/pi-app-factory
ln -sf /etc/nginx/sites-available/pi-app-factory /etc/nginx/sites-enabled/pi-app-factory
rm -f /etc/nginx/sites-enabled/default
if [[ ! -s /etc/ssl/cloudflare/origin.pem || ! -s /etc/ssl/cloudflare/origin.key ]]; then
  echo "    ⚠️  Chưa có chứng chỉ. Dán Cloudflare Origin Certificate vào:"
  echo "       /etc/ssl/cloudflare/origin.pem  và  /etc/ssl/cloudflare/origin.key"
  echo "       rồi chạy: sudo nginx -t && sudo systemctl reload nginx"
else
  chmod 600 /etc/ssl/cloudflare/origin.key
  nginx -t && systemctl reload nginx
fi

echo "==> Tường lửa"
ufw allow OpenSSH >/dev/null
ufw allow 'Nginx Full' >/dev/null
ufw --force enable >/dev/null
ufw status | head -5

echo "==> Sao lưu hằng ngày lúc 3:00"
install -m 755 "$HERE/backup.sh" /usr/local/bin/pi-app-factory-backup
echo "0 3 * * * root /usr/local/bin/pi-app-factory-backup >/dev/null 2>&1" > /etc/cron.d/pi-app-factory-backup

echo
echo "✅ Xong phần máy chủ. Việc tiếp theo:"
echo "   1. Dán chứng chỉ Origin của Cloudflare (nếu chưa)."
echo "   2. Sửa /etc/pi-app-factory/env (ANTHROPIC_API_KEY, PI_API_KEY…)."
echo "   3. Từ máy Windows chạy deploy\deploy.ps1 để đưa code lên."
