@echo off
REM Starts the SEE AI Python backend (Mirage) on http://127.0.0.1:8000
cd /d "%~dp0backend"
if not exist .venv\Scripts\python.exe (
  echo First-time setup: creating the Python environment...
  python -m venv .venv || goto :error
  .venv\Scripts\python.exe -m pip install --upgrade pip
  .venv\Scripts\python.exe -m pip install -r requirements.txt || goto :error
)
set CACTUS_TELEMETRY=0
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
goto :eof
:error
echo Setup failed. See the message above.
pause
