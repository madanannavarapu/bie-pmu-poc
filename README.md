# BIE PMU — Phase 3 POC

One HTML file. Supabase free tier. One tester. 26 services.

## Phase 3 additions

- **26 services** (20 original + 6 added: 36 data quality, 37 staffing gaps, 38 certificate backlog, 39 welfare coverage, 40 exam logistics, 41 fee status).
- **Dataset retention**: each upload is listed with type, version, row count and status. **Delete** marks the dataset, removes the original from Storage, deletes its rows and columns, and records the outcome in the audit log.
- **Parser versions pinned**: `supabase-js@2.120.0`, `xlsx@0.18.5`.
- **RLS check** in the inspection workflow confirms anonymous clients cannot read uploaded rows.

## Run

https://madanannavarapu.github.io/bie-pmu-poc/bie_pmu.html — sign in with the tester account, press **Run self-test**, upload a CSV/XLSX, then upload a second period of the same report to see the comparison. Use **Refresh datasets** to see and delete uploads.

## Supabase

Schema: `supabase/schema.sql` (5 tables + grants + RLS + private `uploads` bucket + 26 service definitions). Safe to re-run.

GitHub Actions (manual):
- **Setup Supabase** — apply schema, ensure tester exists
- **Inspect Supabase projects** — list projects, verify login + REST, check anonymous RLS

Secrets: `SUPABASE_DB_PASSWORD`, `TESTER_EMAIL`, `TESTER_PASSWORD`, `SUPABASE_ACCESS_TOKEN`.

## Scope

In: 26 services, 12 report families, version comparison, per-service CSV download, dataset delete/retention, audit trail.
Out: production hardening, real BIE data, public views, other report families beyond the 12.

No real data or secret keys in this repository.
