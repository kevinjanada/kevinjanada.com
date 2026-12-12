#!/usr/bin/env bash
#
# Build the Astro site (dist/) and deploy it to Dokploy using the Drop (zip
# upload) provider. The zip holds deploy/Dockerfile, deploy/nginx.conf and
# site/ (= dist/); Dokploy builds it with the Dockerfile build type.
#
# One-time setup:
#   Dokploy -> Settings -> Profile -> API/CLI -> Generate API key
#   printf 'DOKPLOY_API_KEY=%s\n' 'YOUR_KEY' > .env.deploy
#   chmod 600 .env.deploy
#
# Usage:
#   ./scripts/deploy.sh              # install, check, test, build, zip, upload, wait, verify
#   ./scripts/deploy.sh --dry-run    # build and zip only, no upload
#   ./scripts/deploy.sh --yes        # no confirmation prompt
#   ./scripts/deploy.sh --zip releases/site-20261211-150000.zip --yes
#
# Environment (defaults in parentheses):
#   DOKPLOY_API_KEY        required for real deploys
#   DOKPLOY_URL            required: the Dokploy dashboard address
#   DOKPLOY_APP_ID         required for real deploys (the kevinjanada.com app)
#   DOKPLOY_DROP_PATH      (/api/application.dropDeployment)
#   PUBLIC_URL             (https://kevinjanada.com)
#   DEPLOY_TIMEOUT         seconds to wait for deployment (300)
#   DEPLOY_ENV_FILE        (.env.deploy)

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

die() {
  printf 'error: %s\n' "$*" >&2
  exit 1
}

