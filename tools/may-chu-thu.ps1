# Máy chủ tĩnh nhỏ để chạy thử thư mục web/ trên máy (không cần Node/Python).
# Chạy:  powershell -NoProfile -ExecutionPolicy Bypass -File tools\may-chu-thu.ps1
# Mở:    http://localhost:8125/          (thêm ?demo=1 để chạy dữ liệu giả lập, không cần Firebase)
# Thử giống GitHub Pages (web nằm trong thư mục con /<tên-repo>/):
#        ... -File tools\may-chu-thu.ps1 -Port 8126 -Prefix on-tap-chung-chi
#        rồi mở http://localhost:8126/on-tap-chung-chi/
param([int]$Port = 8125, [string]$Prefix = '')
$ErrorActionPreference = 'Stop'
$root = Join-Path (Split-Path -Parent $PSScriptRoot) 'web'
$root = [System.IO.Path]::GetFullPath($root)
$Prefix = $Prefix.Trim('/')
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
$base = if ($Prefix) { "/$Prefix/" } else { '/' }
Write-Output "Dang phuc vu $root tai http://localhost:$Port$base"
$mime = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.mjs'='text/javascript; charset=utf-8';
  '.css'='text/css; charset=utf-8'; '.json'='application/json; charset=utf-8'; '.svg'='image/svg+xml'; '.png'='image/png';
  '.jpg'='image/jpeg'; '.ico'='image/x-icon'; '.txt'='text/plain; charset=utf-8'; '.woff'='font/woff'; '.woff2'='font/woff2' }
while ($listener.IsListening) {
  try {
    $ctx = $listener.GetContext()
    $path = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
    $ok = $true
    if ($Prefix) {
      if ($path -eq $Prefix) {                       # như GitHub Pages: /ten-repo -> /ten-repo/
        $ctx.Response.Redirect("/$Prefix/"); $ctx.Response.Close(); continue
      }
      if ($path.StartsWith("$Prefix/")) { $path = $path.Substring($Prefix.Length + 1) } else { $ok = $false }
    }
    if ([string]::IsNullOrWhiteSpace($path)) { $path = 'index.html' }
    $full = [System.IO.Path]::GetFullPath((Join-Path $root $path))
    # giống cleanUrls của Firebase Hosting: /admin -> admin.html
    if (-not (Test-Path $full -PathType Leaf) -and (Test-Path ($full + '.html') -PathType Leaf)) { $full = $full + '.html' }
    if ($ok -and $full.StartsWith($root) -and (Test-Path $full -PathType Leaf)) {
      $bytes = [System.IO.File]::ReadAllBytes($full)
      $ext = [System.IO.Path]::GetExtension($full).ToLower()
      $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
      $ctx.Response.Headers.Add('Cache-Control', 'no-store')
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $ctx.Response.StatusCode = 404
      $msg = [System.Text.Encoding]::UTF8.GetBytes('404')
      $ctx.Response.OutputStream.Write($msg, 0, $msg.Length)
    }
    $ctx.Response.Close()
  } catch { }
}
