#!/usr/bin/env bash
# Đẩy bản sao lưu MÃ HÓA lên repo GitHub private riêng (chạy sau pi-app-factory-backup).
# Mã hóa bằng chứng chỉ công khai (OpenSSL CMS, AES-256): máy chủ chỉ mã hóa được,
# chỉ private key trên máy của bạn mới giải mã được. Lịch sử git = các phiên bản sao lưu.
set -euo pipefail
CONF=/etc/pi-app-factory
REPO_DIR=/var/lib/pi-app-factory-backup-repo
CERT="$CONF/backup-cert.pem"
KEY="$CONF/backup-deploy-key"
[[ -f "$CERT" && -f "$KEY" && -d "$REPO_DIR/.git" ]] || { echo "Chưa chạy setup-backup-repo.sh"; exit 1; }

LATEST="$(ls -1t /var/backups/pi-app-factory/paf-*.tgz | head -1)"
[[ -n "$LATEST" ]] || { echo "Chưa có bản sao lưu nào"; exit 1; }

export GIT_SSH_COMMAND="ssh -i $KEY -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"
cd "$REPO_DIR"
git pull -q --rebase origin main 2>/dev/null || true

# Mã hóa CMS cho kết quả khác nhau mỗi lần => so checksum bản gốc để tránh commit trùng
SUM="$(sha256sum "$LATEST" | cut -d' ' -f1)"
if [[ -f LATEST.txt ]] && grep -q "$SUM" LATEST.txt; then echo "Bản sao lưu chưa đổi — bỏ qua"; exit 0; fi

openssl cms -encrypt -binary -aes256 -in "$LATEST" -outform DER -out paf-backup.tgz.cms "$CERT"
{
  echo "Thời điểm sao lưu: $(basename "$LATEST" .tgz | sed 's/^paf-//')"
  echo "Kích thước gốc:    $(stat -c %s "$LATEST") byte"
  echo "SHA-256 gốc:       $(sha256sum "$LATEST" | cut -d' ' -f1)"
  echo "Máy chủ:           $(hostname)"
} > LATEST.txt

git add paf-backup.tgz.cms LATEST.txt
if git diff --cached --quiet; then echo "Không có thay đổi"; exit 0; fi
git -c user.name="Pi App Factory VPS" -c user.email="vps@pi-app-factory.local" \
  commit -q -m "backup $(basename "$LATEST" .tgz)"
git push -q origin HEAD:main
echo "✅ Đã đẩy $(basename "$LATEST") lên repo sao lưu"
