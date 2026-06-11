# Simple PowerShell HTTP Server for MTDM Task Manager
# Run this script to host the web app locally on http://localhost:8080/

$port = 8080
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "   MTDM TASK MANAGER - LOCAL DEV SERVER   " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

try {
    $listener.Start()
    Write-Host "Server successfully started at http://localhost:$port/" -ForegroundColor Green
    Write-Host "Press [Ctrl + C] in this window to stop the server." -ForegroundColor Yellow
    Write-Host "-----------------------------------------" -ForegroundColor DarkGray
    
    # Auto-open browser
    Start-Process "http://localhost:$port/"

    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        $urlPath = $request.Url.LocalPath
        if ($urlPath -eq "/") { 
            $urlPath = "/index.html" 
        }
        
        # Correct path formatting for Windows
        $cleanedPath = $urlPath.Replace("/", "\")
        $filePath = Join-Path $PSScriptRoot $cleanedPath
        
        if (Test-Path $filePath -PathType Leaf) {
            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            
            # Match correct content type headers
            $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
            $contentType = "text/plain"
            switch ($ext) {
                ".html" { $contentType = "text/html; charset=utf-8" }
                ".css" { $contentType = "text/css" }
                ".js" { $contentType = "application/javascript" }
                ".json" { $contentType = "application/json" }
                ".svg" { $contentType = "image/svg+xml" }
                ".png" { $contentType = "image/png" }
                ".jpg" { $contentType = "image/jpeg" }
                ".ico" { $contentType = "image/x-icon" }
            }
            
            $response.ContentType = $contentType
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
            Write-Host "[200 OK] served $urlPath" -ForegroundColor Gray
        } else {
            $response.StatusCode = 404
            $errText = "404 File Not Found: $urlPath"
            $errBytes = [System.Text.Encoding]::UTF8.GetBytes($errText)
            $response.ContentType = "text/plain"
            $response.ContentLength64 = $errBytes.Length
            $response.OutputStream.Write($errBytes, 0, $errBytes.Length)
            Write-Host "[404 Not Found] failed to find $urlPath" -ForegroundColor Red
        }
        $response.Close()
    }
} catch {
    Write-Host "Server stopped or encountered an error: $_" -ForegroundColor Red
} finally {
    $listener.Stop()
    $listener.Close()
    Write-Host "Server shut down." -ForegroundColor Yellow
}
