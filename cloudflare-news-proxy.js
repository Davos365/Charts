// Cloudflare Worker for the Charts app. Two jobs:
//  1) News proxy: ?u=<url> (the browser can't read these sites from davos365.github.io directly because of CORS).
//  2) Notifications while the app is closed: every 2 minutes checks the prices of your alerts, big moves and results of your stocks and new macro data,
//     and sends a push message to your devices. Needs a KV namespace bound as DATA and a Cron Trigger "*/2 * * * *".
const ALLOW = ["news-headlines.tradingview.com", "news-mediator.tradingview.com", "news.google.com", "query1.finance.yahoo.com", "query2.finance.yahoo.com", "finance.yahoo.com"];
const ORIGINS = ["https://davos365.github.io", "http://localhost:8767"];
const APP = "https://davos365.github.io/Charts/";
const PUSH_HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";

export default {
  async fetch(req, env = {}) {
    const origin = req.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Key",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(req.url);
    if (url.pathname.startsWith("/push/") || url.pathname === "/macro") {
      const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
      try { return await api(url.pathname, req, env, json); } catch (e) { return json({ error: String(e && e.message || e) }, 500); }
    }
    if (req.method !== "GET") return new Response("Method not allowed", { status: 405, headers: cors });

    let target;
    try { target = new URL(url.searchParams.get("u")); }
    catch { return new Response("OK – news proxy is running. Use ?u=<url>", { status: 200, headers: cors }); }
    if (target.protocol !== "https:" || !ALLOW.includes(target.hostname)) return new Response("Forbidden", { status: 403, headers: cors });

    const r = await fetch(target.toString(), {
      headers: { "User-Agent": UA, "Accept": "application/json, application/xml, text/xml, */*" },
      cf: { cacheTtl: 120, cacheEverything: true },
    });
    return new Response(r.body, {
      status: r.status,
      headers: { ...cors, "Content-Type": r.headers.get("Content-Type") || "application/json", "Cache-Control": "public, max-age=120" },
    });
  },
  async scheduled(event, env) { await tick(env, Date.now()); },
};

// ---------- API for the app ----------
const getJ = async (env, k, d) => { const v = await env.DATA.get(k); return v == null ? d : JSON.parse(v); };
const putJ = (env, k, v) => env.DATA.put(k, JSON.stringify(v));

async function api(path, req, env, json) {
  if (path === "/macro") return json({ events: await macroEvents(Date.now() - 864e5, Date.now() + 14 * 864e5) });
  if (!env.DATA) return json({ error: "no-kv" }, 501); // the KV namespace is not bound yet
  if (path === "/push/info") return json({ v: 6, vapid: (await vapidKeys(env)).pub });

  // The key is made by the app and synced only between your devices. The first device that registers sets it.
  const key = req.headers.get("X-Key") || "";
  if (key.length < 32) return json({ error: "key" }, 401);
  const hash = b64(new Uint8Array(await crypto.subtle.digest("SHA-256", utf(key)))), known = await env.DATA.get("auth");
  if (known && known !== hash) return json({ error: "key" }, 401);

  if (path === "/push/state") { const cfg = await getJ(env, "cfg", { alerts: [] }), subs = await getJ(env, "subs", []); return json({ ...(await getJ(env, "state", { a: {} })), devices: subs.length, names: subs.map(s => s.name), alerts: cfg.alerts.length, mkt: !!cfg.mkt, lim: !!(cfg.mkt && cfg.mkt.pf), day: !!(cfg.mkt && cfg.mkt.pf) }); }
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const text = await req.text(); if (text.length > 200000) return json({ error: "size" }, 413);
  const body = JSON.parse(text || "{}");

  if (path === "/push/sub") {
    const s = body.sub, u = new URL(s.endpoint);
    if (u.protocol !== "https:" || !PUSH_HOSTS.test(u.hostname)) return json({ error: "endpoint" }, 400);
    if (!known) await env.DATA.put("auth", hash);
    const subs = await getJ(env, "subs", []), rest = subs.filter(x => x.endpoint !== s.endpoint);
    if (!body.remove) rest.push({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth }, name: String(body.name || "").slice(0, 40) });
    if (JSON.stringify(rest) !== JSON.stringify(subs)) await putJ(env, "subs", rest.slice(-10));
    return json({ ok: true, devices: rest.length });
  }
  if (!known) return json({ error: "key" }, 401);
  if (path === "/push/alerts") {
    const cfg = { alerts: (body.alerts || []).slice(0, 200), macro: body.macro || {}, mkt: body.mkt || {} };
    if (JSON.stringify(cfg) !== await env.DATA.get("cfg")) await putJ(env, "cfg", cfg);
    return json({ ok: true, alerts: cfg.alerts.length });
  }
  if (path === "/push/test") {
    const res = await sendAll(env, [{ title: "✅ Oznámení fungují", body: "Takhle ti přijde alert, i když je aplikace zavřená.", tag: "test" }]);
    return json({ ok: res.some(x => x.status < 300), res });
  }
  return json({ error: "not found" }, 404);
}

