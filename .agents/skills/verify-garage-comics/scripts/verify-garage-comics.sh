#!/usr/bin/env bash
# Launch, check, drive and tear down one Garage Comics instance for verification.
set -euo pipefail

ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
BASE="${VERIFY_GARAGE_COMICS_DIR:-/tmp/verify-garage-comics}"
STATE="$BASE/state"
SESSION="verify-garage-comics"
D1_DIR="$ROOT/packages/infra/.alchemy/local/d1/cloudflare-runtime-D1DatabaseObject"
EMAIL_DIR="$ROOT/packages/infra/.alchemy/local/email/text"
MIGRATIONS_DIR="$ROOT/packages/db/src/migrations"
CA="${PORTLESS_STATE_DIR:-$HOME/.portless}/ca.pem"
ADMIN_EMAIL="admin@example.com" # ADMIN_EMAIL's development default in .env.schema

die() { echo "verify-garage-comics: $*" >&2; exit 1; }

ab() { agent-browser --session "$SESSION" "$@"; }
# `pnpm dev` runs portless from packages/infra, which serves this fixed name (`portless get` from a worktree adds a prefix).
app_url() { echo "https://garage-comics.localhost"; }
probe() { curl -s -o /dev/null -w '%{http_code}' --max-time 3 --cacert "$CA" "$(app_url)$1" 2>/dev/null || true; }
root_pid() { [[ -f "$STATE/pid" ]] && cat "$STATE/pid"; }
alive() { local p; p="$(root_pid)" && kill -0 "$p" 2>/dev/null; }
# Alchemy, portless and the emulator start their own process groups, so ownership is the process tree under our pnpm.
tree() {
  ps -axo pid=,ppid= | awk -v root="$1" '
    { kids[$2] = kids[$2] " " $1 }
    END { q[1] = root; n = 1; for (i = 1; i <= n; i++) { print q[i]; c = split(kids[q[i]], k, " "); for (j = 1; j <= c; j++) q[++n] = k[j] } }'
}
owns() { [[ -n "$1" ]] && alive && tree "$(root_pid)" | grep -qx "$1"; }
run_id() { cat "$STATE/run_id" 2>/dev/null || die "no run started; run: $0 up"; }
evidence_dir() { echo "$BASE/evidence/$(run_id)"; }

# "<url> <pid>" for every portless route whose process runs `portless garage-comics`.
app_routes() {
  local url pid
  pnpm --silent --dir "$ROOT" exec portless list 2>/dev/null |
    awk '$2 == "->" && match($0, /\(pid [0-9]+\)/) { print $1, substr($0, RSTART + 5, RLENGTH - 6) }' |
    while read -r url pid; do
      ps -ww -o command= -p "$pid" 2>/dev/null | grep -q "portless[^ ]* garage-comics " && echo "$url $pid"
    done
}
# A pid serving the app on our URL that this run did not start.
foreign_pid() {
  local url pid
  while read -r url pid; do
    [[ "$url" == "$(app_url)" ]] || continue
    owns "$pid" || { echo "$pid"; return; }
  done < <(app_routes)
}
# portless answers 404 until the Worker registers, then the Worker answers 200.
ready() { [[ "$(probe /api/auth/ok)" == 200 ]]; }

db_file() {
  find "$D1_DIR" -name '*.sqlite' ! -name 'metadata*' 2>/dev/null | head -1
}

