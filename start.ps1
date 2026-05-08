# Answer Bot Backend 启动脚本
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$LogFile = Join-Path $ScriptDir "server.log"
$ErrFile = Join-Path $ScriptDir "error.log"

function Write-Log($msg) {
    $line = "$(Get-Date -Format 'yyyy-MM-ddTHH:mm:ss.fffZ') [INFO] $msg"
    Write-Host $line
    Add-Content -Path $LogFile -Value $line -Encoding UTF8
}

# 初始化日志
@(
    "==============================================",
    " Answer Bot Backend 启动日志",
    " 时间: $(Get-Date)",
    "==============================================",
    ""
) | Set-Content -Path $LogFile -Encoding UTF8

# 检查 node
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Log "ERROR: 未找到 node，请先安装 Node.js"
    Write-Host "未找到 node，请先安装 Node.js" -ForegroundColor Red
    Write-Host "下载地址: https://nodejs.org/" -ForegroundColor Yellow
    Read-Host "按 Enter 退出"
    exit 1
}

Write-Log "Node.js 已安装"
Write-Log "入口文件: $(Join-Path $ScriptDir 'index.js')"

# 检查 node_modules
if (-not (Test-Path (Join-Path $ScriptDir "node_modules"))) {
    Write-Log "WARN: 未检测到依赖，正在执行 npm install..."
    Write-Host "未检测到依赖，正在执行 npm install..." -ForegroundColor Yellow
    Push-Location $ScriptDir
    npm install 2>&1 | Add-Content -Path $LogFile -Encoding UTF8
    Pop-Location
    if ($LASTEXITCODE -ne 0) {
        Write-Log "ERROR: 依赖安装失败"
        Write-Host "依赖安装失败，请检查网络或手动执行 npm install" -ForegroundColor Red
        Read-Host "按 Enter 退出"
        exit 1
    }
    Write-Log "依赖安装完成"
}

# 检查端口占用
$portInUse = netstat -ano 2>$null | Select-String ":3000 "
if ($portInUse) {
    Write-Log "WARN: 端口 3000 已被占用"
    Write-Host "端口 3000 已被占用！请关闭占用程序或修改端口配置" -ForegroundColor Red
    Write-Host "查看占用进程: netstat -ano | findstr :3000" -ForegroundColor Yellow
    Read-Host "按 Enter 退出"
    exit 1
}

Write-Log "正在启动服务..."
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "  Answer Bot Backend 启动中..." -ForegroundColor Cyan
Write-Host "  日志文件: $LogFile" -ForegroundColor Gray
Write-Host "  访问地址: http://localhost:3000/index.html" -ForegroundColor Green
Write-Host "  按 Ctrl+C 停止服务" -ForegroundColor Yellow
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host ""

# 启动 node，stdout/stderr 都写入日志，同时显示到控制台
Push-Location $ScriptDir
try {
    node index.js 2>&1 | ForEach-Object {
        $line = $_
        Write-Host $line
        Add-Content -Path $LogFile -Value $line -Encoding UTF8
    }
} finally {
    Pop-Location
}

Write-Log "服务已停止，退出码: $LASTEXITCODE"
Write-Host ""
Write-Host "服务已停止，退出码: $LASTEXITCODE" -ForegroundColor Red
Read-Host "按 Enter 退出"
