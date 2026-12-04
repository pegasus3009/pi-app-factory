<#
  Đưa Pi App Factory lên VPS từ máy Windows.
  Lần đầu:   .\deploy\deploy.ps1 -Server root@1.2.3.4 -Domain tenmien.com -Setup
  Các lần sau: .\deploy\deploy.ps1 -Server root@1.2.3.4
  Cần OpenSSH Client (có sẵn trên Windows 10/11) và nên dùng SSH key.
#>
param(
  [Parameter(Mandatory = $true)][string]$Server,
  [string]$Domain,
  [switch]$Setup,
  [int]$Port = 22
)
# 'Continue': PowerShell 5.1 coi stderr của git/ssh/openssl là lỗi nếu đặt 'Stop'.
# Mọi lệnh ngoài đều được kiểm tra $LASTEXITCODE thủ công.
$ErrorActionPreference = 'Continue'
$Project = Split-Path -Parent $PSScriptRoot
$Archive = Join-Path $env:TEMP 'paf-release.tgz'

if ($Setup -and -not $Domain) { throw 'Lần cài đặt đầu (-Setup) cần -Domain tenmien.com' }

Write-Host '==> Đóng gói mã nguồn' -ForegroundColor Cyan
if (Test-Path $Archive) { Remove-Item $Archive -Force }
# tar.exe của Windows không chdir được vào đường dẫn có dấu tiếng Việt => đứng sẵn trong thư mục dự án
Push-Location $Project
try {
  tar -czf $Archive `
    --exclude=./node_modules --exclude=./.next --exclude=./.data `
    --exclude=./.env --exclude=./.env.local --exclude=./tsconfig.tsbuildinfo .
  if ($LASTEXITCODE -ne 0) { throw 'Đóng gói thất bại' }
} finally { Pop-Location }
'{0:N1} MB' -f ((Get-Item $Archive).Length / 1MB) | Write-Host

Write-Host '==> Tải lên máy chủ' -ForegroundColor Cyan
scp -P $Port $Archive "$($Server):/tmp/paf-release.tgz"
if ($LASTEXITCODE -ne 0) { throw 'scp thất bại' }

# Người dùng không phải root thì chạy qua sudo
$sudo = if ($Server -like 'root@*') { '' } else { 'sudo ' }

if ($Setup) {
  Write-Host '==> Cài đặt máy chủ lần đầu' -ForegroundColor Cyan
  ssh -t -p $Port $Server "rm -rf /tmp/paf-deploy && mkdir -p /tmp/paf-deploy && tar -xzf /tmp/paf-release.tgz -C /tmp/paf-deploy ./deploy && ${sudo}bash /tmp/paf-deploy/deploy/setup-server.sh $Domain"
  if ($LASTEXITCODE -ne 0) { throw 'setup-server.sh thất bại' }
}

Write-Host '==> Build & khởi động trên máy chủ' -ForegroundColor Cyan
ssh -t -p $Port $Server "rm -rf /tmp/paf-deploy && mkdir -p /tmp/paf-deploy && tar -xzf /tmp/paf-release.tgz -C /tmp/paf-deploy ./deploy && ${sudo}bash /tmp/paf-deploy/deploy/remote-deploy.sh /tmp/paf-release.tgz"
if ($LASTEXITCODE -ne 0) { throw 'Deploy thất bại — xem log ở trên' }

Remove-Item $Archive -Force
Write-Host '✅ Hoàn tất' -ForegroundColor Green
