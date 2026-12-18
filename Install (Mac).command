#!/bin/bash
# One-time setup of the Kokoro voices on this Mac (about 2 GB, 5–15 minutes).
# Double-click this file. If macOS blocks it, right-click it and choose Open.
set -e
cd "$(dirname "$0")"
echo "=== JLPT Study: installing the voice engine ==="
if [ ${#PWD} -gt 90 ]; then
  echo "Note: this folder's path is very long. The English voice can fail in deeply nested folders."
  echo "If it does, move the folder somewhere short like Documents/JLPT-Study and run this again."
fi

if ! command -v uv >/dev/null 2>&1; then
  if [ -x "$HOME/.local/bin/uv" ]; then
    export PATH="$HOME/.local/bin:$PATH"
  else
    echo "Installing uv (a Python installer from astral.sh)…"
    curl -LsSf https://astral.sh/uv/install.sh | sh
    export PATH="$HOME/.local/bin:$PATH"
  fi
fi

echo "Creating the Python environment…"
uv venv --python 3.12 tts/.venv
echo "Installing Kokoro and the Japanese tools…"
uv pip install --python tts/.venv/bin/python -r tts/requirements.txt
echo "Downloading the Japanese dictionary (~500 MB)…"
tts/.venv/bin/python -m unidic download
tts/.venv/bin/python tts/warmup.py

chmod +x "Start JLPT Study.command"
echo
echo "=== Done. Double-click 'Start JLPT Study.command' to begin. ==="
read -n 1 -s -r -p "Press any key to close."
