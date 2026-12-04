<#
  Đồng bộ 2 chiều mã nguồn giữa máy này và GitHub.
    1. Kéo thay đổi mới nhất từ GitHub (rebase, tự cất tạm thay đổi chưa commit)
    2. Commit mọi thay đổi trên máy (nếu có)
    3. Đẩy lên GitHub  => GitHub Actions kiểm tra và tự deploy lên VPS

  Dùng:  .\sync.ps1                 (thông điệp commit tự động)
         .\sync.ps1 "Sửa trang chủ" (thông điệp tùy chọn)
#>
param([string]$Message)
# 'Continue': PowerShell 5.1 coi stderr của git/ssh/openssl là lỗi nếu đặt 'Stop'.
# Mọi lệnh ngoài đều được kiểm tra $LASTEXITCODE thủ công.
$ErrorActionPreference = 'Continue'
Set-Location $PSScriptRoot

function Invoke-Git { & git @args; if ($LASTEXITCODE -ne 0) { throw "git $($args -join ' ') thất bại" } }

$branch = (git rev-parse --abbrev-ref HEAD).Trim()

Write-Host "==> Kéo thay đổi từ GitHub ($branch)" -ForegroundColor Cyan
Invoke-Git fetch origin
$hasRemote = git ls-remote --heads origin $branch
if ($hasRemote) {
  git pull --rebase --autostash origin $branch
  if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Xung đột khi gộp. Sửa các file bị đánh dấu, rồi chạy: git add <file>; git rebase --continue; .\sync.ps1" -ForegroundColor Red
    exit 1
  }
}

Write-Host '==> Ghi nhận thay đổi trên máy' -ForegroundColor Cyan
Invoke-Git add -A
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
  # Chặn lỡ tay commit bí mật
  $danger = git diff --cached --name-only | Where-Object { $_ -match '(^|/)\.env(\.|$)(?!example)|\.pem$|\.key$|(^|/)\.data/|db\.json$' }
  if ($danger) {
    Write-Host "❌ Dừng: có file nhạy cảm trong danh sách commit:`n  $($danger -join "`n  ")" -ForegroundColor Red
    git reset -q
    exit 1
  }
  if (-not $Message) { $Message = "sync: $(Get-Date -Format 'yyyy-MM-dd HH:mm') từ $env:COMPUTERNAME" }
  Invoke-Git commit -q -m $Message
  git log -1 --oneline
} else {
  Write-Host '    Không có thay đổi mới trên máy.'
}

Write-Host '==> Đẩy lên GitHub' -ForegroundColor Cyan
Invoke-Git push -u origin $branch
Write-Host '✅ Đã đồng bộ.' -ForegroundColor Green