// ---------- every 2 minutes ----------
async function tick(env, now) {
  if (!env.DATA) return;
  const subs = await getJ(env, "subs", []); if (!subs.length) return;
  const cfg = await getJ(env, "cfg", { alerts: [], macro: {} }), out = [];
  try { out.push(...await checkAlerts(env, cfg.alerts, now)); } catch (e) { console.log("alerts", e && e.message); }
  try { out.push(...await checkMacro(env, cfg.macro || {}, now)); } catch (e) { console.log("macro", e && e.message); }
  try { out.push(...await checkMarket(env, cfg.mkt || {}, now)); } catch (e) { console.log("market", e && e.message); }
  if (out.length) await sendAll(env, out);
}

// ---------- alerts ----------
const REARM = 0.005; // same as in the app: armed again once the price is 0.5 % away
const num = v => { const d = Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 1 ? 2 : 4; return v.toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0").replace(".", ","); };
const numFull = v => { const s = Number(v.toFixed(Math.abs(v) >= 1 ? 2 : 5)).toString().split("."); return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + (s[1] ? "," + s[1] : ""); };

function level(a, now) {
  if (!a.seg) return a.lvl;
  const [t1, p1, t2, p2, ends] = a.seg, t = now / 1000;
  if (t1 === t2) return p2;
  if (ends && t > Math.max(t1, t2)) return null; // the drawn segment is over
  return p1 + (p2 - p1) * (t - t1) / (t2 - t1);
}
// One alert against one price; changes st, returns a message or null
function step(a, st, px, now) {
  const m = px * REARM, tail = (a.note ? " · " + a.note : "");
  if (a.kind === "zone") {
    const inside = px >= a.lo && px <= a.hi, range = numFull(a.lo) + " – " + numFull(a.hi);
    if (st.fired) { if (px < a.lo - m || px > a.hi + m) { st.fired = false; st.dir = "in"; } return null; }
    if (st.dir === "in" ? !inside : inside) return null;
    const how = st.dir === "in" ? "vstoupila do zóny" : px > a.hi ? "opustila zónu nahoru" : "opustila zónu dolů";
    Object.assign(st, { fired: true, hit: now, px });
    return { title: `🔔 ${a.name} ${how}`, body: `Cena ${numFull(px)} · zóna ${range}${tail}`, tag: "a" + a.id, sym: a.sym };
  }
  const l = level(a, now); if (l == null) return null;
  const up = st.dir === "above";
  if (st.fired) { if (up ? px < l - m : px > l + m) st.fired = false; return null; }
  if (up ? px < l : px > l) return null;
  Object.assign(st, { fired: true, hit: now, px });
  return { title: `🔔 ${a.name} ${up ? "nad" : "pod"} ${numFull(l)}`, body: `Cena ${numFull(px)}${a.kind === "line" ? " · čára v grafu" : ""}${tail}`, tag: "a" + a.id, sym: a.sym };
}
async function checkAlerts(env, alerts, now) {
  if (!alerts.length) return [];
  const saved = await getJ(env, "state", { a: {}, run: 0 }), a0 = JSON.stringify(saved.a), st = { a: {}, run: saved.run }, out = [];
  const px = await prices([...new Set(alerts.map(a => a.sym))]);
  for (const a of alerts) {
    const old = saved.a[a.id], s = st.a[a.id] = old && old.at === a.at ? { ...old } : { at: a.at, dir: a.dir, fired: !!a.fired, hit: a.hit || 0 };
    if (!(px[a.sym] > 0)) continue;
    const msg = step(a, s, px[a.sym], now); if (msg) out.push(msg);
  }
  st.missing = alerts.map(a => a.sym).filter((s, i, x) => !(px[s] > 0) && x.indexOf(s) === i);
  // KV allows 1000 writes a day for free: write only on a change, plus a "still running" mark every 30 min
  if (JSON.stringify(st.a) !== a0 || now - (st.run || 0) > 18e5) { st.run = now; await putJ(env, "state", st); }
  return out; // state is saved first, so a failed push can't repeat forever
}
// Prices: TradingView for everything (US stocks 15 min late), then Yahoo for US stocks (nearly live) and for what's missing
const US = /^(NASDAQ|NYSE|AMEX|ARCA|NYSEARCA|BATS):/;
const YMAP = { "TVC:VIX": "^VIX", "CBOE:VIX": "^VIX", "SP:SPX": "^GSPC", "TVC:SPX": "^GSPC", "TVC:USOIL": "CL=F", "TVC:UKOIL": "BZ=F", "TVC:GOLD": "GC=F", "FX_IDC:USDCZK": "CZK=X", "FX_IDC:EURCZK": "EURCZK=X", "FX_IDC:EURUSD": "EURUSD=X" };
const yahooSym = s => { if (US.test(s)) return s.split(":")[1].replace(/\./g, "-"); if (YMAP[s]) return YMAP[s]; const c = s.match(/^[A-Z]+:([A-Z0-9]+?)USD[TC]?(\.P)?$/); return c && /^(BINANCE|BYBIT|COINBASE|KRAKEN|BITSTAMP|OKX)/.test(s) ? c[1] + "-USD" : null; };
async function prices(syms) {
  const out = {};
  try {
    const r = await fetch("https://scanner.tradingview.com/global/scan", { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/json" }, body: JSON.stringify({ symbols: { tickers: syms }, columns: ["close"] }) });
    (await r.json()).data.forEach(x => { if (x.d[0] > 0) out[x.s] = x.d[0]; });
  } catch {}
  const want = syms.filter(s => yahooSym(s) && (US.test(s) || !out[s]));
  for (let i = 0; i < want.length; i += 20) {
    const part = want.slice(i, i + 20);
    try {
      const r = await fetch("https://query2.finance.yahoo.com/v8/finance/spark?range=1d&interval=5m&symbols=" + encodeURIComponent(part.map(yahooSym).join(",")), { headers: { "User-Agent": UA } });
      const j = await r.json();
      for (const s of part) {
        const c = ((j[yahooSym(s)] || {}).close || []).filter(v => v > 0), v = c[c.length - 1];
        if (v && (!out[s] || Math.abs(v / out[s] - 1) < 0.25)) out[s] = v; // nonsense guard
      }
    } catch {}
  }
  return out;
}

// ---------- macro data ----------
const CS = [[/^Core Inflation Rate/, "Jádrová inflace"], [/^Inflation Rate/, "Inflace"], [/^Core PCE Price Index/, "Jádrová inflace PCE"], [/^PCE Price Index/, "Inflace PCE"], [/^Core PPI/, "Jádrové ceny výrobců"], [/^PPI/, "Ceny výrobců (PPI)"],
  [/^Non Farm Payrolls/, "Nová pracovní místa (NFP)"], [/^Unemployment Rate/, "Nezaměstnanost"], [/^JOLTs/, "Volná pracovní místa (JOLTs)"], [/^Initial Jobless/, "Žádosti o podporu"], [/^ADP/, "Zaměstnanost ADP"],
  [/^Retail Sales/, "Maloobchodní tržby"], [/^GDP Growth/, "Růst HDP"], [/^ISM Manufacturing/, "ISM ve výrobě"], [/^ISM Services/, "ISM ve službách"], [/^Michigan/, "Spotřebitelská důvěra (Michigan)"], [/^CB Consumer/, "Spotřebitelská důvěra (CB)"],
  [/^Durable Goods/, "Objednávky zboží dlouhodobé spotřeby"], [/^Personal Income/, "Příjmy domácností"], [/^Personal Spending/, "Výdaje domácností"], [/^Building Permits/, "Stavební povolení"], [/^Housing Starts/, "Zahájené stavby"], [/^Existing Home/, "Prodeje starších domů"], [/^New Home/, "Prodeje nových domů"],
  [/^Deposit Facility/, "Depozitní sazba ECB"], [/^ECB Interest/, "Rozhodnutí ECB o sazbách"], [/^(Fed )?Interest Rate/, null], [/^CNB Interest/, "Rozhodnutí ČNB o sazbách"]];
function czName(t, cc) {
  const hit = CS.find(([re]) => re.test(t)); if (!hit) return t;
  const base = hit[1] || (cc === "US" ? "Rozhodnutí Fedu o sazbách" : cc === "CZ" ? "Rozhodnutí ČNB o sazbách" : "Rozhodnutí o sazbách");
  return base + (/\bYoY\b/.test(t) ? " meziročně" : /\bMoM\b/.test(t) ? " meziměsíčně" : /\bQoQ\b/.test(t) ? " mezičtvrtletně" : "") + (/Flash|Prel|Adv/.test(t) ? " (předběžně)" : "");
}
const FLAG = { US: "🇺🇸", EU: "🇪🇺", CZ: "🇨🇿" };
async function macroEvents(from, to) {
  const q = (cc, imp) => fetch(`https://economic-calendar.tradingview.com/events?from=${new Date(from).toISOString()}&to=${new Date(to).toISOString()}&countries=${cc}&minImportance=${imp}`, { headers: { Origin: "https://www.tradingview.com", "User-Agent": UA } }).then(r => { if (!r.ok) throw new Error("macro " + r.status); return r.json(); }).then(j => j.result || []);
  const [big, cz] = await Promise.all([q("US,EU", 1), q("CZ", 0).catch(() => [])]); // Czech data are never marked as important → pick the main ones
  return [...big, ...cz.filter(e => e.importance >= 1 || /interest rate|^inflation rate yoy|^gdp growth/i.test(e.title))]
    .map(e => ({ id: String(e.id), t: Date.parse(e.date), cc: e.country, name: czName(e.title, e.country), act: e.actual ?? null, fc: e.forecast ?? null, prev: e.previous ?? null, unit: (e.scale ? { K: " tis.", M: " mil.", B: " mld." }[e.scale] || " " + e.scale : "") + (e.unit === "%" ? " %" : ""), per: e.referencePeriod || e.period || "" }))
    .sort((a, b) => a.t - b.t);
}
const val = (e, v) => String(v).replace(".", ",") + e.unit;
const prague = t => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(t).map(x => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, time: `${+p.hour}:${p.minute}`, min: +p.hour * 60 + +p.minute }; };

async function checkMacro(env, set, now) {
  if (!set.morning && !set.result) return [];
  const out = [], p = prague(now);
  let cal = await getJ(env, "macro", { at: 0, ev: [], told: [], day: "" }), dirty = false;
  const load = async () => { cal.ev = await macroEvents(now - 6 * 36e5, now + 36 * 36e5); cal.at = now; dirty = true; };
  if (now - cal.at > 4 * 36e5) await load();
  if (set.morning && p.min >= 450 && p.min < 720 && cal.day !== p.day) { // 7:30–12:00, once a day
    if (now - cal.at > 36e5) await load();
    const today = cal.ev.filter(e => prague(e.t).day === p.day && e.act == null);
    if (today.length) out.push({ title: `📅 Dnes ${today.length === 1 ? "vychází důležitá zpráva" : "vychází důležitá data"}`, body: today.map(e => `${prague(e.t).time} ${FLAG[e.cc] || ""} ${e.name}${e.fc != null ? ` (čeká se ${val(e, e.fc)})` : ""}`).join("\n"), tag: "macro-day" });
    cal.day = p.day; dirty = true;
  }
  if (set.result) {
    // Released within the last 45 min and not reported yet (speeches etc. have no numbers → skipped)
    const due = () => cal.ev.filter(e => e.t <= now && now - e.t < 27e5 && (e.fc != null || e.prev != null) && !cal.told.includes(e.id));
    if (due().length) {
      const before = JSON.stringify(cal.ev); cal.ev = await macroEvents(now - 6 * 36e5, now + 36 * 36e5); // written to KV only when something changed
      if (JSON.stringify(cal.ev) !== before) { cal.at = now; dirty = true; }
      const done = due().filter(e => e.act != null);
      if (done.length) {
        cal.told = [...cal.told, ...done.map(e => e.id)].slice(-60); dirty = true;
        const line = e => `${FLAG[e.cc] || ""} ${e.name}: ${val(e, e.act)}${e.fc != null ? ` (${e.act > e.fc ? "víc" : e.act < e.fc ? "míň" : "přesně tolik"}, ${e.act === e.fc ? "kolik se čekalo" : "než se čekalo " + val(e, e.fc)})` : ""}${e.prev != null ? `, minule ${val(e, e.prev)}` : ""}`;
        out.push(done.length === 1 ? { title: "📊 " + done[0].name, body: line(done[0]), tag: "macro-" + done[0].id } : { title: "📊 Nová makrodata", body: done.map(line).join("\n"), tag: "macro-" + done[0].id });
      }
    }
  }
  if (dirty) await putJ(env, "macro", cal);
  return out;
}

// ---------- your stocks: big moves, earnings results, summary before the open (US stocks) ----------
const nyTime = t => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(t).map(x => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute, work: !/Sat|Sun/.test(p.weekday) }; };
const MCOLS = ["close", "change", "premarket_change", "postmarket_change", "current_session", "earnings_release_date", "earnings_release_next_date", "earnings_per_share_fq", "earnings_per_share_forecast_fq", "revenue_fq", "revenue_forecast_fq", "fiscal_period_end_fq", "description"];
const sgn = v => (v > 0 ? "+" : "−") + String(Math.abs(v).toFixed(1)).replace(".", ",") + " %";
const bil = v => v >= 1e9 ? (v / 1e9).toFixed(1).replace(".", ",") + " mld." : Math.round(v / 1e6) + " mil.";
const versus = (a, f) => a == null || f == null ? "" : a > f ? " ✅ nad odhadem " : a < f ? " ❌ pod odhadem " : " přesně podle odhadu ";
const ROUNDUP = /(stocks (to watch|rise|fall|gain|drop|rally|slump|move)|sector update|market (wrap|update|movers|close)|midday|pre-?market|top (stories|movers|gainers|losers)|movers|stock market today|futures|dow |s&p 500| vs\.? |better (stock|buy|investment)|which stock)/i;
const UPW = /\b(rise|rises|rising|rose|jumps?|jumped|soars?|soared|surges?|surged|gains?|gained|rally|rallies|rallied|climbs?|climbed|pops|popped|higher)\b/i;
const DOWNW = /\b(falls?|falling|fell|drops?|dropped|plunges?|plunged|sinks?|sank|tumbles?|tumbled|slumps?|slumped|slides?|slid|slips?|slipped|sell-?off|lower|down)\b/i;
const OPINION = /(should (investors|you|i)\b|is it (time|too late)|time to buy|heading into 20\d\d|prediction|where will|millionaire|\d+ (reasons?|stocks?)\b)/i;
// The newest headline about the company that does not contradict the move: { cs }, or { en } when the translator refuses the server
async function whyMove(sym, desc, v) {
  try {
    const t = sym.split(":")[1], first = String(desc || "").split(/[\s,.]/)[0], same = v > 0 ? UPW : DOWNW, against = v > 0 ? DOWNW : UPW;
    const j = await (await fetch(`https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(t.replace(/\./g, "-"))}&quotesCount=0&newsCount=12`, { headers: { "User-Agent": UA } })).json();
    const about = s => (first.length > 2 && s.toLowerCase().includes(first.toLowerCase())) || new RegExp(`(^|[^A-Za-z])${t.replace(/\W/g, "")}([^A-Za-z]|$)`).test(s);
    const n = (j.news || []).filter(x => Date.now() / 1000 - x.providerPublishTime < 36 * 3600 && about(x.title) && !ROUNDUP.test(x.title) && !OPINION.test(x.title) && (same.test(x.title) || !against.test(x.title))).sort((a, b) => b.providerPublishTime - a.providerPublishTime)[0];
    if (!n) return {};
    try { const r = await (await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=cs&dt=t&q=" + encodeURIComponent(n.title))).json(); return { cs: r[0].map(x => x[0]).join("") }; } catch { return { en: n.title }; }
  } catch { return {}; }
}
async function checkMarket(env, set, now) {
  const watch = (set.watch || []).filter(x => US.test(x[0])).slice(0, 200); if (!watch.length || !(set.moves || set.results || set.open || set.close || (set.pf || []).some(x => x.max > 0 || x.drift > 0))) return [];
  const ny = nyTime(now), p = prague(now);
  if (p.min >= 23 * 60 || p.min < 7 * 60) return []; // quiet night; results from the evening come at 7:00
  const session = ny.work && ny.min >= 420 && ny.min < 1200; // 7:00–20:00 New York
  if (!session && now % 18e5 >= 12e4) return []; // outside of it look only every 30 min (results)
  const r = await fetch("https://scanner.tradingview.com/global/scan", { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/json" }, body: JSON.stringify({ symbols: { tickers: watch.map(x => x[0]) }, columns: MCOLS }) });
  const names = Object.fromEntries(watch), rows = (await r.json()).data.map(x => ({ sym: x.s, name: names[x.s], ...Object.fromEntries(MCOLS.map((c, i) => [c, x.d[i]])) }));
  const saved = await getJ(env, "mkt", { mv: {}, fp: {}, open: "" }), before = JSON.stringify(saved), st = { mv: {}, fp: {}, open: saved.open, close: saved.close }, out = [];
  for (const w of watch) { if (saved.fp[w[0]]) st.fp[w[0]] = saved.fp[w[0]]; const m = saved.mv[w[0]]; if (m && m.d.startsWith(ny.day)) st.mv[w[0]] = m; }
  // Portfolios: the app sends weights with the price they were counted at; here they are moved to the current price
  const px = Object.fromEntries(rows.map(q => [q.sym, q.close])), pfs = (set.pf || []).slice(0, 10).map(x => {
    const h = (x.h || []).map(([s, w, p0, t]) => ({ s, t, w: w * (px[s] > 0 && p0 > 0 ? px[s] / p0 : 1) })), rest = Math.max(0, 100 - (x.h || []).reduce((a, y) => a + y[1], 0)), sum = rest + h.reduce((a, y) => a + y.w, 0);
    return { n: x.n, max: +x.max || 0, drift: +x.drift || 0, h: h.map(y => ({ ...y, w: sum ? y.w / sum * 100 : 0 })) }; });
  const whose = s => pfs.map(x => { const y = x.h.find(z => z.s === s); return y ? `${x.n} ${Math.round(y.w)} %` : ""; }).filter(Boolean).join(" · "), n1 = v => v.toFixed(1).replace(".", ",").replace(",0", "");
  st.lim = saved.lim || {};
  if (session && ny.min >= 588 && ny.min < 975) { // position over the limit or far from its target: once, until it comes back by a point
    const lim = {}, hit = [];
    for (const x of pfs) for (const y of x.h) for (const [k, on, v, l] of [["m", x.max > 0, y.w, x.max], ["d", x.drift > 0 && y.t > 0, Math.abs(y.w - y.t), x.drift]]) {
      const id = `${x.n}|${y.s}${k}`; if (!on || v < l - (st.lim[id] ? 1 : 0)) continue;
      lim[id] = 1; if (!st.lim[id]) hit.push({ sym: y.s, t: `${names[y.s] || y.s.split(":")[1]} · ${x.n}`, b: k === "m" ? `tvoří ${n1(y.w)} % portfolia (tvoje hranice ${n1(l)} %)` : `má ${n1(y.w)} %, cíl je ${n1(y.t)} %` });
    }
    st.lim = lim;
    if (hit.length === 1) out.push({ title: "⚖️ " + hit[0].t, body: hit[0].b[0].toUpperCase() + hit[0].b.slice(1), tag: "lim", go: "today" });
    else if (hit.length) out.push({ title: `⚖️ ${hit.length} pozic mimo tvoje hranice`, body: hit.slice(0, 8).map(h => `${h.t}: ${h.b}`).join("\n"), tag: "lim", go: "today" });
  }
  const thr = Math.max(1, +set.thr || 5), moved = [];
  for (const q of rows) {
    const s = String(q.current_session || ""), pre = /^pre/.test(s), post = /^post/.test(s), mkt = s === "market";
    const ext = post ? q.postmarket_change : pre ? q.premarket_change : null;
    // A new quarter appeared in the data = results are out
    const fp = q.fiscal_period_end_fq, old = saved.fp[q.sym];
    if (fp && fp !== old) {
      st.fp[q.sym] = fp;
      if (set.results && old && fp > old && q.earnings_per_share_fq != null && now / 1000 - q.earnings_release_date < 4 * 86400) {
        const e = q.earnings_per_share_fq, ef = q.earnings_per_share_forecast_fq, rv = q.revenue_fq, rf = q.revenue_forecast_fq, n2 = v => v.toFixed(2).replace(".", ",");
        out.push({ title: `📊 ${q.name}: výsledky ${ef == null ? "jsou venku" : e >= ef ? "překonaly odhad" : "zaostaly za odhadem"}`, tag: "res" + q.sym, sym: q.sym,
          body: (whose(q.sym) ? whose(q.sym) + "\n" : "") + `Zisk na akcii ${n2(e)}${versus(e, ef)}${ef != null && e !== ef ? n2(ef) : ""}` + (rv ? `\nTržby ${bil(rv)}${versus(rv, rf)}${rf ? bil(rf) : ""}` : "") + (ext ? `\nAkcie ${post ? "po zavření" : "před otevřením"} ${sgn(ext)}` : "") });
      }
    }
    // Big move: once when it crosses the limit, again at each further multiple (5 %, 10 %, 15 %…). Prices are 15 min late,
    // so the first 18 minutes of a session could still show yesterday's numbers.
    if (!set.moves || !session) continue;
    const v = pre && ny.min < 570 ? ext : mkt && ny.min >= 588 && ny.min < 975 ? q.change : post && ny.min >= 978 ? ext : null;
    if (v == null || Math.abs(v) > 90) continue;
    const lv = Math.floor(Math.abs(v) / thr), d = ny.day + (post ? "p" : ""), m = st.mv[q.sym];
    if (lv < 1 || (m && m.d === d && lv <= m.lv && Math.sign(v) === m.s)) continue;
    st.mv[q.sym] = { d, lv, s: Math.sign(v) }; moved.push({ ...q, v, when: pre ? " před otevřením" : post ? " po zavření" : "" });
  }
  moved.sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  const why = await Promise.all(moved.slice(0, 4).map(q => whyMove(q.sym, q.description, q.v))), txt = i => why[i] ? why[i].cs || why[i].en || "" : "", en = why.map(w => w.en).filter(Boolean); // English ones get translated on the device
  if (moved.length > 3) out.push({ title: `⚡ ${moved.length} tvých akcií se výrazně hýbe`, body: moved.slice(0, 8).map((q, i) => `${q.name} ${sgn(q.v)}${txt(i) && i < 2 ? " – " + txt(i) : ""}`).join("\n"), tag: "moves", en });
  else moved.forEach((q, i) => out.push({ title: `${q.v > 0 ? "🚀" : "🔻"} ${q.name} ${sgn(q.v)}${q.when}`, body: (whose(q.sym) ? whose(q.sym) + "\n" : "") + (txt(i) || "Bez čerstvé zprávy o firmě, může jít o pohyb trhu nebo sektoru."), tag: "mv" + q.sym, sym: q.sym, en: en.filter(t => t === txt(i)) }));
  // Summary half an hour before the open; on a holiday no stock is in the pre-market session
  if (set.open && session && ny.min >= 540 && ny.min < 568 && st.open !== ny.day && rows.some(q => /^pre/.test(q.current_session || ""))) {
    st.open = ny.day;
    const mv = rows.filter(q => q.premarket_change != null && Math.abs(q.premarket_change) >= 1).sort((a, b) => Math.abs(b.premarket_change) - Math.abs(a.premarket_change)).slice(0, 5);
    const er = rows.filter(q => q.earnings_release_next_date && nyTime(q.earnings_release_next_date * 1000).day === ny.day).map(q => q.name);
    out.push({ title: "☀️ Půl hodiny do otevření trhu", tag: "open", go: "today", body: (mv.length ? mv.map(q => `${q.name} ${sgn(q.premarket_change)}`).join(" · ") : "Tvoje akcie jsou před otevřením v klidu.") + (er.length ? `\nDnes výsledky: ${er.join(", ")}` : "") });
  }
  // After the close (prices are 15 min late): how each portfolio did; on a holiday no stock is in the after-hours session
  if (set.close && session && ny.min >= 978 && ny.min < 1035 && st.close !== ny.day && rows.some(q => /^post/.test(q.current_session || ""))) {
    st.close = ny.day;
    const ch = Object.fromEntries(rows.filter(q => q.change != null && q.change > -99).map(q => [q.sym, q.change]));
    const day = pfs.map(x => { const h = x.h.filter(y => ch[y.s] != null), now = h.reduce((a, y) => a + y.w, 0), was = h.reduce((a, y) => a + y.w / (1 + ch[y.s] / 100), 0); return was > 0 ? `${x.n} ${sgn((now / was - 1) * 100)}` : ""; }).filter(Boolean);
    const own = new Set(pfs.flatMap(x => x.h.map(y => y.s))), by = rows.filter(q => own.has(q.sym) && ch[q.sym] != null).sort((a, b) => b.change - a.change);
    if (day.length) out.push({ title: "📊 Den na burze", tag: "close", go: "today", body: day.join(" · ") + (by.length > 1 ? `\nNejlepší ${by[0].name} ${sgn(by[0].change)}, nejhorší ${by[by.length - 1].name} ${sgn(by[by.length - 1].change)}` : "") });
  }
  if (JSON.stringify(st) !== before) await putJ(env, "mkt", st);
  return out;
}

// ---------- Web Push (RFC 8291 encryption + VAPID signature), no libraries ----------
const utf = s => new TextEncoder().encode(s);
const b64 = a => { let s = ""; for (const x of a) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const join = (...p) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
async function vapidKeys(env) { // made once, stored only in your KV
  let k = await getJ(env, "vapid", null);
  if (!k) {
    const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    k = { pub: b64(new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey))), jwk: await crypto.subtle.exportKey("jwk", pair.privateKey) };
    await putJ(env, "vapid", k);
  }
  return k;
}
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
async function encrypt(sub, text) {
  const uaPub = unb64(sub.keys.p256dh), auth = unb64(sub.keys.auth);
  const own = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const ownPub = new Uint8Array(await crypto.subtle.exportKey("raw", own.publicKey));
  const peer = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: peer }, own.privateKey, 256));
  const ikm = await hkdf(auth, secret, join(utf("WebPush: info\0"), uaPub, ownPub), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await crypto.subtle.importKey("raw", await hkdf(salt, ikm, utf("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]);
  const nonce = await hkdf(salt, ikm, utf("Content-Encoding: nonce\0"), 12);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, cek, join(utf(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, 65]), ownPub, data);
}
async function sendAll(env, msgs) {
  const subs = await getJ(env, "subs", []), k = await vapidKeys(env), dead = new Set(), res = [];
  const sign = await crypto.subtle.importKey("jwk", k.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  // Many at once (a market drop) → one summary, not a flood
  const list = msgs.length > 4 ? [{ title: `🔔 ${msgs.length} upozornění`, body: msgs.map(m => m.title.replace(/^\S+ /, "")).join("\n"), tag: "many" }] : msgs;
  await Promise.all(subs.map(async s => {
    const head = b64(utf(JSON.stringify({ typ: "JWT", alg: "ES256" }))) + "." + b64(utf(JSON.stringify({ aud: new URL(s.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: APP })));
    const jwt = head + "." + b64(new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, sign, utf(head))));
    for (const m of list) {
      try {
        const r = await fetch(s.endpoint, { method: "POST", headers: { Authorization: `vapid t=${jwt}, k=${k.pub}`, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "43200", Urgency: "high" }, body: await encrypt(s, JSON.stringify(m)) });
        if (r.status === 404 || r.status === 410) dead.add(s.endpoint); // the app was removed from that device
        res.push({ name: s.name, status: r.status, text: r.ok ? "" : (await r.text()).slice(0, 200) });
      } catch (e) { res.push({ name: s.name, status: 599, text: String(e && e.message) }); }
    }
  }));
  if (dead.size) await putJ(env, "subs", subs.filter(s => !dead.has(s.endpoint)));
  return res;
}
