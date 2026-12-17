# PowerShell 7. Build all three deliverables from one checked working tree.
param([string]$OutputDirectory)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$version = (Get-Content -Raw -LiteralPath "$root\package.json" | ConvertFrom-Json).version
if (!$OutputDirectory) {
  $OutputDirectory = Join-Path $env:LOCALAPPDATA "IronGravityBuild\releases\$version-$([guid]::NewGuid().ToString('N'))"
}
$out = [IO.Path]::GetFullPath($OutputDirectory)
if (Test-Path -LiteralPath $out) {throw "Choose a new release folder: $out"}
New-Item -ItemType Directory -Path $out | Out-Null
Push-Location -LiteralPath $root
try {
  node tools/build-pages.mjs --check
  if ($LASTEXITCODE) {throw 'Run npm run build first'}
  $exe = Join-Path $out '铁引力.exe'
  & "$root\desktop\build.ps1" -Output $exe -Test
  $offline = Join-Path $out "铁引力-v$version-离线版.zip"
  $cards = Join-Path $out "铁引力-v$version-动作图册.zip"
  $files = @('sw.js','serve.cmd','tools/serve.mjs','LICENSE','LICENSE-CONTENT.md','docs/licenses/body-muscles-LICENSE.txt','robots.txt','sitemap.xml')
  $files += @(Get-ChildItem -File *.html | ForEach-Object { $_.Name })
  $files += @(Get-ChildItem -File assets -Recurse | ForEach-Object { [IO.Path]::GetRelativePath($root,$_.FullName).Replace('\','/') })
  $zip = [IO.Compression.ZipFile]::Open($offline,[IO.Compression.ZipArchiveMode]::Create)
  try {
    foreach ($file in $files) {
      $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $root $file),$file)
    }
    $text = [IO.StreamWriter]::new($zip.CreateEntry('使用说明.txt').Open(),[Text.UTF8Encoding]::new($false))
    try {
      $text.WriteLine("铁引力 v$version")
      $text.WriteLine('请完整解压后双击 index.html。已安装 Node.js 20 或更高版本时也可运行 serve.cmd 以固定地址访问。')
      $text.WriteLine('数据仅保存在当前浏览器。换地址、换设备前，在原地址打开训练日志，导出 JSON 后核对备份。请妥善保管明文文件。')
      $text.WriteLine('在数据管理中选择“检查与导入备份”，核对勾选的类别并确认。可选的本机恢复点只保留最近 5 份，清理站点数据也会清除恢复点。')
      $text.WriteLine('计时动作可输入秒数，预填重量不单独计入训练。视频与外部文献需要联网。动作图解仅作示意。')
      $text.WriteLine('代码及内容许可见 LICENSE、LICENSE-CONTENT.md 和 docs/licenses。')
    } finally { $text.Dispose() }
  } finally { $zip.Dispose() }
  $cardDir = Join-Path $out 'cards'
  node tools/art/studio-cards.mjs $cardDir
  if ($LASTEXITCODE) {throw 'Failed to generate cards'}
  [IO.Compression.ZipFile]::CreateFromDirectory($cardDir,$cards)
  node tools/build-pages.mjs --check
  if ($LASTEXITCODE) {throw 'Build changed while packaging'}
  Get-FileHash -Algorithm SHA256 -LiteralPath $exe,$offline,$cards | ForEach-Object {
    $_.Hash.ToLowerInvariant() + '  ' + [IO.Path]::GetFileName($_.Path)
  } | Set-Content -Encoding utf8 -LiteralPath "$out\SHA256SUMS.txt"
  Write-Output "Release $out"
} finally { Pop-Location }
