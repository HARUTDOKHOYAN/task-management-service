#!/bin/zsh -il
# Double-click to start Focus list. Close this window (or press Ctrl+C) to stop it.
cd "${0:A:h}" || exit 1
stop() { echo "\n❌ $1\n"; read -k1 "?Press any key to close."; exit 1 }
db_up() { nc -z 127.0.0.1 27017 2>/dev/null }

command -v node >/dev/null || stop "Node.js is not installed. Get version 22 or newer: https://nodejs.org"
[[ $(node -p 'process.versions.node.split(".")[0]') -ge 22 ]] || stop "Node.js $(node -v) is too old. You need version 22 or newer."

[[ -f .env.local ]] || cp .env.example .env.local

# Only checks the default local database. With your own MONGODB_URI, this step is skipped.
if grep -q '^MONGODB_URI=mongodb://127.0.0.1:27017' .env.local && ! db_up; then
  formula=""
  command -v brew >/dev/null && formula=$(brew list --formula 2>/dev/null | grep -m1 '^mongodb-community')
  [[ -n "$formula" ]] || stop "MongoDB is not running on port 27017. Start it, then try again."
  echo "Starting MongoDB ($formula)..."
  brew services run "$formula"
  for i in {1..20}; do db_up && break; sleep 1; done
  db_up || stop "MongoDB did not start. Check: brew services list"
fi

if [[ ! -d node_modules ]]; then
  echo "First start: installing packages..."
  npm install || stop "npm install failed. The reason is in the lines above."
fi

( for i in {1..60}; do nc -z localhost 5174 2>/dev/null && { open http://localhost:5174; break }; sleep 1; done ) &
npm run dev
stop "The app stopped. If this was not you, the reason is in the lines above."
