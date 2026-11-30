@echo off
setlocal
set "RUNNER_TEMP=%TEMP%\VERTEX-MSP-%RANDOM%-%RANDOM%"
mkdir "%RUNNER_TEMP%" || exit /b 1
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0installer\build-hosted.ps1"
if errorlevel 1 exit /b 1
if not exist "%~dp0installer\output\VERTEX-MSP-Setup.exe" exit /b 1
echo Unsigned TEST installer: "%~dp0installer\output\VERTEX-MSP-Setup.exe"
exit /b 0
