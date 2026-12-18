#!/bin/zsh
# Builds dist/JLPT-Study.zip to copy to another laptop.
# Leaves out the installed voice engine (tts/.venv), which is rebuilt by the Install script there.
cd "$(dirname "$0")"
mkdir -p dist
rm -f dist/JLPT-Study.zip
chmod +x *.command
zip -r -q dist/JLPT-Study.zip \
  index.html README.txt src audio tts \
  "Install (Mac).command" "Install (Windows).bat" \
  "Start JLPT Study.command" "Start JLPT Study.bat" "Make package.command" \
  -x "tts/.venv/*" "*/__pycache__/*" "*.DS_Store" "audio/*.tmp"
echo "Built dist/JLPT-Study.zip ($(du -h dist/JLPT-Study.zip | cut -f1))"
