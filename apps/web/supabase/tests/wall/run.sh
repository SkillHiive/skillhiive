#!/bin/bash
# Runs the Wall migration against a throwaway local Postgres and checks it.
# Needs Postgres on PATH (initdb, pg_ctl, psql). Touches nothing outside a temp directory.
#   bash apps/web/supabase/tests/wall/run.sh
set -euo pipefail
export LC_ALL=en_US.UTF-8
HERE="$(cd "$(dirname "$0")" && pwd)"
MIG="$HERE/../../migrations"
TMP="$(mktemp -d)"
PORT=55434
trap 'pg_ctl -D "$TMP/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$TMP"' EXIT
initdb -D "$TMP/data" -U postgres -A trust --locale=en_US.UTF-8 >/dev/null
pg_ctl -D "$TMP/data" -o "-p $PORT -k $TMP" -l "$TMP/log" -w start >/dev/null
P() { psql -h "$TMP" -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -d t "$@"; }
psql -h "$TMP" -p $PORT -U postgres -q -c "create database t" >/dev/null

P -f "$HERE/../cue/stub.sql"
# The parts of the app's schema the Wall touches, as they really are.
P -c "alter table public.profiles add column displayname text, add column avatar text, add column banner text, add column bio text;"
P -c "create table public.today_projects (id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles(id), name text, is_public boolean not null default true);"
P -c "create table public.project_coding_time (project_id uuid primary key references public.today_projects(id) on delete cascade, user_id uuid, total_seconds bigint default 0, daily_breakdown jsonb not null default '[]'::jsonb, is_public boolean not null default false);"

P -f "$MIG/20261201000000_wall.sql" 2>&1 | grep -v NOTICE || true
P -f "$HERE/check.sql"
echo "wall: all checks passed"
