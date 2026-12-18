#!/bin/sh
# Runs the V2 unit tests headless with macOS's built-in JavaScriptCore (no Node needed).
cd "$(dirname "$0")/.." || exit 1
exec /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m v2/tests/run-jsc.js
