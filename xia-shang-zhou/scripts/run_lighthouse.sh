#!/bin/bash
cd "$(dirname "$0")/.." || exit 1
run() {
  npx --yes lighthouse@12 "http://127.0.0.1:8017/$1" \
    --only-categories=performance,accessibility,best-practices \
    --output=json --output-path="docs/lighthouse/$2.json" \
    --chrome-flags="--headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage" \
    --quiet "${@:3}" >/dev/null 2>&1
  echo "done $2"
}
run index.html index-mobile-v3
run index.html index-desktop --preset=desktop
run pages/exhibits.html exhibits-mobile
run pages/timeline.html timeline-desktop --preset=desktop
