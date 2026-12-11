// Cloudflare Worker – proxy for the Charts app's news (TradingView news, Google News, Yahoo Finance news + article pages for summaries).
// The browser can't read these from davos365.github.io directly (CORS), so the app asks this worker.
// Only GET requests to these news hosts are passed through; nothing else.
const ALLOW = ["news-headlines.tradingview.com", "news-mediator.tradingview.com", "news.google.com", "query1.finance.yahoo.com", "query2.finance.yahoo.com", "finance.yahoo.com"];
const ORIGINS = ["https://davos365.github.io", "http://localhost:8767"];

export default {
  async fetch(req) {
    const origin = req.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Vary": "Origin",
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "GET") return new Response("Method not allowed", { status: 405, headers: cors });

    let target;
    try { target = new URL(new URL(req.url).searchParams.get("u")); }
    catch { return new Response("OK – news proxy is running. Use ?u=<url>", { status: 200, headers: cors }); }
    if (target.protocol !== "https:" || !ALLOW.includes(target.hostname)) return new Response("Forbidden", { status: 403, headers: cors });

    const r = await fetch(target.toString(), {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36", "Accept": "application/json, application/xml, text/xml, */*" },
      cf: { cacheTtl: 120, cacheEverything: true },
    });
    return new Response(r.body, {
      status: r.status,
      headers: { ...cors, "Content-Type": r.headers.get("Content-Type") || "application/json", "Cache-Control": "public, max-age=120" },
    });
  },
};
