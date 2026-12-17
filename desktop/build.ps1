# Windows x64, PowerShell 7. Uses the framework C# compiler shipped with Windows.
param([string]$Output, [switch]$Test)
$ErrorActionPreference='Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$version = (Get-Content -Raw -LiteralPath "$root\package.json" | ConvertFrom-Json).version
$build = Join-Path $env:LOCALAPPDATA 'IronGravityBuild'
$cache = Join-Path $build '1.0.2903.40'
$bin = Join-Path $build 'bin'
if (!$Output) { $Output = Join-Path $bin 'IronGravity.exe' }
$Output = [IO.Path]::GetFullPath($Output)
New-Item -ItemType Directory -Force -Path $cache,$bin | Out-Null
$pkg = Join-Path $cache 'webview2.nupkg'
if (!(Test-Path -LiteralPath $pkg)) {
  Invoke-WebRequest 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg' -OutFile $pkg
}
if ((Get-FileHash -LiteralPath $pkg).Hash -ne 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74') {throw 'WebView2 SDK checksum mismatch'}
$archive=[IO.Compression.ZipFile]::OpenRead($pkg)
try {
  foreach($file in 'lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','runtimes/win-x64/native/WebView2Loader.dll','LICENSE.txt','NOTICE.txt') {
    $dest = Join-Path $cache (Split-Path $file -Leaf)
    [IO.Compression.ZipFileExtensions]::ExtractToFile($archive.GetEntry($file),$dest,$true)
  }
} finally { $archive.Dispose() }

# Render the app's dumbbell mark at each shell icon size.
Add-Type -AssemblyName System.Drawing
function New-IronGravityIcon([string]$Path) {
  $sizes = @(16,24,32,48,64,128,256)
  $images = [Collections.Generic.List[byte[]]]::new()
  foreach ($size in $sizes) {
    $bmp=[Drawing.Bitmap]::new($size,$size)
    $g=[Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode='AntiAlias'
    $g.ScaleTransform($size/64.0,$size/64.0)
    $lime=[Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(206,252,69))
    $base=[Drawing.Drawing2D.GraphicsPath]::new()
    $base.AddArc(1,1,25,25,180,90)
    $base.AddArc(38,1,25,25,270,90)
    $base.AddArc(38,38,25,25,0,90)
    $base.AddArc(1,38,25,25,90,90)
    $base.CloseFigure()
    $g.FillPath($lime,$base)
    $g.TranslateTransform(32,32)
    $g.RotateTransform(-28)
    $pen=[Drawing.Pen]::new([Drawing.Color]::FromArgb(16,21,26),5.7)
    $pen.StartCap='Round'
    $pen.EndCap='Round'
    $g.DrawLine($pen,-14,0,14,0)
    foreach ($s in -1,1) {
      $g.DrawLine($pen,(14*$s),-14,(14*$s),14)
      $g.DrawLine($pen,(22*$s),-7,(22*$s),7)
    }
    $stream=[IO.MemoryStream]::new()
    $bmp.Save($stream,[Drawing.Imaging.ImageFormat]::Png)
    $images.Add($stream.ToArray())
    $stream.Dispose(); $pen.Dispose(); $base.Dispose(); $lime.Dispose(); $g.Dispose(); $bmp.Dispose()
  }
  $writer=[IO.BinaryWriter]::new([IO.File]::Create($Path))
  try {
    $writer.Write([uint16]0);$writer.Write([uint16]1);$writer.Write([uint16]$sizes.Count)
    $offset=6+16*$sizes.Count
    for($i=0;$i -lt $sizes.Count;$i++) {
      $dimension=[byte]($sizes[$i]%256)
      $writer.Write($dimension);$writer.Write($dimension);$writer.Write([uint16]0)
      $writer.Write([uint16]1);$writer.Write([uint16]32)
      $writer.Write([int]$images[$i].Length);$writer.Write([int]$offset)
      $offset+=$images[$i].Length
    }
    foreach($bytes in $images){$writer.Write($bytes)}
  } finally {$writer.Dispose()}
}
New-IronGravityIcon "$bin\app.ico"

$payload=Join-Path $bin 'IronGravity.zip'
$zip=[IO.Compression.ZipArchive]::new([IO.File]::Create($payload),[IO.Compression.ZipArchiveMode]::Create)
function Add-IronGravityText([string]$name,[string]$content) {
  $sink=[IO.StreamWriter]::new($zip.CreateEntry($name).Open(),[Text.UTF8Encoding]::new($false))
  try {$sink.Write($content)} finally {$sink.Dispose()}
}
function Add-IronGravityFile([string]$name,[string]$source) {
  $null=[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$source,$name)
}
try {
  $sw = Get-Content -LiteralPath "$root\sw.js" -Raw
  if ($sw -notmatch '(?s)const SHELL = (\[.*?\]);') {throw 'Offline manifest is missing'}
  $files = $Matches[1] | ConvertFrom-Json
  foreach ($item in $files) {
    $source=Join-Path $root $item
    if ($item.EndsWith('.html')) {
      $html=Get-Content -Raw -LiteralPath $source
      $html=$html.Replace('</head>','<link rel="stylesheet" href="desktop.css"><script defer src="desktop.js"></script></head>')
      Add-IronGravityText "site/$item" $html
    } else { Add-IronGravityFile "site/$item" $source }
  }
  Add-IronGravityText 'site/desktop.js' ((Get-Content "$PSScriptRoot\desktop.js" -Raw).Replace('__APP_VERSION__',$version))
  Add-IronGravityFile 'site/desktop.css' "$PSScriptRoot\desktop.css"
  $credits = foreach ($file in "$root\LICENSE","$root\LICENSE-CONTENT.md","$root\docs\licenses\body-muscles-LICENSE.txt","$cache\LICENSE.txt","$cache\NOTICE.txt") {Get-Content -Raw -LiteralPath $file}
  Add-IronGravityText 'site/credits.txt' ($credits -join [Environment]::NewLine)
  foreach($dll in 'Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll') {
    Add-IronGravityFile "lib/$dll" "$cache\$dll"
  }
} finally { $zip.Dispose() }

[IO.File]::WriteAllText("$bin\Program.cs",(Get-Content "$PSScriptRoot\Program.cs" -Raw).Replace('__VERSION__',$version),[Text.UTF8Encoding]::new($true))
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 "/out:$Output" "/win32icon:$bin\app.ico" "/win32manifest:$PSScriptRoot\desktop.manifest" "/resource:$payload,IronGravity.zip" /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.IO.Compression.dll "/r:$cache\Microsoft.Web.WebView2.Core.dll" "/r:$cache\Microsoft.Web.WebView2.WinForms.dll" "$bin\Program.cs" "$PSScriptRoot\Verify.cs"
if ($LASTEXITCODE) {throw 'Compilation failed'}
Write-Output "Built $Output (v$version)"
if ($Test) {
  $id=[Guid]::NewGuid().ToString('N')
  $dir=Join-Path $build "checks\$id"
  Write-Output "QA: $dir"
  foreach($phase in '--check-write','--check-read','--check-import'){
    $p=Start-Process -FilePath $Output -ArgumentList @($phase,$id) -WindowStyle Hidden -PassThru
    if (!$p.WaitForExit(65000)) {throw "Timed out: $phase"}
    $log=Join-Path $dir "$phase.txt"
    if (Test-Path -LiteralPath $log) {Get-Content -LiteralPath $log}
    if ($p.ExitCode -or !(Test-Path -LiteralPath $log)) {throw "Desktop check failed: $phase / $($p.ExitCode)"}
  }
}
