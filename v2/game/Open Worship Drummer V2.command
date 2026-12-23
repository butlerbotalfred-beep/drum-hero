#!/bin/zsh
# Opens Worship Drummer V2 in Chrome, starting its own little local server if it is not already running.
# V2 lives at its own address (port 43218), so its songs and scores are kept apart from the original Drum Hero's.
cd -- "${0:A:h}" || exit 1
url='http://127.0.0.1:43218/'
if ! /usr/bin/curl -s --max-time 2 "${url}health" | /usr/bin/grep -q worship-drummer-v2; then
  node_bin=$(command -v node || echo /Users/AlfredOS/.local/bin/node)
  nohup "$node_bin" server.mjs >server.log 2>&1 &
  for i in {1..30}; do /usr/bin/curl -s --max-time 1 "${url}health" | /usr/bin/grep -q worship-drummer-v2 && break; sleep 0.1; done
fi
open -a 'Google Chrome' "$url"
