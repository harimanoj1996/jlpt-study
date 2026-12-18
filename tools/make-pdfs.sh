#!/bin/zsh
# Makes phone-sized PDFs of theme summaries. The app server must be running (Start JLPT Study.command).
# usage: tools/make-pdfs.sh tools/n5-themes.txt PDFs/N5     (list lines: number<TAB>theme id<TAB>title)
cd "$(dirname "$0")/.."
[ -x tools/topdf ] || swiftc -O tools/topdf.swift -o tools/topdf || exit 1
mkdir -p "$2"
while IFS=$'\t' read no id title; do
  printf 'http://localhost:8765/?t=%s#/summary/%s\t%s/Theme %02d - %s.pdf\n' "$id" "$id" "$PWD/$2" "$no" "$title" \
    | perl -e 'alarm 40; exec @ARGV' tools/topdf
done < "$1"
