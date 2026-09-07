#!/usr/bin/env bash
#
# Double-click this file to run the Anatomy Explorer on your own machine.
# It installs dependencies the first time, starts the local server, and opens
# the site in your browser. Close this window to stop the server.
#
# macOS: double-click. Linux: run ./start.command, or mark it executable and
# double-click if your file manager allows it.

set -uo pipefail
cd "$(dirname "$0")"

RED=$'\033[31m'; BOLD=$'\033[1m'; DIM=$'\033[2m'; OFF=$'\033[0m'

fail() {
  echo
  echo "${RED}${BOLD}$1${OFF}"
  shift
  for line in "$@"; do echo "  $line"; done
  echo
  read -r -n 1 -p "Press any key to close. " || true
  exit 1
}

echo "${BOLD}Human Anatomy Explorer${OFF}"
echo "${DIM}$(pwd)${OFF}"
echo

# --- Node -------------------------------------------------------------------
if ! command -v node >/dev/null 2>&1; then
  fail "Node.js is not installed." \
       "Install the LTS build from https://nodejs.org, then run this file again."
fi

NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)
if [ "$NODE_MAJOR" -lt 20 ]; then
  fail "Node.js 20 or newer is required. Found $(node -v)." \
       "Install the LTS build from https://nodejs.org, then run this file again."
fi

# --- Dependencies -----------------------------------------------------------
if [ ! -d node_modules/vite ]; then
  echo "Installing dependencies. The first run takes a couple of minutes."
  echo
  if ! npm install; then
    fail "Dependency installation failed." \
         "Check your internet connection and run this file again."
  fi
  echo
fi

# --- Pick a free port -------------------------------------------------------
PORT=""
for candidate in 5173 5174 5175 5176 5177 5178 5179 5180; do
  if ! (exec 3<>"/dev/tcp/127.0.0.1/$candidate") 2>/dev/null; then
    PORT=$candidate
    break
  fi
  exec 3>&- 2>/dev/null || true
done
PORT=${PORT:-5173}
URL="http://localhost:$PORT/"

# --- Open the browser once the server answers -------------------------------
(
  for _ in $(seq 1 90); do
    if curl -sf -o /dev/null "$URL" 2>/dev/null; then
      if command -v open >/dev/null 2>&1; then open "$URL"
      elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL" >/dev/null 2>&1
      fi
      break
    fi
    sleep 0.7
  done
) &

echo "Starting the local server on ${BOLD}$URL${OFF}"
echo "${DIM}Your browser opens automatically. Close this window to stop.${OFF}"
echo

npm run dev -- --port "$PORT" --strictPort
