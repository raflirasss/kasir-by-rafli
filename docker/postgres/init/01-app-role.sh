#!/bin/bash
# Creates the application role and databases on first start of the container.
# The app role is deliberately unprivileged so Row Level Security applies to it.
set -euo pipefail

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" \
    --set=app_password="$KASIR_APP_PASSWORD" <<'SQL'
CREATE ROLE kasir_app LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE PASSWORD :'app_password';
CREATE DATABASE kasir OWNER kasir_app;
CREATE DATABASE kasir_test OWNER kasir_app;
SQL
