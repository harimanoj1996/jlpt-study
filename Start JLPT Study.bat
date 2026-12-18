@echo off
rem Starts JLPT Study with the Kokoro voices and opens it in the browser.
cd /d "%~dp0"
if not exist "tts\.venv\Scripts\python.exe" (
  echo The voice engine isn't installed yet. Run "Install (Windows).bat" first.
  echo Opening the app with the built-in voices for now...
  start "" "%~dp0index.html"
  pause
  exit /b 1
)
start "" cmd /c "timeout /t 8 /nobreak >nul & start http://localhost:8765/"
tts\.venv\Scripts\python.exe tts\server.py
pause
