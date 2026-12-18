@echo off
rem One-time setup of the Kokoro voices on this PC (about 2 GB, 5-15 minutes).
cd /d "%~dp0"
echo === JLPT Study: installing the voice engine ===

where uv >nul 2>nul
if errorlevel 1 (
  if exist "%USERPROFILE%\.local\bin\uv.exe" (
    set "PATH=%USERPROFILE%\.local\bin;%PATH%"
  ) else (
    echo Installing uv ^(a Python installer from astral.sh^)...
    powershell -ExecutionPolicy ByPass -NoProfile -Command "irm https://astral.sh/uv/install.ps1 | iex"
    set "PATH=%USERPROFILE%\.local\bin;%PATH%"
  )
)

echo Creating the Python environment...
uv venv --python 3.12 tts\.venv || goto :fail
echo Installing Kokoro and the Japanese tools...
uv pip install --python tts\.venv\Scripts\python.exe -r tts\requirements.txt || goto :fail
echo Downloading the Japanese dictionary (~500 MB)...
tts\.venv\Scripts\python.exe -m unidic download || goto :fail
tts\.venv\Scripts\python.exe tts\warmup.py || goto :fail

echo.
echo === Done. Double-click "Start JLPT Study.bat" to begin. ===
pause
exit /b 0

:fail
echo.
echo Something went wrong (see above). The app still works without Kokoro:
echo open index.html in Chrome or Edge to use the built-in voices.
pause
exit /b 1
