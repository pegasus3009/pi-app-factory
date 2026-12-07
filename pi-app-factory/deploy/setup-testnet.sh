#!/usr/bin/env bash
# Bật bản Pi App Factory TESTNET chạy song song tại studio.<domain> (cổng 3001).
# Chạy 1 lần, sau setup-server.sh và ít nhất một lần deploy:
#   sudo bash /opt/pi-app-factory/app/deploy/setup-testnet.sh topfine.io
# Chạy lại an toàn: không ghi đè env-testnet đã có.
set -euo pipefail
DOMAIN="${1:-}"
[[ -z "$DOMAIN" ]] && { echo "Cách dùng: sudo bash setup-testnet.sh tenmien.com"; exit 1; }
[[ $EUID -ne 0 ]] && { echo "Cần chạy bằng root (sudo)."; exit 1; }
HERE="$(cd "$(dirname "$0")" && pwd)"
ENVT=/etc/pi-app-factory/env-testnet
DATAT=/var/lib/pi-app-factory-testnet

echo "==> Thư mục dữ liệu testnet"
mkdir -p "$DATAT"
chown -R piapp:piapp "$DATAT"
chmod 700 "$DATAT"

echo "==> File env testnet ($ENVT)"
if [[ ! -f "$ENVT" ]]; then
  sed -e "s#__DOMAIN__#$DOMAIN#g" \
      -e "s#__SESSION_SECRET__#$(openssl rand -hex 32)#" \
      -e "s#__ENCRYPTION_KEY__#$(openssl rand -hex 32)#" \
      "$HERE/env.production.example" | tr -d '\r' \
    | sed -e "s#^PORT=.*#PORT=3001#" \
          -e "s#^DATA_DIR=.*#DATA_DIR=$DATAT#" \
          -e "s#^PUBLIC_BASE_URL=.*#PUBLIC_BASE_URL=https://studio.$DOMAIN#" \
          -e "s#^APPS_BASE_DOMAIN=.*#APPS_BASE_DOMAIN=#" \
          -e "s#^PI_NETWORK=.*#PI_NETWORK=testnet#" \
          -e "s#^NEXT_PUBLIC_APP_NAME=.*#NEXT_PUBLIC_APP_NAME=\"Pi App Factory (Testnet)\"#" \
    > "$ENVT"
  chmod 600 "$ENVT"
  echo "    Đã tạo. Điền PI_API_KEY, PI_VALIDATION_KEY của app TESTNET trên Portal (App URL https://studio.$DOMAIN)."
else
  echo "    Đã có — giữ nguyên."
fi

echo "==> systemd"
cp "$HERE/pi-app-factory-testnet.service" /etc/systemd/system/pi-app-factory-testnet.service
systemctl daemon-reload
systemctl enable pi-app-factory-testnet >/dev/null
systemctl restart pi-app-factory-testnet

echo "==> nginx"
sed "s#__DOMAIN__#$DOMAIN#g" "$HERE/nginx-testnet.conf.template" | tr -d '\r' > /etc/nginx/sites-available/pi-app-factory-testnet
ln -sf /etc/nginx/sites-available/pi-app-factory-testnet /etc/nginx/sites-enabled/pi-app-factory-testnet
nginx -t && systemctl reload nginx

echo "==> Kiểm tra"
for i in $(seq 1 30); do
  curl -fsS -o /dev/null http://127.0.0.1:3001/api/me && { echo "✅ Bản testnet chạy tại https://studio.$DOMAIN"; exit 0; }
  sleep 1
done
echo "❌ Bản testnet chưa phản hồi:"; journalctl -u pi-app-factory-testnet -n 30 --no-pager; exit 1
