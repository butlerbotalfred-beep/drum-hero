#!/bin/zsh
# Opens the newest Drum Hero in Chrome, starting its little local server if it is not already running.
cd -- "${0:A:h}" || exit 1
url='http://127.0.0.1:43217/'
if ! /usr/bin/curl -s --max-time 2 "${url}health" | /usr/bin/grep -q drum-hero-arcade; then
  node_bin=$(command -v node || echo /Users/AlfredOS/.local/bin/node)
  nohup "$node_bin" server.mjs >/dev/null 2>&1 &
  for i in {1..30}; do /usr/bin/curl -s --max-time 1 "${url}health" | /usr/bin/grep -q drum-hero-arcade && break; sleep 0.1; done
fi
open -a 'Google Chrome' "$url"
