#!/bin/sh
# Only until the switch: makes site/ here the same as the live site's repository. It replaces everything in site/, so it
# stops if site/ holds work that is not committed. It commits nothing itself. From the top folder: sh tools/copy-from-live.sh
set -e
cd "$(dirname "$0")/.."
stop() { echo "$1 Nothing was done."; exit 1; }
test -f docs/LIVE-COMMIT.txt || stop "The live site runs from this repository now, so there is nothing to copy."
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || stop "This folder is not a git checkout, so a replaced site/ could not be brought back."
test -z "$(git status --porcelain -- site)" || stop "site/ has changes that are not committed."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
git clone --quiet --depth 1 --filter=blob:none --sparse https://github.com/stinkmoon/ten-years-zoom.git "$tmp/live"      # only site/, not the old zoom files
git -C "$tmp/live" sparse-checkout set site
test -f "$tmp/live/site/index.html" || stop "The live site's files did not arrive."
rm -rf site && cp -R "$tmp/live/site" site
git -C "$tmp/live" rev-parse HEAD > docs/LIVE-COMMIT.txt
echo "site/ is now the same as ten-years-zoom at $(cat docs/LIVE-COMMIT.txt). See what changed with: git status"
