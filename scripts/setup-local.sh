#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Created .env from .env.example"
fi

if ! command -v psql >/dev/null 2>&1; then
  echo "PostgreSQL client tools were not found. Install PostgreSQL locally, then rerun this script."
  echo "Ubuntu/Debian: sudo apt-get install postgresql postgresql-contrib"
  exit 1
fi

if ! pg_isready -h 127.0.0.1 -p 5432 >/dev/null 2>&1; then
  echo "PostgreSQL is not accepting connections on 127.0.0.1:5432."
  echo "Start the local server, then rerun this script."
  exit 1
fi

if command -v sudo >/dev/null 2>&1 && sudo -n -u postgres psql -c "SELECT 1" >/dev/null 2>&1; then
  sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='cjc'" | grep -q 1 \
    || sudo -u postgres psql -c "CREATE USER cjc WITH PASSWORD 'cjc_local_dev';"
  sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='cjc_trade'" | grep -q 1 \
    || sudo -u postgres psql -c "CREATE DATABASE cjc_trade OWNER cjc;"
  sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='cjc_trade_test'" | grep -q 1 \
    || sudo -u postgres psql -c "CREATE DATABASE cjc_trade_test OWNER cjc;"
  sudo -u postgres psql -d cjc_trade -c "GRANT ALL ON SCHEMA public TO cjc;" >/dev/null
  sudo -u postgres psql -d cjc_trade_test -c "GRANT ALL ON SCHEMA public TO cjc;" >/dev/null
fi

python3 -m venv apps/api/.venv
apps/api/.venv/bin/pip install -q --upgrade pip
apps/api/.venv/bin/pip install -q -r apps/api/requirements.txt

npm --prefix apps/web install

echo "Local setup complete."
echo "API:  ./scripts/run-api.sh"
echo "Web:  ./scripts/run-web.sh"
echo "Test: ./scripts/run-tests.sh"
