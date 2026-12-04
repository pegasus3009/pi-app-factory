#!/usr/bin/env bash
# Cấu hình sao lưu mã hóa lên GitHub (chạy 1 lần, root).
#   sudo bash setup-backup-repo.sh git@github.com:pegasus3009/pi-app-factory-backups.git /tmp/backup-cert.pem
# backup-cert.pem: chứng chỉ CÔNG KHAI tạo bằng scripts/new-backup-key.ps1 trên máy Windows.
set -euo pipefail
REMOTE="${1:-}"; CERT_SRC="${2:-}"
[[ -n "$REMOTE" && -f "$CERT_SRC" ]] || { echo "Cách dùng: sudo bash setup-backup-repo.sh <git-ssh-url> <backup-cert.pem>"; exit 1; }
[[ $EUID -ne 0 ]] && { echo "Cần chạy bằng root (sudo)."; exit 1; }
HERE="$(cd "$(dirname "$0")" && pwd)"
CONF=/etc/pi-app-factory
REPO_DIR=/var/lib/pi-app-factory-backup-repo

apt-get install -y -qq git openssl >/dev/null
grep -q "BEGIN CERTIFICATE" "$CERT_SRC" || { echo "File không phải chứng chỉ (cert). KHÔNG đưa private key lên máy chủ!"; exit 1; }
install -m 644 "$CERT_SRC" "$CONF/backup-cert.pem"

if [[ ! -f "$CONF/backup-deploy-key" ]]; then
  ssh-keygen -q -t ed25519 -N "" -C "pi-app-factory-backup@$(hostname)" -f "$CONF/backup-deploy-key"
fi
chmod 600 "$CONF/backup-deploy-key"

echo
echo "==> Thêm public key sau làm Deploy key CÓ QUYỀN GHI (Allow write access) cho repo sao lưu:"
echo "    GitHub → repo → Settings → Deploy keys → Add deploy key"
echo
cat "$CONF/backup-deploy-key.pub"
echo
read -r -p "Đã thêm xong? Nhấn Enter để tiếp tục… " _ || true

export GIT_SSH_COMMAND="ssh -i $CONF/backup-deploy-key -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"
if [[ ! -d "$REPO_DIR/.git" ]]; then
  rm -rf "$REPO_DIR"
  if ! git clone -q "$REMOTE" "$REPO_DIR" 2>/dev/null; then
    mkdir -p "$REPO_DIR" && git -C "$REPO_DIR" init -q -b main && git -C "$REPO_DIR" remote add origin "$REMOTE"
  fi
fi
git -C "$REPO_DIR" checkout -q -B main 2>/dev/null || true
chmod 700 "$REPO_DIR"

install -m 755 "$HERE/backup-to-git.sh" /usr/local/bin/pi-app-factory-backup-to-git
echo "15 3 * * * root /usr/local/bin/pi-app-factory-backup-to-git >> /var/log/pi-app-factory-backup.log 2>&1" > /etc/cron.d/pi-app-factory-backup-git

echo "==> Thử đẩy bản sao lưu đầu tiên"
/usr/local/bin/pi-app-factory-backup
/usr/local/bin/pi-app-factory-backup-to-git
echo "✅ Mỗi ngày 3:15 máy chủ sẽ đẩy bản sao lưu mã hóa lên $REMOTE"
