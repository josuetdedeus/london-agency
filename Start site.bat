@echo off
title Drove Homes
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   This site needs Node.js, which is not on this computer yet.
  echo   Get the version marked LTS from https://nodejs.org, install it,
  echo   then double-click "Start site.bat" again.
  echo.
  pause
  exit /b 1
)
node scripts\start.mjs
echo.
echo   The site has stopped.
pause
