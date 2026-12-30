// Cloudflare Worker: reverse proxy to the BIE Supabase project.
// Deploy in Cloudflare dashboard -> Workers & Pages -> Create Worker -> paste this file.
// Then set SUPABASE_URL in bie_pmu.html to the Worker URL (no trailing slash).

const UPSTREAM = "https://phmempuguttuwrjobmbo.supabase.co";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Expose-Headers": "Content-Range, Content-Length, X-Total-Count",
};

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url = new URL(request.url);
    const headers = new Headers(request.headers);
    // Do not set Host: Workers derive it from the upstream URL.
    const init = { method: request.method, headers, redirect: "manual" };
    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = request.body;
      init.duplex = "half";
    }

    const resp = await fetch(UPSTREAM + url.pathname + url.search, init);
    const out = new Headers(resp.headers);
    for (const [k, v] of Object.entries(CORS)) out.set(k, v);
    out.delete("content-encoding");

    return new Response(resp.body, {
      status: resp.status,
      statusText: resp.statusText,
      headers: out,
    });
  },
};
