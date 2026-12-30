# Supabase access through Cloudflare proxy

## deployed

- Worker script: `bie-pmu-proxy` (`cloudflare-proxy.js`)
- URL: `https://bie-pmu-api.niadat.com`
- Route: `bie-pmu-api.niadat.com/*` on the `niadat.com` Cloudflare zone
- `bie_pmu.html` uses `SUPABASE_URL = 'https://bie-pmu-api.niadat.com'`

The Worker forwards Auth, REST and Storage requests to `https://phmempuguttuwrjobmbo.supabase.co` from Cloudflare's edge. No credentials are stored in the Worker.

## Why this was needed

Two separate issues blocked sign-in:

1. The Supabase free project auto-paused (`INACTIVE`) after inactivity, so its hostname stopped resolving everywhere. Restored via Management API `POST /v1/projects/phmempuguttuwrjobmbo/restore` → `ACTIVE_HEALTHY`.
2. The tester's network could not reach `*.supabase.co`. The proxy on `niadat.com` (already reachable) bridges that.

## Free-tier caution

Supabase pauses free projects after ~7 days of inactivity. If sign-in ever fails with `Failed to fetch`, check `GET /v1/projects/phmempuguttuwrjobmbo` with the Supabase access token; if status is `INACTIVE`, call `/restore` and wait for `ACTIVE_HEALTHY`.

Note: Cloudflare Bot Fight Mode on `niadat.com` may block non-browser scripts; normal browsers are fine.
