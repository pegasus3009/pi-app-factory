<#
  Kéo bản sao lưu mã hóa mới nhất từ repo GitHub về máy và giải mã.
  Dùng:  .\scripts\pull-backup.ps1 -Repo https://github.com/pegasus3009/pi-app-factory-backups.git
  Kết quả: .\backups\paf-<thời điểm>.tgz  (chứa db.json + file env — giữ kín)
  Lấy bản cũ hơn:  thêm -Ref <commit>  (xem danh sách: git -C .\backups\repo log --oneline)
#>
param(
  [Parameter(Mandatory = $true)][string]$Repo,
  [string]$Ref = 'main'
)
# 'Continue': PowerShell 5.1 coi stderr của git/ssh/openssl là lỗi nếu đặt 'Stop'.
# Mọi lệnh ngoài đều được kiểm tra $LASTEXITCODE thủ công.
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'backups'
$clone = Join-Path $out 'repo'
$key = Join-Path $env:USERPROFILE '.pi-app-factory\backup-key.pem'
$openssl = 'C:\Program Files\Git\mingw64\bin\openssl.exe'
if (-not (Test-Path $openssl)) { $openssl = (Get-Command openssl -ErrorAction Stop).Source }
if (-not (Test-Path $key)) { throw "Không thấy private key $key (tạo bằng scripts\new-backup-key.ps1)" }

New-Item -ItemType Directory -Force $out -ErrorAction Stop | Out-Null
if (Test-Path (Join-Path $clone '.git')) {
  git -C $clone fetch -q origin; if ($LASTEXITCODE -ne 0) { throw 'git fetch thất bại' }
} else {
  git clone -q $Repo $clone; if ($LASTEXITCODE -ne 0) { throw 'git clone thất bại' }
}
git -C $clone checkout -q $(if ($Ref -eq 'main') { 'origin/main' } else { $Ref }) -- paf-backup.tgz.cms LATEST.txt
if ($LASTEXITCODE -ne 0) { throw "Không lấy được bản sao lưu ở $Ref" }

$info = Get-Content (Join-Path $clone 'LATEST.txt') -Encoding UTF8
$info | Write-Host
$stamp = (($info | Select-Object -First 1) -split ':\s*', 2)[1].Trim()
$dest = Join-Path $out "paf-$stamp.tgz"
# openssl.exe không mở được đường dẫn có dấu tiếng Việt => dùng đường dẫn tương đối
Push-Location $clone
try {
  & $openssl cms -decrypt -binary -inform DER -in 'paf-backup.tgz.cms' -inkey $key -out "..\paf-$stamp.tgz"
  if ($LASTEXITCODE -ne 0) { throw 'Giải mã thất bại (sai khóa?)' }
} finally { Pop-Location }

$want = (($info | Select-String 'SHA-256') -split ':\s*', 2)[1].Trim()
$got = (Get-FileHash $dest -Algorithm SHA256).Hash.ToLower()
if ($want -and $want -ne $got) { throw "Sai checksum! mong đợi $want, nhận $got" }
Write-Host "✅ Đã giải mã: $dest (checksum khớp)" -ForegroundColor Green
