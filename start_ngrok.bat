@echo off
echo Starting Ngrok Tunnel...
echo Domain: yyzms-inspect.ngrok.app
echo -----------------------------------------------
cd /d "C:\hotel-hk-api"

REM Using the custom domain since you have a paid account
.\ngrok.exe http --domain=yyzms-inspect.ngrok.app http://localhost:3000
pause
