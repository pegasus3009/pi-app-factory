#!/usr/bin/env bash
# Chạy trên máy chủ (root): giải nén bản mới, cài, build, chuyển symlink, khởi động lại.
# Mỗi bản nằm ở /opt/pi-app-factory/releases/<thời điểm>; giữ 3 bản gần nhất để quay lui.
set -euo pipefail
ARCHIVE="${1:-/tmp/paf-release.tgz}"
ROOT=/opt/pi-app-factory
REL="$ROOT/releases/$(date +%Y%m%d-%H%M%S)"
PREV="$(readlink -f "$ROOT/app" 2>/dev/null || true)"

[[ -f /etc/pi-app-factory/env ]] || { echo "Chưa chạy setup-server.sh"; exit 1; }

echo "==> Sao lưu dữ liệu trước khi deploy"
/usr/local/bin/pi-app-factory-backup || true
[[ -x /usr/local/bin/pi-app-factory-backup-to-git ]] && { /usr/local/bin/pi-app-factory-backup-to-git || echo "⚠️  Chưa đẩy được sao lưu lên GitHub (vẫn tiếp tục deploy)"; }

echo "==> Giải nén vào $REL"
mkdir -p "$REL"
tar -xzf "$ARCHIVE" -C "$REL"
cd "$REL"

echo "==> npm ci"
npm ci --no-audit --no-fund

echo "==> Build (nạp biến môi trường production)"
set -a; . /etc/pi-app-factory/env; set +a
NEXT_TELEMETRY_DISABLED=1 npm run build
chown -R piapp:piapp "$REL"

echo "==> Chuyển sang bản mới & khởi động lại"
ln -sfn "$REL" "$ROOT/app"
systemctl restart pi-app-factory
# Bản testnet (studio.<domain>) dùng chung bản build, nếu đã bật bằng setup-testnet.sh
systemctl is-enabled --quiet pi-app-factory-testnet 2>/dev/null && systemctl restart pi-app-factory-testnet

ok=0
for i in $(seq 1 30); do
  if curl -fsS -o /dev/null http://127.0.0.1:3000/; then ok=1; break; fi
  sleep 1
done
if [[ $ok -ne 1 ]]; then
  echo "❌ Bản mới không phản hồi. Log:"
  journalctl -u pi-app-factory -n 40 --no-pager || true
  if [[ -n "$PREV" && -d "$PREV" ]]; then
    echo "==> Quay lui về $PREV"
    ln -sfn "$PREV" "$ROOT/app"
    systemctl restart pi-app-factory
    systemctl is-enabled --quiet pi-app-factory-testnet 2>/dev/null && systemctl restart pi-app-factory-testnet
  fi
  exit 1
fi

ls -1dt "$ROOT"/releases/* | tail -n +4 | xargs -r rm -rf
rm -f "$ARCHIVE"
echo "✅ Đã deploy $(basename "$REL")"