usage() {
  cat <<'EOF'
Build the Astro site (dist/) and deploy it to Dokploy (Drop upload).

One-time setup:
  Dokploy -> Settings -> Profile -> API/CLI -> Generate API key
  printf 'DOKPLOY_API_KEY=%s\n' 'YOUR_KEY' > .env.deploy
  chmod 600 .env.deploy

Usage:
  ./scripts/deploy.sh              # install, check, test, build, zip, upload, wait, verify
  ./scripts/deploy.sh --dry-run    # build and zip only, no upload
  ./scripts/deploy.sh --yes        # no confirmation prompt
  ./scripts/deploy.sh --zip releases/site-20261211-150000.zip --yes

Options:
  --dry-run            Build the archive and print the request only
  --yes, -y            Skip the confirmation prompt
  --no-wait            Upload only, do not poll deployment status
  --skip-check         Skip astro check and the unit tests
  --skip-install       Skip pnpm install (use the node_modules already there)
  --keep               Save the archive under releases/
  --zip FILE           Deploy an existing archive (rollback)
  --build-path PATH    Override the Drop build path
  --help, -h           Show this help

Environment (defaults in parentheses):
  DOKPLOY_API_KEY      required for real deploys
  DOKPLOY_URL          required: the Dokploy dashboard address
  DOKPLOY_APP_ID       required for real deploys (the kevinjanada.com app)
  DOKPLOY_DROP_PATH    (/api/application.dropDeployment)
  PUBLIC_URL           (https://kevinjanada.com)
  DEPLOY_TIMEOUT       seconds to wait for deployment (300)
  DEPLOY_ENV_FILE      (.env.deploy)
EOF
}

DRY_RUN=0
ASSUME_YES=0
WAIT=1
SKIP_CHECK=0
SKIP_INSTALL=0
KEEP=0
ZIP_INPUT=""
BUILD_PATH=""
BUILD_PATH_SET=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --yes|-y) ASSUME_YES=1 ;;
    --no-wait) WAIT=0 ;;
    --skip-check) SKIP_CHECK=1 ;;
    --skip-install) SKIP_INSTALL=1 ;;
    --keep) KEEP=1 ;;
    --zip)
      [[ $# -ge 2 ]] || die "--zip requires a file path"
      ZIP_INPUT="$2"
      shift
      ;;
    --build-path)
      [[ $# -ge 2 ]] || die "--build-path requires a value (use '' for the archive root)"
      BUILD_PATH="$2"
      BUILD_PATH_SET=1
      shift
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *)
      die "unknown option: $1 (try --help)"
      ;;
  esac
  shift
done

ENV_FILE="${DEPLOY_ENV_FILE:-$ROOT_DIR/.env.deploy}"
_SHELL_API_KEY="${DOKPLOY_API_KEY:-}"

if [[ -f "$ENV_FILE" ]]; then
  # shellcheck disable=SC1090
  source "$ENV_FILE"
fi

# An explicitly exported key wins over the file.
if [[ -n "$_SHELL_API_KEY" ]]; then
  DOKPLOY_API_KEY="$_SHELL_API_KEY"
fi

DOKPLOY_URL="${DOKPLOY_URL:-}"
DOKPLOY_APP_ID="${DOKPLOY_APP_ID:-}"
DOKPLOY_DROP_PATH="${DOKPLOY_DROP_PATH:-/api/application.dropDeployment}"
PUBLIC_URL="${PUBLIC_URL:-https://kevinjanada.com}"
DEPLOY_TIMEOUT="${DEPLOY_TIMEOUT:-300}"
DOKPLOY_URL="${DOKPLOY_URL%/}"
PUBLIC_URL="${PUBLIC_URL%/}"

if [[ $DRY_RUN -eq 0 && -z "${DOKPLOY_API_KEY:-}" ]]; then
  die "DOKPLOY_API_KEY is not set. Create an API key in Dokploy, then add it to $ENV_FILE"
fi
if [[ -z "$DOKPLOY_URL" && ( $DRY_RUN -eq 0 || -n "${DOKPLOY_API_KEY:-}" || -n "$ZIP_INPUT" ) ]]; then
  die "DOKPLOY_URL is not set. Add the Dokploy dashboard address to $ENV_FILE"
fi
if [[ $DRY_RUN -eq 0 && -z "$DOKPLOY_APP_ID" ]]; then
  die "DOKPLOY_APP_ID is not set. Add the Dokploy application id to $ENV_FILE"
fi

# zip and npm are only needed to build; --zip deploys an existing archive (CI does this).
deps=(curl python3)
[[ -n "$ZIP_INPUT" ]] || deps+=(zip pnpm)
for dep in "${deps[@]}"; do
  command -v "$dep" >/dev/null 2>&1 || die "missing dependency: $dep"
done

if [[ -f "$ENV_FILE" ]]; then
  perms="$(stat -f '%Lp' "$ENV_FILE" 2>/dev/null || stat -c '%a' "$ENV_FILE" 2>/dev/null || true)"
  if [[ -n "$perms" && "$perms" != "600" ]]; then
    printf 'warning: %s has mode %s; run: chmod 600 %s\n' "$ENV_FILE" "$perms" "$ENV_FILE" >&2
  fi
fi

# Read a Dokploy API response (JSON file) and print what the caller needs.
#   dokploy_json app FILE         -> name, sourceType, dropBuildPath (one per line)
#   dokploy_json latest FILE      -> "<deploymentId>\t<status>" of the newest deployment
dokploy_json() {
  python3 - "$1" "$2" <<'PY'
import json
import sys

mode, path = sys.argv[1], sys.argv[2]


def unwrap(value):
    # Dokploy wraps results differently across versions: {result|data|json: ...}.
    while isinstance(value, dict):
        for key in ("result", "data", "json"):
            if isinstance(value.get(key), (dict, list)):
                value = value[key]
                break
        else:
            break
    return value


try:
    value = unwrap(json.load(open(path, encoding="utf-8")))
except (ValueError, OSError):
    value = None

if mode == "app":
    if not isinstance(value, dict):
        sys.exit("unexpected application response")
    print(value.get("name", ""))
    print(value.get("sourceType", ""))
    print(value.get("dropBuildPath") or "")
elif mode == "latest":
    if not isinstance(value, list) or not value:
        print("\t")
    else:
        latest = max(value, key=lambda item: item.get("createdAt") or "")
        print(latest.get("deploymentId") or latest.get("id") or "", latest.get("status") or "", latest.get("createdAt") or "", sep="\t")
PY
}

TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/kj-deploy.XXXXXX")"
cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

# The API key goes to curl through a private file, so it never shows up in `ps`.
AUTH_HEADER="$TMP_DIR/auth.header"
if [[ -n "${DOKPLOY_API_KEY:-}" ]]; then
  (umask 077 && printf 'x-api-key: %s\n' "$DOKPLOY_API_KEY" > "$AUTH_HEADER")
fi

APP_JSON="$TMP_DIR/application.json"
DEPS_JSON="$TMP_DIR/deployments.json"
UPLOAD_BODY="$TMP_DIR/upload.txt"
LIVE_BODY="$TMP_DIR/live.html"
LOGS_BODY="$TMP_DIR/logs.txt"

APP_LABEL="$DOKPLOY_APP_ID"
APP_SOURCE=""
CURRENT_BUILD_PATH=""
PREVIOUS_DEPLOYMENT_ID=""

# ---------------------------------------------------------------- preflight

if [[ -n "${DOKPLOY_API_KEY:-}" && -n "$DOKPLOY_APP_ID" ]]; then
  http_code="$(
    curl -sS --max-time 30 \
      -H "@$AUTH_HEADER" \
      -o "$APP_JSON" \
      -w '%{http_code}' \
      "$DOKPLOY_URL/api/application.one?applicationId=$DOKPLOY_APP_ID"
  )" || die "could not reach Dokploy at $DOKPLOY_URL"

  if [[ "$http_code" != "200" ]]; then
    printf 'Dokploy response:\n' >&2
    cat "$APP_JSON" >&2
    if [[ "$http_code" == "401" ]]; then
      die "authentication failed (HTTP 401). Check DOKPLOY_API_KEY"
    fi
    if [[ "$http_code" == "404" ]]; then
      die "application $DOKPLOY_APP_ID not found (HTTP 404)"
    fi
    die "application preflight failed (HTTP $http_code)"
  fi

  app_meta="$(dokploy_json app "$APP_JSON")" || die "could not parse the application response"

  APP_LABEL="$(printf '%s\n' "$app_meta" | sed -n '1p')"
  APP_SOURCE="$(printf '%s\n' "$app_meta" | sed -n '2p')"
  CURRENT_BUILD_PATH="$(printf '%s\n' "$app_meta" | sed -n '3p')"

  if [[ "$APP_SOURCE" != "drop" ]]; then
    printf 'warning: app sourceType is "%s", not "drop"; the upload will switch it to drop\n' "$APP_SOURCE" >&2
  fi

  http_code="$(
    curl -sS --max-time 30 \
      -H "@$AUTH_HEADER" \
      -o "$DEPS_JSON" \
      -w '%{http_code}' \
      "$DOKPLOY_URL/api/deployment.all?applicationId=$DOKPLOY_APP_ID"
  )" || true

  if [[ "$http_code" == "200" ]]; then
    PREVIOUS_DEPLOYMENT_ID="$(dokploy_json latest "$DEPS_JSON" | cut -f1)" || PREVIOUS_DEPLOYMENT_ID=""
  else
    printf 'warning: deployment list returned HTTP %s; status polling may fail\n' "${http_code:-000}" >&2
  fi
