# Fix: Supabase blocked on tester's network

The PMU page loads, but `*.supabase.co` is blocked on the tester's network, so sign-in fails with `Failed to fetch`.
Everything else (schema, data, 32 services, tester account) is fine.

## Fix in 3 minutes (no data migration)

1. Open **Cloudflare dashboard → Workers & Pages → Create Worker**.
2. Give it a name such as `bie-pmu-proxy`, deploy, then click **Edit code** and paste the whole contents of `cloudflare-proxy.js`. Save and deploy.
3. Copy the worker URL, e.g. `https://bie-pmu-proxy.<your-subdomain>.workers.dev`, and send it to the administrator.

The administrator changes one line in `bie_pmu.html`:

```js
const SUPABASE_URL = 'https://<your-worker>.workers.dev';
```

Then pushes to `main`. GitHub Pages rebuilds and the tester signs in with the same email/password. All requests, including Auth, Storage uploads and REST, are forwarded by Cloudflare to Supabase.

## Why this works

`workers.dev` resolves and responds on the tester's network while `phmempuguttuwrjobmbo.supabase.co` does not. Cloudflare's edge can reach Supabase, so the Worker bridges the gap. No credentials are in the Worker; it only forwards headers the browser sends.

## Verify

- The login screen shows `Supabase reachable (HTTP 401)` — that means the Worker is answering.
- Sign in with `bie.tester@niadat.com` and the PMU password.
- Press **Run self-test** (11 PASS lines), then upload a report.

## Alternative if Cloudflare is not available

Migrate the data layer from Supabase to Firebase (Firestore + Auth) — both `firestore.googleapis.com` and `identitytoolkit.googleapis.com` are reachable on this network. That needs a new Firebase project, a Web API key and a rewrite of the data calls. The Worker is much smaller.
