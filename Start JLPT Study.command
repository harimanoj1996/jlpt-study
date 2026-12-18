#!/bin/zsh
# Double-click to start JLPT Study with the Kokoro voices, then open it in the browser.
# Add --lan to the last line to let a phone on the same Wi-Fi use it too.
cd "$(dirname "$0")"
if [ ! -x tts/.venv/bin/python ]; then
  echo "The voice engine isn't installed yet. Run 'Install (Mac).command' first."
  echo "Opening the app with the built-in voices for now…"
  open index.html
  exit 1
fi
(sleep 8 && open "http://localhost:8765/") &
exec tts/.venv/bin/python tts/server.py
