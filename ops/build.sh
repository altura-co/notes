#!/usr/bin/env bash
set -euo pipefail

export NOTES_DB=:memory:
repo=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
if ! command -v systemctl >/dev/null 2>&1 || ! systemctl --user show-environment >/dev/null 2>&1; then
  exec npm run bundle
fi

systemd_dir="$HOME/.config/systemd/user"
socket="$systemd_dir/notes-altura.socket"
service="$systemd_dir/notes-altura.service"
if [[ ! "$socket" -ef "$repo/ops/notes-altura.socket" || ! "$service" -ef "$repo/ops/notes-altura.service" ]]; then
  mkdir -p "$systemd_dir"
  ln -sfn "$repo/ops/notes-altura.socket" "$socket"
  ln -sfn "$repo/ops/notes-altura.service" "$service"
  systemctl --user daemon-reload
  systemctl --user enable notes-altura.socket
  systemctl --user restart notes-altura.socket
fi

exec 9>"$repo/node_modules/.notes-build.lock"
flock -n 9
npm run bundle

umask 077
root="$HOME/.local/share/notes-altura"
mkdir -p "$root"
previous=$(readlink "$root/current" || true)
release=$(mktemp -d "$root/release.XXXXXXXX")
trap 'if [[ ! "$root/current" -ef "$release" ]]; then rm -rf "$release"; fi' EXIT
cp -a --reflink=auto dist server package.json "$release/"
mkdir "$release/node_modules"
cp -a --reflink=auto node_modules/* "$release/node_modules/"

if ! (cd "$release" && node --input-type=module -e "await import('./server/views.ts')") >/dev/null; then
  echo 'Release server failed to load its modules.' >&2
  exit 1
fi

activate() {
  ln -sfn "$1" "$root/next"
  mv -Tf "$root/next" "$root/current"
  systemctl --user restart notes-altura.service
}

healthy() {
  local url=http://127.0.0.1:4401
  curl -fsS --max-time 10 "$url/new" | cmp -s - "$release/dist/index.html" || return 1
  curl -fsS --max-time 5 "$url/fate" --json '{"version":4,"operations":[{"id":"1","kind":"list","name":"notes","args":{"first":1},"select":["id"]}]}' | jq -e '.results[0].ok == true' >/dev/null
}

if activate "$release" && healthy; then
  if [[ "$previous" == "$root"/release.* ]]; then
    rm -rf -- "$previous"
  fi
  echo 'Published notes.altura on http://127.0.0.1:4401'
else
  echo 'Release failed its startup checks.' >&2
  if [[ -n "$previous" ]]; then
    activate "$previous"
  fi
  exit 1
fi
