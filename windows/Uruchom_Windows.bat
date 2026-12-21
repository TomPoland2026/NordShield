@echo off
cd /d "%~dp0"
where npm.cmd >nul 2>nul || (echo Zainstaluj Node.js LTS z https://nodejs.org/ & pause & exit /b 1)
if not exist node_modules\electron\dist\electron.exe (
 echo Instalowanie Electron...
 call npm install
 if errorlevel 1 (pause & exit /b 1)
)
call npm start