else
  printf 'warning: DOKPLOY_API_KEY or DOKPLOY_APP_ID not set; skipping app preflight (dry run only)\n' >&2
fi

if [[ $BUILD_PATH_SET -eq 0 && -n "$CURRENT_BUILD_PATH" ]]; then
  BUILD_PATH="$CURRENT_BUILD_PATH"
fi

# ---------------------------------------------------------------- archive

if [[ -n "$ZIP_INPUT" ]]; then
  [[ -f "$ZIP_INPUT" ]] || die "zip not found: $ZIP_INPUT"
  ZIP="$(cd "$(dirname "$ZIP_INPUT")" && pwd)/$(basename "$ZIP_INPUT")"
else
  [[ -f "package.json" && -f "astro.config.mjs" && -f "deploy/Dockerfile" ]] || die "run from the repository root (package.json, astro.config.mjs, deploy/Dockerfile)"

  if [[ -n "$(git status --porcelain 2>/dev/null)" ]]; then
    printf 'warning: the working tree has uncommitted changes; they will be deployed too\n' >&2
  fi

  if [[ $SKIP_INSTALL -eq 0 ]]; then
    printf 'Installing dependencies (pnpm install --frozen-lockfile)...\n'
    pnpm install --frozen-lockfile --silent
  fi

  if [[ $SKIP_CHECK -eq 0 ]]; then
    printf 'Type-checking (astro check) and testing (vitest)...\n'
    pnpm -s astro check > "$TMP_DIR/check.log" 2>&1 || { cat "$TMP_DIR/check.log" >&2; die "astro check failed"; }
    pnpm -s vitest run --reporter=dot
  else
    printf 'warning: checks skipped\n' >&2
  fi

  # Unique per build; written into every page as <meta name="build"> and used for the live check.
  BUILD_ID="$(git describe --always --dirty 2>/dev/null || printf 'nogit')-$(date +%Y%m%d%H%M%S)"
  export PUBLIC_BUILD_ID="$BUILD_ID"

  printf 'Building (astro build)...\n'
  rm -rf dist
  pnpm -s build > "$TMP_DIR/build.log" 2>&1 || { cat "$TMP_DIR/build.log" >&2; die "build failed"; }
  [[ -f "dist/index.html" ]] || die "build finished but dist/index.html is missing"
  grep -qF -- "$BUILD_ID" dist/index.html || die "build id missing from dist/index.html"

  printf 'Checking links and media (check:dist)...\n'
  pnpm -s check:dist

  STAGE="$TMP_DIR/stage"
  mkdir -p "$STAGE"
  cp deploy/Dockerfile deploy/nginx.conf deploy/security-headers.conf "$STAGE/"
  cp -R dist "$STAGE/site"

  ZIP="$TMP_DIR/site.zip"
  (
    cd "$STAGE"
    find . -type f ! -name '.DS_Store' -print |
      sed 's|^\./||' |
      zip -q -X "$ZIP" -@
  )
