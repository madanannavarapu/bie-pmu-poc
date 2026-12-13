# BIE PMU — Phase 1 POC

One HTML file. Supabase free tier. One tester. One report family. One service.

## What Phase 1 proves

An employee signs in, uploads an affiliation report (CSV or Excel), the PMU parses, maps, validates, versions and preserves the original, then produces a **downloadable compliance board** (service #2). Upload a second file and it becomes version 2 — nothing is overwritten.

## Run locally

1. Create a free Supabase project at <https://supabase.com>.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
3. Create one Auth user (Authentication → Users → Add user) and note the email/password.
4. Open `bie_pmu.html`, set `SUPABASE_URL` and `SUPABASE_ANON_KEY` at the top of the script block.
5. Open the file in a browser, sign in, upload an affiliation CSV/XLSX.

The anon key is public by design. RLS and the private Storage bucket are the protection. **Never** put the `service_role` key in the HTML, and never commit a real data file.

## Hosting

Push to GitHub; GitHub Pages serves `bie_pmu.html` from `main`. A public repo is fine — there is no real data in this repository.

## Scope

- **In:** auth, upload, parse, map, validate, version, original preservation, audit, compliance board, download, second upload creates v2, self-test.
- **Out (later phases):** remaining 25 services, period comparison, other report families, Excel parser edge cases, delete/retention flow.

## Status

Phase 1 only. Not for live BIE data.
