<#
  Tạo cặp khóa mã hóa sao lưu (chạy 1 lần trên máy Windows của bạn).
  - Private key: %USERPROFILE%\.pi-app-factory\backup-key.pem  (GIỮ BÍ MẬT, cất thêm 1 bản ở nơi an toàn)
  - Chứng chỉ công khai: %USERPROFILE%\.pi-app-factory\backup-cert.pem  (đưa lên VPS)
  Mất private key = không mở được bản sao lưu nào.
#>
# 'Continue': PowerShell 5.1 coi stderr của git/ssh/openssl là lỗi nếu đặt 'Stop'.
# Mọi lệnh ngoài đều được kiểm tra $LASTEXITCODE thủ công.
$ErrorActionPreference = 'Continue'
$openssl = 'C:\Program Files\Git\mingw64\bin\openssl.exe'
if (-not (Test-Path $openssl)) { $openssl = (Get-Command openssl -ErrorAction Stop).Source }
$dir = Join-Path $env:USERPROFILE '.pi-app-factory'
$key = Join-Path $dir 'backup-key.pem'
$cert = Join-Path $dir 'backup-cert.pem'
New-Item -ItemType Directory -Force $dir -ErrorAction Stop | Out-Null
if (Test-Path $key) { Write-Host "Đã có khóa: $key (không tạo lại)."; exit 0 }
& $openssl req -x509 -newkey rsa:4096 -nodes -days 36500 -subj '/CN=pi-app-factory-backup' -keyout $key -out $cert 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Tạo khóa thất bại' }
Write-Host "✅ Private key (giữ bí mật): $key" -ForegroundColor Green
Write-Host "✅ Chứng chỉ công khai (đưa lên VPS): $cert" -ForegroundColor Green
