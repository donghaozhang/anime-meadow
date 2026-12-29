#!/bin/zsh
set -eu
cd "${0:A:h}"
if ! command -v npm >/dev/null; then
  print "Install Node.js 22 or later with npm, then try again."
  exit 1
fi
if [[ ! -d node_modules/three || ! -x node_modules/.bin/esbuild ]]; then
  npm ci --include=dev
fi
exec npm start -- --open