# A fresh checkout reuses Alchemy state that says migrations ran, but its local D1 file is empty.
# Apply the committed migrations to that local file only when the edition table is missing.
migrate_local() {
  local db m
  for _ in $(seq 1 30); do db="$(db_file)"; [[ -n "$db" ]] && break; curl -s -o /dev/null --cacert "$CA" "$(app_url)/" || true; sleep 1; done
  [[ -n "$db" ]] || die "no local D1 file appeared in $D1_DIR"
  if [[ -z "$(sqlite3 "$db" "select 1 from sqlite_master where name = 'edition'")" ]]; then
    for m in "$MIGRATIONS_DIR"/*/migration.sql; do sqlite3 "$db" <"$m"; done
    echo "applied committed migrations to the local D1 file"
  fi
}

cmd_up() {
  if alive; then
    echo "already running (pid $(root_pid)), run id $(run_id)"
    return
  fi
  command -v agent-browser >/dev/null || die "agent-browser missing: npm i -g agent-browser && agent-browser install"
  command -v sqlite3 >/dev/null || die "sqlite3 missing"
  [[ -f "$CA" ]] || die "portless CA not found at $CA; run: pnpm exec portless doctor"
  docker info >/dev/null 2>&1 || die "Docker is not running. alchemy dev builds the Watermarker container, so the stack cannot start; downloads stay unverified. Start Docker yourself, this helper never does."
  [[ "$(probe /api/auth/ok)" != 200 ]] || die "$(app_url) already answers and this run did not start it. Never double-drive it."
  local foreign
  foreign="$(foreign_pid)"
  [[ -z "$foreign" ]] || die "the app is served by pid $foreign, which this run did not start."

  mkdir -p "$STATE"
  date +%Y%m%d-%H%M%S >"$STATE/run_id"
  mkdir -p "$(evidence_dir)"

  # Own process group, so a group kill aimed at the caller's shell cannot orphan the tree that down walks.
  set -m
  (cd "$ROOT" && exec pnpm dev) >"$STATE/dev.log" 2>&1 &
  echo $! >"$STATE/pid"
  set +m

  for _ in $(seq 1 120); do
    if ready; then
      migrate_local
      echo "ready: $(app_url)"
      echo "admin: $ADMIN_EMAIL"
      echo "evidence: $(evidence_dir)"
      return
    fi
    alive || { tail -40 "$STATE/dev.log"; die "pnpm dev exited"; }
    sleep 2
  done
  tail -40 "$STATE/dev.log"
  die "not ready after 240s; log at $STATE/dev.log"
}

cmd_doctor() {
  local fail=0
  check() { if eval "$2"; then echo "ok    $1"; else echo "FAIL  $1"; fail=1; fi; }
  check "pnpm dev started by this run is alive (pid $(root_pid || echo none))" alive
  check "route $(app_url) is served by our process tree" '[[ -z "$(foreign_pid)" ]] && [[ -n "$(app_routes)" ]]'
  check "GET /api/auth/ok answers 200" ready
  check "local D1 has the edition table" '[[ -n "$(db_file)" && -n "$(sqlite3 "$(db_file)" "select 1 from sqlite_master where name = '"'"'edition'"'"'")" ]]'
  check "Docker is running (Watermarker container, downloads)" 'docker info >/dev/null 2>&1'
  check "agent-browser is installed" 'command -v agent-browser >/dev/null'
  return "$fail"
}

# Forms render without preventDefault: a click before React attaches submits natively and clears the fields.
hydrated() { ab wait --fn 'Object.keys(document.querySelector("form") || {}).some(k => k.startsWith("__reactProps$"))' >/dev/null; }

# alchemy dev writes each email body to a .txt with no recipient, so take the newest link written after the request.
magic_link() {
  local marker="$1" f link
  for _ in $(seq 1 30); do
    # shellcheck disable=SC2012
    for f in $(ls -t "$EMAIL_DIR"/*.txt 2>/dev/null); do
      [[ "$f" -nt "$marker" ]] || break
      link="$(grep -Eo 'https?://[^[:space:]]+/api/auth/magic-link/verify[^[:space:]]*' "$f" | head -1 || true)"
      [[ -z "$link" ]] || { echo "$link"; return; }
    done
    sleep 1
  done
  die "no magic link written to $EMAIL_DIR after 30s. Sign-up is off: the address must be the Admin or an existing Author."
}

cmd_login() {
  local email="${1:-$ADMIN_EMAIL}" marker link
  marker="$STATE/login.marker"
  ab open "$(app_url)/entrar" >/dev/null
  hydrated
  ab find label "Correo" fill "$email" >/dev/null
  touch "$marker"
  sleep 1 # file mtimes tick in whole seconds on some filesystems
  ab find role button click --name "Mandarme el link" >/dev/null
  ab wait --text "Revisa tu correo" >/dev/null
  link="$(magic_link "$marker")"
  ab open "$link" >/dev/null
  ab wait --url "**/admin" >/dev/null
  echo "signed in as $email at $(ab get url)"
}

