@echo off
setlocal
rem NOTE: keep this file pure ASCII (no Chinese) so cmd parses it correctly.
set "NODE=C:\Users\12706\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
echo Starting Griffin Empire demo server (close the small server window to stop)...
if exist "%NODE%" (
  start "griffin-server" /min "%NODE%" serve.js
) else (
  start "griffin-server" /min cmd /c "node serve.js"
)
timeout /t 1 /nobreak >nul
start "" "http://localhost:8000"
endlocal
