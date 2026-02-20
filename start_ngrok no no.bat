@echo off
cd /d "%~dp0"

echo Starting ngrok...
.\ngrok.exe http 3000

echo.
echo ---------------------------------------------------
echo Ngrok has stopped.
echo Error Code: %errorlevel%
echo.
echo If you see "authentication failed", you need to add your token.
echo Run this command in a terminal:
echo ngrok config add-authtoken <YOUR_TOKEN>
echo ---------------------------------------------------
echo.
pause