fi

python3 - "$ZIP" <<'PY' || exit 1
import sys
import zipfile

path = sys.argv[1]
try:
    with zipfile.ZipFile(path) as archive:
        names = [
            name for name in archive.namelist()
            if not name.startswith("__MACOSX") and not name.endswith("/")
        ]
except (OSError, zipfile.BadZipFile) as error:
    sys.exit(f"invalid zip: {error}")

missing = [n for n in ("Dockerfile", "nginx.conf", "security-headers.conf", "site/index.html") if n not in names]
if missing:
    sys.exit("zip is missing: " + ", ".join(missing))
PY

ZIP_SIZE="$(wc -c < "$ZIP" | tr -d ' ')"
ZIP_SHA="$(
  python3 - "$ZIP" <<'PY'
import hashlib
import sys

digest = hashlib.sha256()
with open(sys.argv[1], "rb") as handle:
    for chunk in iter(lambda: handle.read(1024 * 1024), b""):
        digest.update(chunk)
print(digest.hexdigest())
PY
)"

KEEP_PATH=""
if [[ $KEEP -eq 1 ]]; then
  mkdir -p releases
  KEEP_PATH="releases/site-$(date +%Y%m%d-%H%M%S).zip"
  cp "$ZIP" "$KEEP_PATH"
fi

# What the live page must contain once the new build is served: its build id.
LIVE_MARKER="$(
  python3 - "$ZIP" <<'PY'
