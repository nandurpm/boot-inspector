#!/usr/bin/env sh
set -eu
node "$(dirname "$0")/scripts/run-local.mjs" "$@"
