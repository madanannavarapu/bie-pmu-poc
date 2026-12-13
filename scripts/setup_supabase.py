"""Run from GitHub Actions: apply Phase 1 schema and create the one tester account.

Secrets come from GitHub Actions secrets, never from this file.
"""
import json
import os
import urllib.error
import urllib.request

import psycopg2

PROJECT = "phmempuguttuwrjobmbo"
PUBLISHABLE_KEY = "sb_publishable_YHfWVq1VSldK2UkHWX38qw_L8DlM6dR"

password = os.environ.get("SUPABASE_DB_PASSWORD")
email = os.environ.get("TESTER_EMAIL")
tester_password = os.environ.get("TESTER_PASSWORD")
if not all([password, email, tester_password]):
    raise SystemExit("Missing GitHub secrets: SUPABASE_DB_PASSWORD / TESTER_EMAIL / TESTER_PASSWORD")

schema_path = os.path.join(os.path.dirname(__file__), "..", "supabase", "schema.sql")
schema = open(schema_path, encoding="utf-8").read()

candidates = [
    ("aws-0-ap-south-1.pooler.supabase.com", 6543, f"postgres.{PROJECT}"),
    ("aws-0-ap-south-1.pooler.supabase.com", 5432, f"postgres.{PROJECT}"),
    ("aws-1-ap-south-1.pooler.supabase.com", 6543, f"postgres.{PROJECT}"),
    ("aws-2-ap-south-1.pooler.supabase.com", 6543, f"postgres.{PROJECT}"),
    (f"db.{PROJECT}.supabase.co", 5432, "postgres"),
]

chosen = None
for host, port, user in candidates:
    try:
        conn = psycopg2.connect(
            host=host, port=port, dbname="postgres", user=user,
            password=password, sslmode="require", connect_timeout=12,
        )
        chosen = (host, port, user)
        print("CONNECTED_VIA", host, port, user)
        break
    except Exception as exc:
        print("CONNECT_FAIL", host, port, type(exc).__name__, str(exc).strip()[:110])
if not chosen:
    raise SystemExit("No database connection variant worked")

conn.autocommit = True
try:
    with conn.cursor() as cur:
        cur.execute(schema)
        cur.execute("select tablename from pg_tables where schemaname='public' order by 1")
        print("TABLES:", ", ".join(r[0] for r in cur.fetchall()))
        cur.execute("select count(*) from public.service_registry")
        print("SERVICE_REGISTRY_ROWS:", cur.fetchone()[0])
finally:
    conn.close()
print("SCHEMA_OK")

# Supabase Auth signup is the supported way to create a user.
url = f"https://{PROJECT}.supabase.co/auth/v1/signup"
body = json.dumps({"email": email, "password": tester_password}).encode()
req = urllib.request.Request(
    url,
    data=body,
    method="POST",
    headers={
        "apikey": PUBLISHABLE_KEY,
        "Authorization": f"Bearer {PUBLISHABLE_KEY}",
        "Content-Type": "application/json",
        "User-Agent": "bie-pmu-setup",
    },
)
try:
    with urllib.request.urlopen(req, timeout=30) as resp:
        user = json.load(resp)
        print("TESTER_CREATED:", user.get("id"), user.get("email"))
except urllib.error.HTTPError as exc:
    detail = exc.read().decode()[:200]
    if exc.code == 422 and "registered" in detail.lower():
        print("TESTER_EXISTS: will confirm existing account")
    else:
        raise SystemExit(f"SIGNUP_FAILED {exc.code} {detail}")

conn = psycopg2.connect(
    host=chosen[0], port=chosen[1], dbname="postgres", user=chosen[2],
    password=password, sslmode="require", connect_timeout=12,
)
conn.autocommit = True
try:
    with conn.cursor() as cur:
        cur.execute(
            "update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) "
            "where email = %s",
            (email,),
        )
        print("TESTER_CONFIRMED_ROWS:", cur.rowcount)
finally:
    conn.close()
print("SETUP_OK")
