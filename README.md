# BIE PMU — Phase 2 POC

One HTML file. Supabase free tier. One tester. Many report families. 20 services.

## What Phase 2 adds over Phase 1

- **12 report families** detected from column headers: affiliation, fee, result, exam, admission, attendance, teacher, certificate, welfare, infrastructure, grievance and SMS.
- **20 PMU services** rendered from one shared engine — no per-service code paths.
- **Period comparison**: upload a second version of the same report and each service shows current vs previous counts and the delta.
- **Per-service CSV download** with watermark.
- **Honest statuses**: `DATA AVAILABLE`, `CONDITIONAL`, `MOCK` — a card existing is not proof of implementation.

## Run

Open https://madanannavarapu.github.io/bie-pmu-poc/bie_pmu.html and sign in with the tester account. Press **Run self-test** first. Upload a CSV/XLSX; the engine detects the family, maps columns, validates, versions, preserves the original in Storage and refreshes all 20 service cards.

## Supabase

Schema: `supabase/schema.sql` (5 tables + grants + RLS + private `uploads` bucket + 20 service definitions). Re-applying is safe.

GitHub Actions (manual):
- **Setup Supabase** — applies schema and ensures the tester exists
- **Inspect Supabase projects** — lists projects and verifies tester login + REST access

Secrets required: `SUPABASE_DB_PASSWORD`, `TESTER_EMAIL`, `TESTER_PASSWORD`, `SUPABASE_ACCESS_TOKEN`.

## Scope

- **In:** 20 original services, 12 report families, version comparison, downloadable reports, audit log.
- **Out (Phase 3):** 6 added services (36–41), conditional-service onboarding, delete/retention path, production hardening.

No real BIE data in this repository. Never commit a CSV/XLSX or a secret key.
