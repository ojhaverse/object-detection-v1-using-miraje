@echo off
REM Starts the SEE AI web interface on http://localhost:5173
cd /d "%~dp0frontend"
if not exist node_modules (
  echo First-time setup: installing frontend packages...
  call npm install || goto :error
)
call npm run dev
goto :eof
:error
echo Setup failed. See the message above.
pause
