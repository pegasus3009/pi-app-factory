#!/usr/bin/env bash
# Sao lưu dữ liệu + file cấu hình (cần ENCRYPTION_KEY để giải mã API key đã lưu). Giữ 14 bản.
set -euo pipefail
DEST=/var/backups/pi-app-factory
mkdir -p "$DEST"
FILE="$DEST/paf-$(date +%Y%m%d-%H%M%S).tgz"
PATHS=(var/lib/pi-app-factory etc/pi-app-factory/env)
[[ -d /var/lib/pi-app-factory-testnet ]] && PATHS+=(var/lib/pi-app-factory-testnet)
[[ -f /etc/pi-app-factory/env-testnet ]] && PATHS+=(etc/pi-app-factory/env-testnet)
tar -czf "$FILE" -C / "${PATHS[@]}"
chmod 600 "$FILE"
ls -1t "$DEST"/paf-*.tgz | tail -n +15 | xargs -r rm -f
echo "$FILE"