cmd_shot() {
  [[ $# -eq 2 ]] || die "usage: $0 shot <feature> <step>"
  local dir
  dir="$(evidence_dir)/$1"
  mkdir -p "$dir"
  ab screenshot --full "$dir/$2.png" >/dev/null
  { ab get url; ab snapshot; } >"$dir/$2.aria.txt"
  echo "$dir/$2.png"
  echo "$dir/$2.aria.txt"
}

# Park the pointer, then wait for dialogs and toasts to leave, so a toast paused under it cannot cover the next button.
cmd_settle() {
  ab mouse move 0 0 >/dev/null
  ab wait --fn '!document.querySelector("[role=dialog],[role=alertdialog],[data-sonner-toast]")' >/dev/null
}

# Date fields are buttons that open a Spanish calendar; its cells read "domingo, 20 de diciembre de 2026" (today's starts with "Hoy, ").
cmd_pick() {
  [[ $# -eq 2 ]] || die "usage: $0 pick <field button name> <days from today>"
  local cell
  cell="$(node -e 'console.log(new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "America/Mexico_City" }).format(new Date(Date.now() + Number(process.argv[1]) * 864e5)))' "$2")"
  ab find role button click --name "$1" >/dev/null
  for _ in 1 2 3; do
    ab find role button click --name "$cell" >/dev/null 2>&1 && break
    ab find role button click --name "Ir al mes siguiente" >/dev/null
  done
  ab press Escape >/dev/null
  ab wait --fn '!document.querySelector("[role=dialog]")' >/dev/null
  echo "$1 = $cell"
}

cmd_sql() {
  local db
  db="$(db_file)"
  [[ -n "$db" ]] || die "no local D1 file; run: $0 up"
  sqlite3 -readonly -header -column "$db" "$1"
}

cmd_down() {
  ab close >/dev/null 2>&1 || true
  if alive; then
    local pids left=""
    pids="$(tree "$(root_pid)" | paste -sd, -)"
    # shellcheck disable=SC2086
    kill -TERM ${pids//,/ } 2>/dev/null || true
    for _ in $(seq 1 15); do
      left="$(ps -o pid= -p "$pids" 2>/dev/null | tr -d ' ' | paste -sd, - || true)"
      [[ -z "$left" ]] && break
      sleep 1
    done
    # shellcheck disable=SC2086
    [[ -z "$left" ]] || kill -KILL ${left//,/ } 2>/dev/null || true
    echo "stopped process tree: $pids"
  fi
  rm -f "$STATE/pid"
  [[ -f "$STATE/run_id" ]] && echo "evidence kept at $(evidence_dir)"
  return 0
}

case "${1:-}" in
  up) cmd_up ;;
  doctor) cmd_doctor ;;
  login) shift; cmd_login "$@" ;;
  ab) shift; ab "$@" ;;
  shot) shift; cmd_shot "$@" ;;
  settle) cmd_settle ;;
  pick) shift; cmd_pick "$@" ;;
  sql) shift; cmd_sql "$1" ;;
  evidence) evidence_dir ;;
  url) app_url ;;
  down) cmd_down ;;
  *) die "usage: $0 up | doctor | login [email] | ab <agent-browser args> | shot <feature> <step> | settle | pick <field> <days> | sql <query> | url | evidence | down" ;;
esac
