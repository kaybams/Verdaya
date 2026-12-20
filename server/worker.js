// FarmLens Worker: serves the app (static assets in dist/) and the AI endpoint /api/diagnose,
// keeping the Anthropic key on the server (secret ANTHROPIC_API_KEY).
//
// What it enforces so the key cannot be abused:
//  - only POST from the app itself, or from ALLOWED_ORIGINS (comma separated)
//  - fixed model and max_tokens; the client cannot change them
//  - one user message with at most one image under ~1.5 MB of base64
//  - per-IP limits: 10 scans a minute (LIMITER binding) and DAILY_LIMIT a day if the KV namespace SCANS exists
//  - no photos or answers are stored

const MODEL = "claude-sonnet-5-5";
const MAX_TOKENS = 1200;
const MAX_IMAGE_B64 = 1_500_000;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== "/api/diagnose") {
      return env.ASSETS ? env.ASSETS.fetch(req) : new Response("Not found", { status: 404 });
    }
    const origin = req.headers.get("origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const okOrigin = origin === url.origin || allowed.includes("*") || allowed.includes(origin);
    const cors = {
      "access-control-allow-origin": okOrigin ? origin || "*" : "null",
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      vary: "origin",
    };
    const json = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, "content-type": "application/json" } });

    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return json({ error: "POST only" }, 405);
    if (!okOrigin) return json({ error: "origin not allowed" }, 403);

    let body;
    try {
      body = await req.json();
    } catch {
      return json({ error: "bad json" }, 400);
    }
    const msgs = Array.isArray(body?.messages) ? body.messages : [];
    if (msgs.length !== 1 || msgs[0].role !== "user" || !Array.isArray(msgs[0].content)) return json({ error: "one user message expected" }, 400);
    const images = msgs[0].content.filter((c) => c.type === "image");
    if (images.length > 1) return json({ error: "one photo per scan" }, 400);
    if (images[0] && (images[0].source?.data?.length ?? 0) > MAX_IMAGE_B64) return json({ error: "photo too large" }, 413);

    const ip = req.headers.get("cf-connecting-ip") || "anon";
    if (env.LIMITER) {
      const { success } = await env.LIMITER.limit({ key: ip });
      if (!success) return json({ error: "too many scans, wait a minute" }, 429);
    }
    if (!env.ANTHROPIC_API_KEY) return json({ error: "server key not set" }, 503);
    // per-IP daily limit
    if (env.SCANS) {
      const key = `${new Date().toISOString().slice(0, 10)}:${ip}`;
      const n = Number((await env.SCANS.get(key)) || 0);
      const limit = Number(env.DAILY_LIMIT || 30);
      if (n >= limit) return json({ error: "daily scan limit reached" }, 429);
      await env.SCANS.put(key, String(n + 1), { expirationTtl: 172800 });
    }

    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: MODEL, max_tokens: MAX_TOKENS, system: body.system, messages: msgs }),
    });
    return new Response(upstream.body, { status: upstream.status, headers: { ...cors, "content-type": "application/json" } });
  },
};