import re
import sys
import zipfile

with zipfile.ZipFile(sys.argv[1]) as archive:
    html = archive.read("site/index.html").decode("utf-8", errors="replace")
match = re.search(r'<meta name="build" content="([^"]+)"', html)
print(match.group(1) if match else "")
PY
)"

printf '\n'
printf 'Commit:     %s\n' "$(git describe --always --dirty 2>/dev/null || printf 'unknown')"
printf 'App:        %s (%s)\n' "$APP_LABEL" "$DOKPLOY_APP_ID"
printf 'Source:     %s\n' "${APP_SOURCE:-drop}"
printf 'Build path: %s\n' "${BUILD_PATH:-<archive root>}"
printf 'Archive:    %s (%s bytes)\n' "$ZIP" "$ZIP_SIZE"
printf 'SHA-256:    %s\n' "$ZIP_SHA"
printf 'Target:     %s%s\n' "$DOKPLOY_URL" "$DOKPLOY_DROP_PATH"
if [[ -n "$KEEP_PATH" ]]; then
  printf 'Saved:      %s\n' "$KEEP_PATH"
fi
printf '\n'

if [[ $DRY_RUN -eq 1 ]]; then
  printf 'Dry run: no upload.\n\n'
  print_zip="${KEEP_PATH:-$ZIP}"
  printf 'curl -X POST %s%s \\\n' "$DOKPLOY_URL" "$DOKPLOY_DROP_PATH"
  printf '  -H "x-api-key: <DOKPLOY_API_KEY>" \\\n'
  printf '  -F "applicationId=%s" \\\n' "$DOKPLOY_APP_ID"
  printf '  -F "zip=@%s" \\\n' "$print_zip"
  printf '  -F "dropBuildPath=%s"\n' "$BUILD_PATH"
  if [[ -z "$KEEP_PATH" ]]; then
    printf '\nnote: the archive path above is temporary; add --keep for a reusable file.\n'
  fi
  exit 0
fi

if [[ $ASSUME_YES -eq 0 ]]; then
  if [[ ! -t 0 ]]; then
    die "non-interactive shell; pass --yes to deploy"
  fi
  printf 'Deploy this archive to %s? [y/N] ' "$PUBLIC_URL"
  read -r reply
  case "$reply" in
    y|Y|yes|YES) ;;
    *) printf 'Aborted.\n'; exit 1 ;;
  esac
fi

# ---------------------------------------------------------------- upload

# Two minutes of slack for clock skew between this machine and the Dokploy server.
UPLOAD_STARTED="$(python3 -c 'import datetime as d; print((d.datetime.now(d.timezone.utc) - d.timedelta(minutes=2)).strftime("%Y-%m-%dT%H:%M:%S"))')"
printf 'Uploading...\n'
set +e
http_code="$(
  curl -sS --max-time 180 \
    -H "@$AUTH_HEADER" \
    -o "$UPLOAD_BODY" \
    -w '%{http_code}' \
    -F "applicationId=$DOKPLOY_APP_ID" \
    -F "zip=@$ZIP;type=application/zip" \
    --form-string "dropBuildPath=$BUILD_PATH" \
    "$DOKPLOY_URL$DOKPLOY_DROP_PATH"
)"
curl_rc=$?
set -e

if [[ $curl_rc -ne 0 ]]; then
  die "upload failed (curl exit $curl_rc)"
fi

if [[ "$http_code" != "200" ]]; then
  printf 'Dokploy response:\n' >&2
  cat "$UPLOAD_BODY" >&2
  if [[ "$http_code" == "401" ]]; then
    die "authentication failed (HTTP 401). Check DOKPLOY_API_KEY"
  fi
  if [[ "$http_code" == "404" ]]; then
    die "drop endpoint not found (HTTP 404). Check DOKPLOY_DROP_PATH"
  fi
  die "upload failed (HTTP $http_code)"
fi

