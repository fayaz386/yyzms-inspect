@echo off
echo Starting Hotel HK API System...

REM Start the Node.js Server in a new window
start "Hotel HK API Server" cmd /k "run_server.bat"

REM Wait a few seconds for server to initialize
timeout /t 3 /nobreak >nul

REM Start Ngrok Tunnel in a new window
start "Ngrok Tunnel" cmd /k "start_ngrok.bat"

echo.
echo Both services have been launched in separate windows.
echo - Server Window: Logs api requests
echo - Ngrok Window: Shows your public URL (https://...)
echo.
pause
