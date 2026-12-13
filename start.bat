@echo off
REM Starts Hanbit on a local web server (better microphone support), or opens the file directly.
cd /d "%~dp0"
python --version >nul 2>&1
if %errorlevel%==0 (
  echo Starting Hanbit at http://localhost:8765  - close this window to stop.
  start "" "http://localhost:8765/index.html"
  python -m http.server 8765 --bind 127.0.0.1
) else (
  echo Python not found - opening index.html directly.
  start "" "%~dp0index.html"
)
