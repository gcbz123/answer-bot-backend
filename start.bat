@echo off
chcp 65001 >nul
cd /d "%~dp0"

set "LOG_FILE=%~dp0server.log"
set "ERR_FILE=%~dp0error.log"

echo ============================================== > "%LOG_FILE%"
echo  Answer Bot Backend 启动日志 >> "%LOG_FILE%"
echo  时间: %date% %time% >> "%LOG_FILE%"
echo ============================================== >> "%LOG_FILE%"
echo. >> "%LOG_FILE%"

REM 检查 node 是否可用
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] 未找到 node，请先安装 Node.js >> "%LOG_FILE%"
    echo [ERROR] 未找到 node，请先安装 Node.js
    echo 下载地址: https://nodejs.org/
    echo.
    type "%LOG_FILE%"
    pause
    exit /b 1
)

echo [INFO] Node.js 已安装 >> "%LOG_FILE%"
for /f "tokens=*" %%i in ('where node') do echo [INFO] 路径: %%i >> "%LOG_FILE%"
echo. >> "%LOG_FILE%"

REM 检查 node_modules
if not exist "node_modules\" (
    echo [WARN] 未检测到依赖，正在执行 npm install... >> "%LOG_FILE%"
    echo [WARN] 未检测到依赖，正在执行 npm install...
    call npm install >> "%LOG_FILE%" 2>&1
    if errorlevel 1 (
        echo [ERROR] 依赖安装失败 >> "%LOG_FILE%"
        echo [ERROR] 依赖安装失败，请检查网络或手动执行 npm install
        echo.
        type "%LOG_FILE%"
        pause
        exit /b 1
    )
    echo [INFO] 依赖安装完成 >> "%LOG_FILE%"
    echo.
)

echo [INFO] 正在启动服务，日志文件: %LOG_FILE%
echo [INFO] 正在启动服务，日志文件: %LOG_FILE% >> "%LOG_FILE%"
echo [INFO] 访问地址: http://localhost:3000/index.html >> "%LOG_FILE%"
echo ================================================ >> "%LOG_FILE%"
echo. >> "%LOG_FILE%"

REM 启动 node 并将 stdout/stderr 都写入日志
node index.js >> "%LOG_FILE%" 2>> "%ERR_FILE%"

echo. >> "%LOG_FILE%"
echo [EXIT] 服务已停止，退出码: %errorlevel% >> "%LOG_FILE%"
echo [EXIT] 服务已停止，退出码: %errorlevel%
echo.
echo 日志文件: %LOG_FILE%
if exist "%ERR_FILE%" (
    echo 错误日志: %ERR_FILE%
    type "%ERR_FILE%"
)
pause