printf 'Upload accepted (HTTP 200).\n'

if [[ $WAIT -eq 0 ]]; then
  printf 'Deployment queued; not waiting (--no-wait).\n'
  exit 0
fi

# ---------------------------------------------------------------- wait

printf 'Waiting for deployment'
deadline=$((SECONDS + DEPLOY_TIMEOUT))
last_status=""
deployment_id=""
deployment_status=""

while [[ $SECONDS -lt $deadline ]]; do
  if http_code="$(
    curl -sS --max-time 30 \
      -H "@$AUTH_HEADER" \
      -o "$DEPS_JSON" \
      -w '%{http_code}' \
      "$DOKPLOY_URL/api/deployment.all?applicationId=$DOKPLOY_APP_ID"
  )" && [[ "$http_code" == "200" ]]; then
    latest="$(dokploy_json latest "$DEPS_JSON")" || latest=$'	'

    IFS=$'\t' read -r deployment_id deployment_status deployment_created <<< "$latest"

    # A deployment counts only if it is new: not the one seen before upload, and not
    # created before the upload started (covers a failed preflight listing).
    if [[ -n "$deployment_id" && "$deployment_id" != "$PREVIOUS_DEPLOYMENT_ID" && ! "${deployment_created:0:19}" < "$UPLOAD_STARTED" ]]; then
      if [[ "$deployment_status" != "$last_status" ]]; then
        printf '\n  %s' "$deployment_status"
        last_status="$deployment_status"
      else
        printf '.'
      fi

      case "$deployment_status" in
        done)
          printf '\n'
          break
          ;;
        error|cancelled)
          printf '\n'
          printf 'Deployment %s: %s\n' "$deployment_id" "$deployment_status" >&2
          curl -sS --max-time 30 \
            -H "@$AUTH_HEADER" \
            -o "$LOGS_BODY" \
            "$DOKPLOY_URL/api/deployment.readLogs?deploymentId=$deployment_id&tail=100" \
            >/dev/null 2>&1 || true
          if [[ -s "$LOGS_BODY" ]]; then
            printf 'Last 100 log lines:\n' >&2
            cat "$LOGS_BODY" >&2
            printf '\n' >&2
          fi
          exit 1
          ;;
      esac
    else
      printf '.'
    fi
  else
    printf '.'
  fi
  sleep 3
done

if [[ "$deployment_status" != "done" ]]; then
  printf '\n'
  die "timed out after ${DEPLOY_TIMEOUT}s (last status: ${deployment_status:-unknown})"
fi

printf 'Deployment %s finished successfully.\n' "$deployment_id"

# ---------------------------------------------------------------- verify

if [[ -n "$LIVE_MARKER" ]]; then
  printf 'Checking %s' "$PUBLIC_URL"
  live_ok=0
  live_code=""
  for _ in $(seq 1 20); do
    live_code="$(
      curl -sS -L --max-time 20 \
        -H 'Cache-Control: no-cache' \
        -o "$LIVE_BODY" \
        -w '%{http_code}' \
        "$PUBLIC_URL/?deploy=$(date +%s)" 2>/dev/null
    )" || live_code="000"

    if [[ "$live_code" == "200" ]] && grep -qF -- "$LIVE_MARKER" "$LIVE_BODY"; then
      live_ok=1
      break
    fi
    printf '.'
    sleep 3
  done

  if [[ $live_ok -eq 1 ]]; then
    printf '
Live check: 200 OK, serving this build (%s).
' "$LIVE_MARKER"
  elif [[ "$live_code" == "200" ]]; then
    printf '
error: live site is 200 but still serves an older build (cache?)
' >&2
    exit 1
  else
    printf '
error: live check failed (last HTTP %s); is HTTPS valid?
' "${live_code:-000}" >&2
    exit 1
  fi
else
  printf 'No build ID or title found in the archive; skipping the live check.
'
fi

printf 'Deployed in %ss.\n' "$SECONDS"
