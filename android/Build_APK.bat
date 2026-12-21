@echo off
cd /d "%~dp0"
if not defined ANDROID_HOME echo Ustaw ANDROID_HOME na folder SDK Android.
where gradle.bat >nul 2>nul || (echo Uzyj Android Studio: Open ten folder, Build APK lub zainstaluj Gradle 8.11.1. & pause & exit /b 1)
call gradle.bat :app:assembleDebug
if errorlevel 1 (pause & exit /b 1)
echo APK: app\build\outputs\apk\debug\app-debug.apk
pause
