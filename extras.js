// extras.js – portfolio, earnings, compare, alerts, heatmap, extra charts, shortcuts, indicator templates, sync.
// Loaded after the main script; uses its globals (chart, bars, quotes, store, …) and its HOOKS.
(() => {
"use strict";

// ---------- shared UI ----------
const css = document.createElement("style");
css.textContent = `
  .xt { width:100%; border-collapse:collapse; font-variant-numeric:tabular-nums; font-size:13px; }
  .xt th { color:var(--muted); font-weight:500; font-size:11px; text-transform:uppercase; letter-spacing:.04em; text-align:right; padding:6px 6px; border-bottom:1px solid var(--line); white-space:nowrap; }
  .xt td { text-align:right; padding:7px 6px; border-bottom:1px solid #1c2130; white-space:nowrap; }
  .xt th:first-child, .xt td:first-child { text-align:left; }
  .xt tr.click { cursor:pointer; } .xt tr.click:hover td { background:#1c2130; }
  .xt tfoot td { font-weight:600; border-top:1px solid var(--line); border-bottom:0; }
  .xsum { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:8px; margin-bottom:14px; }
  .xsum div { background:var(--bg); border:1px solid var(--line); border-radius:8px; padding:10px 12px; }
  .xsum small { display:block; color:var(--muted); font-size:11px; }
  .xsum b { font-size:18px; font-variant-numeric:tabular-nums; }
  .xform { display:grid; grid-template-columns:auto 1fr; gap:8px 10px; align-items:center; margin:6px 0 12px; }
  .xform input, .xform select { font-size:15px; padding:7px 8px; }
  .xrow { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin:8px 0; }
  .xbtn { background:var(--bg); border:1px solid var(--line); color:var(--text); border-radius:6px; padding:7px 12px; cursor:pointer; font:inherit; font-size:13px; }
  .xbtn:hover { border-color:var(--accent); }
  .xbtn.danger { color:var(--down); }
  .xnote { color:var(--muted); font-size:12px; margin:6px 0; line-height:1.5; }
  .xpos { margin-top:8px; padding:7px 9px; background:var(--bg); border:1px solid var(--line); border-radius:6px; font-size:12px; }
  .xpos b { font-size:13px; }
  .heat { display:grid; grid-template-columns:repeat(auto-fill, minmax(96px, 1fr)); gap:4px; }
  .heat button { border:0; border-radius:6px; padding:10px 6px; color:#fff; cursor:pointer; font:inherit; text-align:center; min-height:62px; display:flex; flex-direction:column; justify-content:center; gap:2px; }
  .heat button b { font-size:14px; } .heat button span { font-size:12px; opacity:.95; font-variant-numeric:tabular-nums; }
  .heatH { color:var(--muted); font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.06em; margin:12px 0 6px; }
  #toasts { inset:auto; margin:0; padding:0; border:0; background:none; color:inherit; overflow:visible; position:fixed; right:14px; bottom:14px; z-index:80; display:flex; flex-direction:column; gap:8px; pointer-events:none; }
  .toast { pointer-events:auto; background:#1e2330; border:1px solid #e0b84a; color:var(--text); border-radius:8px; padding:10px 14px; box-shadow:0 8px 24px #000b; max-width:320px; font-size:13px; }
  .toast b { color:#e0b84a; }
  #minis { position:absolute; top:0; right:0; bottom:0; display:none; flex-direction:column; gap:1px; background:var(--line); }
  #minis.show { display:flex; }
  .mini { position:relative; flex:1; background:var(--bg); min-height:0; }
  .miniH { position:absolute; left:6px; top:4px; z-index:3; display:flex; gap:4px; align-items:center; }
  .miniH input { width:110px; padding:3px 6px; font-size:12px; text-transform:uppercase; }
  .miniH select { padding:3px 4px; font-size:12px; }
  .miniH button { background:var(--panel); border:1px solid var(--line); color:var(--text); border-radius:4px; padding:2px 7px; cursor:pointer; font-size:12px; }
  .miniC { position:absolute; inset:0; }
  .miniM { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; color:var(--muted); font-size:12px; text-align:center; padding:10px; }
  .tpl { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:14px; }
  .tpl span { display:inline-flex; align-items:center; gap:4px; background:var(--bg); border:1px solid var(--line); border-radius:999px; padding:4px 6px 4px 12px; }
  .tpl span button { background:none; border:0; color:var(--text); cursor:pointer; font:inherit; font-size:13px; padding:0; }
  .tpl span .x { font-size:15px; padding:0 4px; }
  kbd { background:var(--bg); border:1px solid var(--line); border-bottom-width:2px; border-radius:4px; padding:1px 6px; font-size:12px; font-family:inherit; }
`;
document.head.appendChild(css);
const toasts = document.createElement("div"); toasts.id = "toasts"; toasts.setAttribute("role", "status"); toasts.setAttribute("aria-live", "polite"); toasts.popover = "manual"; document.body.appendChild(toasts);
function toast(html, ms = 8000){ const t = document.createElement("div"); t.className = "toast"; t.innerHTML = html; toasts.appendChild(t);
  try { if (toasts.matches(":popover-open")) toasts.hidePopover(); toasts.showPopover(); } catch {} // above an open window too, not hidden behind it
  t.onclick = () => t.remove(); setTimeout(() => t.remove(), ms); }
window.toast = toast;

// Clickable rows (not buttons) work with the keyboard too: Tab to the row, Enter opens it
const ROWS = "tr.click, .tdR[data-go], .tdR[data-dep], .mover .top[data-go]";
const keyRows = root => root.querySelectorAll(ROWS).forEach(x => { if (x.tabIndex < 0) x.tabIndex = 0; });
addEventListener("keydown", e => { if (e.key === "Enter" && !e.defaultPrevented && e.target.matches(ROWS + ", #list li")){ e.preventDefault(); e.target.click(); } });

let asPage = false, openPage = null; // phone: dialogs opened from the bottom tabs are pages above the tab bar
function modal(title, build, wide){
  const d = document.createElement("dialog");
  d.innerHTML = `<header><h3></h3><button class="x" data-close aria-label="Zavřít">×</button></header><div class="body"></div>`;
  d.querySelector("h3").textContent = title; d.setAttribute("aria-label", title);
  if (wide) d.style.width = "min(920px, 96vw)";
  document.body.appendChild(d);
  d.querySelector("[data-close]").onclick = () => d.close();
  d.addEventListener("click", e => { if (e.target === d) d.close(); });
  d.addEventListener("close", () => d.remove());
  const body = d.querySelector(".body");
  new MutationObserver(() => keyRows(body)).observe(body, { childList:true, subtree:true });
  const rebuild = () => { body.innerHTML = ""; build(body, rebuild, d); };
  rebuild();
  if (mobile()){ const h = d.querySelector("h3"); h.tabIndex = -1; h.autofocus = true; } // no keyboard popping up
  if (asPage && mobile()) openPage(d); else d.showModal();
  return { d, rebuild };
}
const el = (tag, attrs = {}, html = "") => { const e = document.createElement(tag); Object.assign(e, attrs); if (html) e.innerHTML = html; return e; };
const svgI = p => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const SYMI = {
  portfolio: '<rect x="3" y="6" width="14" height="10" rx="1.5"/><path d="M7 6V4.5h6V6M3 10h14"/>',
  alert: '<path d="M10 3a4 4 0 014 4v3l1.5 3h-11L6 10V7a4 4 0 014-4zM8.5 15.5a1.5 1.5 0 003 0"/>',
  heat: '<rect x="3" y="3" width="6" height="6"/><rect x="11" y="3" width="6" height="6"/><rect x="3" y="11" width="6" height="6"/><rect x="11" y="11" width="6" height="6"/>',
  compare: '<path d="M2 14l4-4 3 2 4-5 5 3"/><path d="M2 9l4 2 3-3 4 3 5-4" stroke-dasharray="2 2"/>',
  layout: '<rect x="2.5" y="3.5" width="15" height="13" rx="1"/><path d="M10 3.5v13M10 10h7.5"/>',
  keys: '<rect x="2" y="5" width="16" height="10" rx="1.5"/><path d="M5 8h1M8 8h1M11 8h1M14 8h1M6 12h8"/>',
  cal: '<rect x="3" y="4.5" width="14" height="12" rx="1.5"/><path d="M3 8.5h14M7 3v3M13 3v3M6.5 12h2M11.5 12h2"/>',
  scr: '<path d="M3 4h14l-5.5 6.5V16l-3-1.5v-4z"/>',
  replay: '<path d="M4 4v12M8 5l8 5-8 5z"/>',
  alloc: '<circle cx="10" cy="10" r="7"/><path d="M10 3v7l5 5"/>',
  sync: '<path d="M4 9a6 6 0 0110.5-3.5L16 7M16 3v4h-4M16 11a6 6 0 01-10.5 3.5L4 13M4 17v-4h4"/>',
};
// Toolbar buttons (desktop) after the "Indikátory" button
const anchorBtn = $("indBtn");
function topBtn(icon, label, title, fn){
  const b = el("button", { className:"btn", title }, svgI(SYMI[icon]) + `<span class="hide-m xlbl">${label}</span>`);
  b.onclick = fn; anchorBtn.parentNode.insertBefore(b, $("shotBtn").previousElementSibling); return b;
}
// Phone: chips in the "⋯" sheet
HOOKS.moreSheet.push(g => {
  chip(g, svgI(SYMI.portfolio) + "<small>Portfolio</small>", false, () => { closeSheet(); openPortfolio(); });
  chip(g, svgI(SYMI.alert) + "<small>Alerty</small>", false, () => { closeSheet(); openAlerts(); });
  chip(g, svgI(SYMI.heat) + "<small>Heatmapa</small>", false, () => { closeSheet(); openHeatmap(); });
  chip(g, svgI(SYMI.compare) + "<small>Porovnat</small>", false, () => { closeSheet(); openCompare(); });
  chip(g, svgI(SYMI.sync) + "<small>Synchronizace</small>", false, () => { closeSheet(); openSync(); });
});
const fxToUSD = cur => !cur || cur === "USD" ? 1 : (quotes["FX_IDC:" + cur + "USD"] || {}).close || null;
const usdczk = () => (quotes["FX_IDC:USDCZK"] || {}).close || null;
const czk = v => v == null ? "–" : Math.round(v).toLocaleString("cs-CZ") + " Kč";
const money = (v, cur = "USD") => v == null || isNaN(v) ? "–" : fmt(v) + " " + cur;
// Amounts without "Kč" or "ks" after them get marked here; the rest is found by privScan (section 30)
let priv = store.get("priv", false); const amt = h => `<span class="amt"><i>${h}</i></span>`;

// =====================================================================
// 1) PORTFOLIOS – several portfolios (e.g. Family, Markétka, Dávos), import from Stocktracker .xlsx,
//    P/L in CZK and USD. Costs can be kept in CZK (as Stocktracker does with base currency CZK).
// =====================================================================
let portfolios = store.get("portfolios", null);
if (!portfolios){ const old = store.get("holdings", {}); portfolios = Object.keys(old).length ? { "Moje": old } : {}; store.set("portfolios", portfolios); }
let pfView = store.get("pfView", "Vše");
const savePf = () => { store.set("portfolios", portfolios); renderInfo(); drawVer++; };
const pfNames = () => Object.keys(portfolios);
const heldSyms = () => [...new Set(pfNames().flatMap(n => Object.keys(portfolios[n])))];
const heldQty = sym => pfNames().reduce((a, n) => a + ((portfolios[n][sym] || {}).qty || 0), 0);
HOOKS.extraTickers.push(() => {
  const curs = new Set(heldSyms().map(s => (quotes[s] || {}).currency).filter(c => c && c !== "USD" && c !== "CZK"));
  return ["FX_IDC:USDCZK", ...heldSyms(), ...[...curs].map(c => "FX_IDC:" + c + "USD")];
});
// A currency we didn't know about yet (e.g. CAD after the first quotes arrive) → fetch its rate right away, once
const fxAsked = new Set();
HOOKS.afterQuotes.push(() => {
  const need = heldSyms().map(s => (quotes[s] || {}).currency).filter(c => c && c !== "USD" && c !== "CZK").map(c => "FX_IDC:" + c + "USD").filter(t => !quotes[t] && !fxAsked.has(t));
  if (need.length){ need.forEach(t => fxAsked.add(t)); loadQuotes(); }
});
const toCZK = cur => { const u = usdczk(); if (!u) return null; if (cur === "CZK") return 1; const f = fxToUSD(cur); return f ? f * u : null; };
// One position (sym) in one portfolio, or summed over several portfolios
function posOf(sym, names = pfNames()){
  const q = quotes[sym]; if (!q || q.close == null) return null;
  let qty = 0, costCZK = 0, costNative = 0; const cur = q.currency || "USD", fx = toCZK(cur);
  for (const n of names){ const h = (portfolios[n] || {})[sym]; if (!h || !(h.qty > 0)) continue;
    qty += h.qty;
    if (h.costCur === "CZK"){ costCZK += h.qty * h.cost; costNative += fx ? h.qty * h.cost / fx : 0; }
    else { costNative += h.qty * h.cost; costCZK += fx ? h.qty * h.cost * fx : 0; } }
  if (!(qty > 0)) return null;
  const value = qty * q.close, valueCZK = fx ? value * fx : null, plCZK = valueCZK != null ? valueCZK - costCZK : null;
  const dayCZK = q.change_abs != null && fx ? qty * q.change_abs * fx : null;
  return { sym, q, cur, qty, avg: costNative / qty, value, valueCZK, costCZK, plCZK, plPct: costCZK ? plCZK / costCZK * 100 : 0, plNative: value - costNative, dayCZK };
}
function editHolding(sym, pf){
  const q = quotes[sym] || {};
  modal("Pozice – " + symOf(sym)[1], (b, re, d) => {
    const names = pfNames(); if (!pf) pf = (pfView !== "Vše" && portfolios[pfView]) ? pfView : (names.find(n => portfolios[n][sym]) || names[0] || "Moje");
    const h = (portfolios[pf] || {})[sym] || { qty:"", cost:"", costCur:"" };
    b.innerHTML = `<div class="xform">
      <label>Portfolio</label><select id="hp">${[...new Set([...names, pf])].map(n => `<option ${n === pf ? "selected" : ""}>${esc(n)}</option>`).join("")}<option value="__new">+ Nové portfolio…</option></select>
      <label>Počet kusů</label><input id="hq" class="amtI" type="number" step="any" min="0" value="${h.qty}">
      <label>Průměrná nákupní cena</label><div style="display:flex;gap:6px"><input id="hc" type="number" step="any" min="0" value="${h.cost || (q.close != null ? q.close : "")}" style="flex:1;min-width:0">
        <select id="hcur"><option value="">${esc(q.currency || "USD")}</option><option value="CZK" ${h.costCur === "CZK" ? "selected" : ""}>CZK</option></select></div>
    </div><div class="xrow"><button class="primary" id="hs">Uložit</button>${(portfolios[pf] || {})[sym] ? '<button class="xbtn danger" id="hd">Odebrat pozici</button>' : ""}</div>
    <p class="xnote">Nákupní cenu můžeš zadat v měně akcie, nebo v Kč (jako ve Stocktrackeru se základní měnou CZK). Data se ukládají jen v tvém zařízení.</p>`;
    b.querySelector("#hp").onchange = e => { if (e.target.value === "__new"){ const n = prompt("Název portfolia:"); if (n && n.trim()){ portfolios[n.trim()] = portfolios[n.trim()] || {}; pf = n.trim(); } re(); } else { pf = e.target.value; re(); } };
    b.querySelector("#hs").onclick = () => { const qty = parseFloat(b.querySelector("#hq").value), cost = parseFloat(b.querySelector("#hc").value);
      if (!(qty > 0 && cost > 0)) return alert("Zadej počet kusů a cenu větší než 0.");
      portfolios[pf] = portfolios[pf] || {}; portfolios[pf][sym] = { qty, cost, costCur: b.querySelector("#hcur").value }; savePf(); d.close(); loadQuotes(); };
    const del = b.querySelector("#hd"); if (del) del.onclick = () => { delete portfolios[pf][sym]; savePf(); d.close(); };
  });
}
HOOKS.itemMenu.push((p, full) => popBtn(p, heldQty(full) > 0 ? "💼 Upravit pozici…" : "💼 Zadat pozici (kusy, cena)…", () => editHolding(full)));
// Colour per portfolio (used in the card, the avg-price lines and the performance charts)
const PF_COL = ["#4dd0e1", "#e0b84a", "#f06292", "#aed581", "#ba68c8", "#ff8a65"];
const pfColor = n => PF_COL[Math.max(0, pfNames().indexOf(n)) % PF_COL.length];
const qtyFmt = v => fmt(v, v % 1 ? (v < 10 ? 4 : 2) : 0);
HOOKS.infoExtra.push(q => {
  const per = pfNames().map(n => posOf(current, [n]) && { n, ps: posOf(current, [n]) }).filter(Boolean);
  if (!per.length) return "";
  const tot = posOf(current);
  const line = ({ n, ps }) => `<div style="display:flex;gap:6px;align-items:baseline;margin-top:3px"><span style="color:${pfColor(n)};font-weight:600;min-width:62px">${esc(n)}</span>
    <span style="flex:1">${qtyFmt(ps.qty)} ks · Ø ${fmt(ps.avg)} ${esc(ps.cur)}</span><b class="${cls(ps.plCZK)}">${ps.plCZK != null ? (ps.plCZK > 0 ? "+" : "") + czk(ps.plCZK) : "–"} <small>(${sign(ps.plPct)} %)</small></b></div>`;
  return `<div class="xpos">💼 ${per.map(line).join("")}</div>`;
});
// Dotted line at each portfolio's average purchase price in the chart.
// For portfolios kept in CZK it is the break-even price at today's exchange rate.
HOOKS.overlay.push((W, H) => {
  let s = "";
  pfNames().forEach(n => {
    const ps = posOf(current, [n]); if (!ps || !(ps.avg > 0)) return;
    const y = Y(ps.avg); if (y == null || y < 0 || y > H) return; const c = pfColor(n);
    s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${c}" stroke-opacity=".85" stroke-width="1" stroke-dasharray="1.5 3"/>
      <text x="6" y="${y - 4}" fill="${c}" font-size="11" font-family="system-ui,sans-serif">${esc(n)} Ø ${fmt(ps.avg)}</text>`;
  });
  return s;
});

// ---- Import from Stocktracker (.xlsx, sheet "Portfolio") – parsed in the browser, nothing is uploaded ----
let xlsxLib = null;
const loadXlsx = () => xlsxLib || (xlsxLib = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js"; s.crossOrigin = "anonymous"; s.integrity = "sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT"; s.onload = () => res(window.XLSX); s.onerror = () => { xlsxLib = null; rej(new Error("knihovnu pro Excel se nepodařilo načíst")); }; document.head.appendChild(s); }));
async function scan(tickers, cols){
  const r = await fetch("https://scanner.tradingview.com/global/scan", { method:"POST", body: JSON.stringify({ symbols:{ tickers }, columns: cols }) });
  const j = await r.json(); const out = {}; (j.data || []).forEach(x => { const o = {}; cols.forEach((c, i) => o[c] = x.d[i]); out[x.s] = o; }); return out;
}
// Ticker from the spreadsheet → TradingView symbol (uses your lists first, then asks TradingView)
async function resolveTickers(rows){
  const fix = t => t.replace(/^TSE:/, "TSX:").replace(/^TSXV:/, "TSXV:").trim().toUpperCase();
  const res = {}, unknown = [];
  rows.forEach(r => { const t = fix(r.ticker); if (t.includes(":")) res[r.ticker] = t; else { const k = allItems().find(x => x.endsWith(":" + t)); if (k) res[r.ticker] = k; else unknown.push(r); } });
  if (unknown.length){
    const ex = ["NASDAQ","NYSE","AMEX","TSX","LSE","XETR","EURONEXT","OTC"];
    const cands = unknown.flatMap(r => ex.map(e => e + ":" + fix(r.ticker)));
    const found = await scan(cands, ["currency","description"]);
    unknown.forEach(r => { const t = fix(r.ticker); const hit = ex.map(e => e + ":" + t).filter(s => found[s]);
      res[r.ticker] = hit.find(s => !r.cur || found[s].currency === r.cur) || hit[0] || null; });
  }
  return res;
}
const pfNameOf = f => String(f).replace(/\.xlsx?$/i, "").split(" - ").pop().trim() || String(f);
async function importFiles(files){
  const XLSX = await loadXlsx(), report = [];
  for (const f of files){
    const wb = XLSX.read(await f.arrayBuffer(), { type:"array", sheets:["Portfolio", "Portfolio History", "Teze", "Transakce"] });
    report.push(...await importBook(pfNameOf(f.name), n => wb.Sheets[n] ? XLSX.utils.sheet_to_json(wb.Sheets[n], { header:1, raw:true, defval:null }) : null, false));
  }
  save(); savePf(); renderList(); loadQuotes();
  return report;
}
// One Stocktracker spreadsheet (from a file, or read automatically). get(sheet) → rows or null
async function importBook(name, get, auto){
  const report = [], tzRows = get("Teze");
  if (tzRows){ try { report.push(`${esc(name)}: ${await importTeze(tzRows)}`); } catch (e) { report.push(`${esc(name)}: teze se nepodařilo načíst (${esc(e.message || String(e))})`); } }
  const rows = get("Portfolio"); if (!rows){ if (!tzRows) report.push(`${esc(name)}: chybí list „Portfolio“`); return report; }
  const hi = rows.findIndex(r => r && r.some(c => String(c).trim().toUpperCase() === "TICKER") && r.some(c => String(c).trim().toUpperCase() === "SHARES"));
  if (hi < 0){ report.push(`${esc(name)}: nenašel jsem tabulku s pozicemi`); return report; }
  const H = rows[hi].map(c => String(c || "").trim().toUpperCase()), col = n => H.indexOf(n);
  const cT = col("TICKER"), cS = col("SHARES"), cA = col("AVE COST"), cL = col("LAST PRICE"), cC = col("TRANSACTING CURRENCY"), cSt = col("STATUS");
  const pos = [], old = portfolios[name] || {};
  for (let i = hi + 1; i < rows.length; i++){ const r = rows[i]; if (!r || !r[cT]) continue;
    if (cSt >= 0 && r[cSt] && !/active/i.test(String(r[cSt])) && !/^#/.test(String(r[cSt]))) continue;
    if (auto && [r[cT], r[cS], r[cA]].some(c => /^(#|loading)/i.test(String(c)))) throw new Error("tabulka se právě přepočítává"); // never lose a position because of a formula error
    const qty = +r[cS], cost = +r[cA]; if (!(qty > 0) || !(cost > 0)) continue;
    pos.push({ ticker: String(r[cT]), qty, cost, last: +r[cL], cur: cC >= 0 && r[cC] ? String(r[cC]).trim().toUpperCase() : "" }); }
  if (auto && !pos.length && Object.keys(old).length) throw new Error("v tabulce teď nejsou žádné pozice");
  const map = await resolveTickers(pos);
  const syms = [...new Set(Object.values(map).filter(Boolean))];
  const qs = syms.length ? await scan(syms, ["close","currency"]) : {};
  // Stocktracker shows values either in the stock's currency or in the base currency (CZK): compare its last price with the market price
  const pf = {}, missing = [];
  for (const p of pos){ const s = map[p.ticker]; if (!s){ missing.push(p.ticker); continue; }
    const mq = qs[s], known = mq && mq.close && p.last > 0;
    const costCur = known ? (p.last / mq.close > 3 && mq.currency !== "CZK" ? "CZK" : "") : old[s] ? old[s].costCur || "" : pfBase(name) === "CZK" && old && Object.keys(old).length ? "CZK" : "";
    const prev = pf[s]; if (prev){ const tq = prev.qty + p.qty; prev.cost = (prev.cost * prev.qty + p.cost * p.qty) / tq; prev.qty = tq; } else pf[s] = { qty: p.qty, cost: p.cost, costCur }; }
  if (auto && missing.length && missing.length === pos.length) throw new Error("burza neodpovídá");
  portfolios[name] = pf;
  const om = pfMeta[name] || {}, base0 = Object.values(pf).some(h => h.costCur === "CZK") ? "CZK" : "USD";
  pfMeta[name] = auto ? { ...om, base: om.base || base0 } : { ...(om.start ? { start: om.start } : {}), base: base0 };
  // Every purchase and sale → small dots in the chart
  const tr = get("Transakce");
  if (tr) { try { const n = await importTrades(name, tr); if (n) report.push(`<b>${esc(name)}</b>: ${n} obchodů do grafu`); } catch (e) { report.push(`${esc(name)}: obchody se nepodařilo načíst (${esc(e.message || String(e))})`); } }
  // Daily history (Date, Cumulative Cost, Market Value) → performance chart
  const hr = get("Portfolio History");
  if (hr){
    const hh = hr.findIndex(r => r && r.some(c => /^date$/i.test(String(c).trim())) && r.some(c => /market value/i.test(String(c))));
    if (hh >= 0){
      const HH = hr[hh].map(c => String(c || "").trim().toLowerCase());
      const cD = HH.indexOf("date"), cCo = HH.findIndex(c => c.includes("cost")), cMv = HH.findIndex(c => c.includes("market value")), cTp = HH.findIndex(c => c.includes("total p/l"));
      const byDay = {};
      for (let i = hh + 1; i < hr.length; i++){ const r = hr[i]; if (!r || typeof r[cD] !== "number") continue;
        const mv = +r[cMv], co = +r[cCo]; if (!(mv > 0) || !(co > 0)) continue;
        // v = invested + total P/L (realised gains and dividends stay in, so selling with profit isn't a "loss")
        const tp = cTp >= 0 && isFinite(+r[cTp]) ? +r[cTp] : mv - co;
        byDay[new Date(Math.round((r[cD] - 25569) * 864e5)).toISOString().slice(0, 10)] = { cost: co, mv, v: co + tp }; }
      const days = Object.keys(byDay).sort(), end = days[days.length - 1];
      if (days.length || !auto) pfHist[name] = [...days.map(d => ({ d, ...byDay[d] })), ...(auto ? (pfHist[name] || []).filter(x => x.live && x.d > end) : [])]; // days recorded by the app after the sheet's last one stay
      // Which currency is the history in? Compare its last value with today's value of the positions (mostly USD)
      const lastH = byDay[end], valNative = Object.entries(pf).reduce((a, [s, h]) => a + h.qty * ((qs[s] || {}).close || 0), 0);
      if (lastH && valNative > 0) pfMeta[name].base = lastH.mv / valNative > 3 ? "CZK" : "USD";
    }
  }
  store.set("pfMeta", pfMeta); store.set("pfHist", pfHist);
  // Newly bought stocks go to the lists; one you removed from the lists yourself does not come back
  const port = sections.find(s => /portfolio/i.test(s.name)) || sections[0];
  Object.keys(pf).forEach(s => { if (!old[s] && !allItems().includes(s)) port.items.push(s); });
  report.push(`<b>${esc(name)}</b>: ${Object.keys(pf).length} pozic${missing.length ? ` · nenalezeno: ${esc(missing.join(", "))}` : ""}`);
  return report;
}

// ---- Automatic reading from Google Sheets through a small script in each spreadsheet (stocktracker-script.js) ----
let stSrc = store.get("stSrc", {}), stState = store.get("stState", {}), stBusy = null; // { portfolio: address }, { portfolio: { at, err } }
const ST_URL = /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
const stKeyGet = () => { let k = store.get("stKey", ""); if (!k){ k = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, "0")).join(""); store.set("stKey", k); } return k; };
async function stFetch(url){
  let r; try { r = await fetch(url, { method:"POST", body: JSON.stringify({ key: stKeyGet() }), signal: AbortSignal.timeout ? AbortSignal.timeout(60000) : undefined }); } // plain text body = no preflight
  catch { throw new Error("tabulka neodpovídá – zkontroluj, že při nasazení je „Kdo má přístup: Kdokoli“"); }
  let j; try { j = await r.json(); } catch { throw new Error("tabulka nevrátila data – zkontroluj „Kdo má přístup: Kdokoli“"); }
  if (j.error === "key") throw new Error("skript má jiný klíč – zkopíruj ho odsud znovu");
  if (!j.sheets) throw new Error("tabulka nevrátila data"); return j;
}
async function stImport(name, j){
  const seen = JSON.stringify([sections, portfolios[name]]);
  const rep = await importBook(name, n => j.sheets[n] || null, true);
  if (JSON.stringify([sections, portfolios[name]]) !== seen){ save(); savePf(); renderList(); loadQuotes(); }
  stState[name] = { at: Date.now() }; store.set("stState", stState); return rep;
}
function stRun(force){ // one run at a time
  if (stBusy) return stBusy;
  const names = Object.keys(stSrc).filter(n => force || Date.now() - Math.max((stState[n] || {}).at || 0, (stState[n] || {}).tried || 0) > 30 * 60e3);
  if (!names.length || !syncReady || frozen) return Promise.resolve();
  return stBusy = (async () => {
    const got = await Promise.all(names.map(n => stFetch(stSrc[n]).then(j => ({ n, j }), e => ({ n, e }))));
    for (const { n, j, e } of got){
      if (frozen) return;
      try { if (e) throw e; await stImport(n, j); } catch (x) { stState[n] = { ...(stState[n] || {}), err: x.message || String(x), tried: Date.now() }; store.set("stState", stState); }
    }
  })().finally(() => { stBusy = null; });
}
setInterval(() => { if (!document.hidden) stRun(); }, 60e3); setTimeout(() => stRun(), 6000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(() => stRun(), 5000); });
const stWhen = n => { const s = stState[n] || {}; return s.err ? `<span style="color:${DN}">⚠️ ${esc(s.err)}</span>` : s.at ? "✅ načteno " + new Date(s.at).toLocaleString("cs-CZ", { day:"numeric", month:"numeric", hour:"numeric", minute:"2-digit" }) : "čeká na načtení"; };
function openStock(done){
  modal("Automatické načítání ze Stocktrackeru", (b, re) => {
    const have = Object.keys(stSrc);
    b.innerHTML = `${have.length ? `<table class="xt"><tbody>${have.map(n => `<tr><td><b style="color:${pfColor(n)}">${esc(n)}</b></td><td style="white-space:normal;text-align:left;font-size:12.5px">${stWhen(n)}</td><td><button class="xbtn danger" data-off="${esc(n)}">Odpojit</button></td></tr>`).join("")}</tbody></table>
        <div class="xrow" style="margin:10px 0"><button class="primary" id="stNow">Načíst teď</button><span class="xnote">Jinak samo po otevření aplikace a pak každých 30 minut.</span></div>` : `<p style="margin-top:0">Zapíšeš obchod do Stocktrackeru a v Charts se pozice i tečka v grafu objeví samy. Každou tabulku stačí připojit jednou.</p>`}
      <div class="heatH">Připojit ${have.length ? "další " : ""}tabulku (na počítači)</div>
      <ol style="margin:6px 0 10px;padding-left:20px;line-height:1.65;font-size:13.5px">
        <li><button class="xbtn" id="stCopy">Kopírovat skript</button> <small style="color:var(--muted)">pro všechny tabulky stejný</small></li>
        <li>V tabulce Stocktracker otevři <b>Rozšíření → Apps Script</b>, smaž, co tam je, vlož skript a ulož (<b>Ctrl+S</b>).</li>
        <li>Vpravo nahoře <b>Nasadit → Nové nasazení</b>. U ozubeného kola vyber <b>Webová aplikace</b>.</li>
        <li>Spustit jako: <b>Já</b>. Kdo má přístup: <b>Kdokoli</b>. Pak <b>Nasadit</b> a povol přístup k tabulce.</li>
        <li>Zkopíruj adresu webové aplikace (končí na <b>/exec</b>) a vlož ji sem:</li></ol>
      <div class="xrow"><input id="stUrl" placeholder="https://script.google.com/macros/s/…/exec" style="flex:1;min-width:0" autocomplete="off"><button class="primary" id="stAdd">Připojit</button></div>
      <div id="stMsg"></div>
      <p class="xnote">Google ukáže varování, že aplikaci neověřil. Je to tvůj vlastní skript: <b>Rozšířená nastavení → Přejít na…</b> Skript tabulku jen čte. „Kdokoli“ znamená, že adresu smí otevřít každý, data ale vydá jen s tajným klíčem, který je ve skriptu a ve tvých zařízeních. Adresu ani skript nikomu neposílej.</p>
      <p class="xnote">Připojené portfolio se řídí tabulkou: pozice, které v něm upravíš tady v aplikaci, se při dalším načtení přepíšou.</p>`;
    const msg = (t, bad) => { const m = b.querySelector("#stMsg"); if (m) m.innerHTML = `<p class="xnote" style="${bad ? "color:" + DN : ""}">${t}</p>`; };
    b.querySelector("#stCopy").onclick = async e => { const x = e.target; try { const t = (await (await fetch("stocktracker-script.js", { cache:"no-cache" })).text()).replace("__KEY__", stKeyGet()); await navigator.clipboard.writeText(t); x.textContent = "✓ Zkopírováno"; } catch { msg("Kopírování se nepovedlo, zkus to ještě jednou.", true); } };
    b.querySelector("#stAdd").onclick = async e => {
      const url = b.querySelector("#stUrl").value.trim(); if (!ST_URL.test(url)) return msg("Tohle není adresa webové aplikace. Má začínat https://script.google.com/macros/s/ a končit /exec.", true);
      e.target.disabled = true; msg("Načítám tabulku, může to trvat i půl minuty…");
      try { if (stBusy) await stBusy; const j = await stFetch(url), n = pfNameOf(j.name);
        if (!portfolios[n] && pfNames().length && !confirm(`Tabulka se jmenuje „${j.name}“. Portfolio „${n}“ v aplikaci zatím není. Vytvořit ho?`)){ e.target.disabled = false; return msg("Nic se nezměnilo. Portfolio se pozná podle konce názvu tabulky za pomlčkou, třeba „Stocktracker - Dávos“."); }
        const rep = await stImport(n, j); stSrc[n] = url; store.set("stSrc", stSrc); re(); b.querySelector("#stMsg").innerHTML = `<p class="xnote">✅ ${rep.join("<br>")}</p>`; if (done) done(); }
      catch (x) { e.target.disabled = false; msg("Nepovedlo se: " + esc(x.message || String(x)), true); }
    };
    const now = b.querySelector("#stNow"); if (now) now.onclick = async () => { now.disabled = true; now.textContent = "Načítám…"; await stRun(true); if (b.isConnected) re(); if (done) done(); };
    b.querySelectorAll("[data-off]").forEach(x => x.onclick = () => { if (!confirm(`Odpojit ${x.dataset.off}? Portfolio zůstane, jen se přestane samo načítat.`)) return; delete stSrc[x.dataset.off]; delete stState[x.dataset.off]; store.set("stSrc", stSrc); store.set("stState", stState); re(); });
  });
}

// ---- Purchases and sales: { portfolio: { symbol: [[day, "b" | "s", pieces, price, currency]] } } ----
let trades = store.get("trades", {}), trShow = store.get("trShow", true), trHits = [];
async function importTrades(name, rows){
  const up = c => String(c == null ? "" : c).trim().toUpperCase();
  const hi = rows.findIndex(r => r && r.some(c => up(c) === "TICKER") && r.some(c => up(c) === "TRANSACTION")); if (hi < 0) return 0;
  const H = rows[hi].map(up), [cD, cT, cX, cQ, cP, cC, cR] = ["DATE", "TICKER", "TRANSACTION", "QUANTITY", "UNIT AMOUNT", "CURRENCY", "STOCK SPLIT RATIO"].map(n => H.indexOf(n));
  if ([cD, cT, cX, cQ, cP].some(c => c < 0)) return 0;
  const all = [];
  for (const r of rows.slice(hi + 1)){
    if (!r || !r[cT] || typeof r[cD] !== "number") continue;
    const x = up(r[cX]), day = new Date(Math.round((Math.floor(r[cD]) - 25569) * 864e5)).toISOString().slice(0, 10), ticker = String(r[cT]);
    const ratio = cR >= 0 ? +r[cR] : 1;
    if (/SPLIT/.test(x) && ratio > 0 && ratio !== 1){ all.forEach(t => { if (t.ticker === ticker && t.day < day){ t.q *= ratio; t.p /= ratio; } }); continue; } // the chart is split-adjusted
    const side = /^BUY|NÁKUP/.test(x) ? "b" : /^SELL|PRODEJ/.test(x) ? "s" : ""; if (!side || !(+r[cQ] > 0) || !(+r[cP] > 0)) continue;
    all.push({ ticker, cur: cC >= 0 ? up(r[cC]) : "", day, side, q: +r[cQ], p: +r[cP] });
  }
  const map = await resolveTickers([...new Map(all.map(t => [t.ticker, t])).values()]), out = {}; let n = 0;
  all.forEach(t => { const s = map[t.ticker]; if (!s) return; n++; (out[s] = out[s] || []).push([t.day, t.side, +t.q.toFixed(6), +t.p.toFixed(4), t.cur]); });
  Object.values(out).forEach(l => l.sort((a, b) => a[0] < b[0] ? -1 : 1));
  trades[name] = out; store.set("trades", trades); drawVer++; return n;
}
const tradesOf = sym => Object.keys(trades).filter(n => portfolios[n]).flatMap(n => (trades[n][sym] || []).map(([day, side, q, p, cur]) => ({ n, day, side, q, p, cur })));
// Candle of a trade: the day / week / month it belongs to; on short intervals the candle of that day which reached the price
function tradeBar(t){
  const d0 = Date.parse(t.day) / 1000, n = bars.length, step = avgStep(); if (!n || d0 + 86399 < bars[0].t || d0 > bars[n - 1].t + step) return -1;
  let lo = 0, hi = n - 1; while (lo < hi){ const m = (lo + hi + 1) >> 1; if (bars[m].t <= d0 + 86399) lo = m; else hi = m - 1; }
  if (step >= 80000) return lo;
  let first = lo; while (first > 0 && bars[first - 1].t >= d0) first--;
  for (let i = first; i <= lo; i++) if (t.p >= bars[i].low && t.p <= bars[i].high) return i;
  return first;
}
HOOKS.overlay.push((W, H) => {
  trHits = []; if (!trShow || !bars.length) return "";
  const list = tradesOf(current); if (!list.length) return "";
  const cur = (quotes[current] || {}).currency, g = {};
  for (const t of list){ const i = tradeBar(t); if (i >= 0) (g[i + t.side] = g[i + t.side] || { i, side: t.side, l: [] }).l.push(t); } // one dot per candle and side, all portfolios together
  let s = "";
  for (const k in g){
    const o = g[k], b = bars[o.i], ok = o.l.filter(t => !cur || !t.cur || t.cur === cur), q = ok.reduce((a, t) => a + t.q, 0);
    const p = q ? Math.min(b.high, Math.max(b.low, ok.reduce((a, t) => a + t.q * t.p, 0) / q)) : b.close, x = X(o.i), y = Y(p);
    if (x == null || y == null || x < 0 || x > W || y < 0 || y > H) continue;
    trHits.push({ x, y, l: o.l });
    s += `<circle cx="${x}" cy="${y}" r="3.6" fill="${o.side === "b" ? "#5cffd9" : "#ff5c8a"}" stroke="#090c14" stroke-width="1.6"/>`;
  }
  return s;
});
const trRow = t => `<span style="color:${t.side === "b" ? "#5cffd9" : "#ff5c8a"}">●</span> ${t.side === "b" ? "Nákup" : "Prodej"} <b>${qtyFmt(t.q)} ks</b> za ${fmt(t.p)} ${esc(t.cur || "")} · <span style="color:${pfColor(t.n)}">${esc(t.n)}</span>`;
const csDay = d => new Date(d + "T12:00").toLocaleDateString("cs-CZ", { day:"numeric", month:"numeric", year:"numeric" });
// Details above the dot: mouse over it, or a tap on the phone
const trTip = el("div"), trBox = $("liq").parentNode; trBox.appendChild(trTip);
trTip.style.cssText = "position:absolute;z-index:6;display:none;pointer-events:none;max-width:260px;padding:8px 11px;border-radius:11px;font-size:12.5px;line-height:1.5;background:#121826ee;border:1px solid #ffffff26;box-shadow:0 8px 26px #0009";
function trPoint(e, r){
  const o = $("liq").getBoundingClientRect(), x = e.clientX - o.left, y = e.clientY - o.top; let best = null, bd = r;
  if (tool === "cursor") for (const h of trHits){ const d = Math.hypot(h.x - x, h.y - y); if (d < bd){ bd = d; best = h; } }
  if (!best){ trTip.style.display = "none"; return; }
  trTip.innerHTML = [...new Set(best.l.map(t => t.day))].map(d => `<small style="color:var(--muted)">${csDay(d)}</small><br>` + best.l.filter(t => t.day === d).map(trRow).join("<br>")).join("<br>");
  trTip.style.display = "block"; const w = trTip.offsetWidth, h = trTip.offsetHeight, W = trBox.clientWidth;
  trTip.style.left = Math.max(4, Math.min(W - w - 4, best.x - w / 2)) + "px"; trTip.style.top = (best.y - h - 12 > 0 ? best.y - h - 12 : best.y + 12) + "px";
}
trBox.addEventListener("pointermove", e => { if (e.pointerType === "mouse") trPoint(e, 9); else trTip.style.display = "none"; }, true);
trBox.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") trTip.style.display = "none"; });
trBox.addEventListener("click", e => trPoint(e, matchMedia("(pointer:coarse)").matches ? 18 : 9), true);
// Card: number of trades, list, on/off
HOOKS.infoExtra.push(() => { const l = tradesOf(current); if (!l.length) return ""; const b = l.filter(t => t.side === "b").length, s = l.length - b;
  return `<div style="margin-top:6px;font-size:12.5px"><a href="#" data-trades style="color:var(--accent)">Obchody</a> <span style="color:#5cffd9">●</span> ${b} <span style="color:#ff5c8a">●</span> ${s}</div>`; });
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-trades]")){ e.preventDefault(); openTrades(current); } });
const trCheck = () => `<label style="display:inline-block;font-size:13px"><input type="checkbox" data-trshow ${trShow ? "checked" : ""}> Nákupy a prodeje v grafu (tečky)</label>`;
document.addEventListener("change", e => { if (e.target.matches && e.target.matches("[data-trshow]")){ trShow = e.target.checked; store.set("trShow", trShow); drawVer++; } });
function openTrades(sym){
  modal("Obchody – " + symOf(sym)[1], b => {
    const l = tradesOf(sym).sort((a, c) => a.day < c.day ? 1 : -1), last = (quotes[sym] || {}).close, cur = (quotes[sym] || {}).currency;
    b.innerHTML = trCheck() + `<table class="xt" style="margin-top:10px"><thead><tr><th>Datum</th><th>Obchod</th><th>Kusů</th><th>Cena</th><th title="Dnešní cena proti ceně obchodu">Cena od té doby</th></tr></thead><tbody>${l.map(t => { const c = last && (!t.cur || t.cur === cur) ? (last / t.p - 1) * 100 : null; return `<tr><td>${csDay(t.day)}<br><small style="color:${pfColor(t.n)}">${esc(t.n)}</small></td><td><span style="color:${t.side === "b" ? "#5cffd9" : "#ff5c8a"}">●</span> ${t.side === "b" ? "nákup" : "prodej"}</td><td>${amt(qtyFmt(t.q))}</td><td>${fmt(t.p)}</td><td class="${cls(c)}">${c == null ? "–" : sign(c) + " %"}</td></tr>`; }).join("")}</tbody></table>`;
  });
}

function openPortfolio(){
  modal("Portfolio", (b, re) => {
    const names = pfNames(); if (pfView !== "Vše" && !portfolios[pfView]) pfView = "Vše";
    const sel = pfView === "Vše" ? names : [pfView];
    const rows = [...new Set(sel.flatMap(n => Object.keys(portfolios[n])))].map(s => posOf(s, sel)).filter(Boolean).sort((a, c) => (c.valueCZK || 0) - (a.valueCZK || 0));
    const pending = [...new Set(sel.flatMap(n => Object.keys(portfolios[n])))].length - rows.length;
    const u = usdczk();
    const tot = rows.reduce((a, r) => ({ v: a.v + (r.valueCZK || 0), c: a.c + (r.costCZK || 0), d: a.d + (r.dayCZK || 0) }), { v:0, c:0, d:0 });
    const pl = tot.v - tot.c;
    const tabs = ["Vše", ...names].map(n => `<button class="xbtn" data-pf="${esc(n)}" style="${n === pfView ? "border-color:var(--accent);color:var(--accent)" : ""}">${esc(n)}</button>`).join("");
    b.innerHTML = `<div class="xrow">${tabs}<span style="flex:1"></span>
        <label class="xbtn" style="cursor:pointer">📥 Importovat ze Stocktrackeru (.xlsx)<input type="file" id="pfImp" accept=".xlsx,.xls" multiple hidden></label>
        ${rows.length ? '<button class="xbtn" id="pfDep">💰 Rozdělit vklad</button>' : ""}
        ${names.length > 1 ? '<button class="xbtn" id="pfCmp">👥 Vedle sebe</button>' : ""}${Object.keys(trades).length ? '<button class="xbtn" id="pfEv">🎯 Obchody vs. S&P</button>' : ""}
        <button class="xbtn" id="pfAuto">🔄 Automaticky${Object.keys(stSrc).length ? " ✓" : ""}</button>
        <button class="xbtn privBtn" data-l="1" title="${privTip()}">${eyeSvg()} ${priv ? "Ukázat částky" : "Skrýt částky"}</button>
        <button class="xbtn" id="pfNew">+ Portfolio</button>${pfView !== "Vše" ? '<button class="xbtn danger" id="pfDel">Smazat portfolio</button>' : ""}</div>
      <div id="pfMsg"></div>` +
      (rows.length ? `<div class="xsum">
        <div><small>Hodnota</small><b>${czk(tot.v)}</b><small>${u ? amt(money(tot.v / u)) : ""}</small></div>
        <div><small>Nerealizovaný zisk / ztráta</small><b class="${cls(pl)}">${pl > 0 ? "+" : ""}${czk(pl)}</b><small class="${cls(pl)}">${tot.c ? sign(pl / tot.c * 100) + " %" : ""}${u ? " · " + amt(sign(pl / u) + " USD") : ""}</small></div>
        <div><small>Dnes</small><b class="${cls(tot.d)}">${tot.d > 0 ? "+" : ""}${czk(tot.d)}</b><small class="${cls(tot.d)}">${tot.v ? sign(tot.d / (tot.v - tot.d) * 100) + " %" : ""}</small></div>
        <div><small>Dividendy / rok (odhad)</small><b>${czk(rows.reduce((a, r) => a + (divYear(r) || 0), 0))}</b><small>${tot.v ? fmt(rows.reduce((a, r) => a + (divYear(r) || 0), 0) / tot.v * 100) + " % z hodnoty" : ""} · <a href="#" id="pfAlloc">📊 Složení</a></small></div>
        <div><small>Kurz USD/CZK</small><b>${u ? fmt(u, 3) : "–"}</b><small>${rows.length} pozic</small></div>
      </div>
      <div style="overflow:auto"><table class="xt"><thead><tr><th>Akcie</th><th>Kusů</th><th>Prům. cena</th><th>Cena</th><th>Hodnota</th><th>P/L</th><th>P/L %</th><th>Dnes</th><th>Váha</th><th title="Odhad ročních dividend (poslední roční dividenda × kusy)">Div./rok</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="click" data-s="${esc(r.sym)}"><td><b>${esc(symOf(r.sym)[1])}</b></td>
        <td>${amt(fmt(r.qty, r.qty % 1 ? 4 : 0))}</td><td>${fmt(r.avg)} ${esc(r.cur)}</td><td>${fmt(r.q.close)}</td><td>${czk(r.valueCZK)}</td>
        <td class="${cls(r.plCZK)}">${r.plCZK > 0 ? "+" : ""}${czk(r.plCZK)}</td><td class="${cls(r.plCZK)}">${sign(r.plPct)} %</td><td class="${cls(r.dayCZK)}">${r.dayCZK != null ? (r.dayCZK > 0 ? "+" : "") + czk(r.dayCZK) : "–"}</td>
        <td>${tot.v && r.valueCZK ? fmt(r.valueCZK / tot.v * 100, 1) + " %" : "–"}</td><td>${divYear(r) ? czk(divYear(r)) : "–"}</td></tr>`).join("")}
      </tbody></table></div>` : `<p class="xnote">${names.length ? "V tomto portfoliu zatím nic není." : "Zatím žádné portfolio."} Importuj své soubory ze Stocktrackeru (list „Portfolio“), nebo u akcie v seznamu klikni na <b>⋯ → Zadat pozici</b>.</p>`) +
      (pending > 0 ? `<p class="xnote">Načítám ceny pro ${pending} pozic…</p>` : "") +
      (Object.keys(trades).length ? `<p style="margin:12px 0 0">${trCheck()}</p>` : names.length ? `<p class="xnote">🆕 Naimportuj znovu svoje soubory ze Stocktrackeru a v grafu uvidíš tečky, kde jsi nakoupil a prodal.</p>` : "") +
      `<p class="xnote">P/L se počítá v Kč: aktuální hodnota (kurz dnes) minus nákupní cena. U portfolií vedených v Kč (Stocktracker se základní měnou CZK) tak zahrnuje i vliv kurzu, stejně jako ve Stocktrackeru. Import čte soubor jen v tomto zařízení, nic se nikam neposílá.</p>`;
    b.querySelectorAll("[data-pf]").forEach(x => x.onclick = () => { pfView = x.dataset.pf; store.set("pfView", pfView); re(); });
    b.querySelectorAll("tr.click").forEach(tr => tr.onclick = () => editHolding(tr.dataset.s, pfView !== "Vše" ? pfView : null));
    const al = b.querySelector("#pfAlloc"); if (al) al.onclick = ev => { ev.preventDefault(); openAlloc(pfView); };
    const pd1 = b.querySelector("#pfDep"); if (pd1) pd1.onclick = () => openDeposit(pfView !== "Vše" ? pfView : null);
    const pc1 = b.querySelector("#pfCmp"), pe1 = b.querySelector("#pfEv"); if (pc1) pc1.onclick = openPfCompare; if (pe1) pe1.onclick = openEval;
    b.querySelector("#pfAuto").onclick = () => openStock(re);
    b.querySelector("#pfNew").onclick = () => { const n = prompt("Název nového portfolia:"); if (n && n.trim()){ portfolios[n.trim()] = portfolios[n.trim()] || {}; pfView = n.trim(); savePf(); re(); } };
    const del = b.querySelector("#pfDel"); if (del) del.onclick = () => { if (confirm(`Smazat portfolio „${pfView}“?`)){ delete portfolios[pfView]; delete trades[pfView]; store.set("trades", trades); delete targets[pfView]; store.set("targets", targets); delete posLimit[pfView]; store.set("posLimit", posLimit); delete stSrc[pfView]; store.set("stSrc", stSrc); pfView = "Vše"; savePf(); re(); } };
    b.querySelector("#pfImp").onchange = async e => {
      const files = [...e.target.files]; if (!files.length) return;
      const exist = files.map(f => f.name.replace(/\.xlsx?$/i, "").split(" - ").pop().trim()).filter(n => portfolios[n]);
      if (exist.length && !confirm(`Portfolio ${exist.join(", ")} už existuje a import ho nahradí. Pokračovat?`)) return;
      b.querySelector("#pfMsg").innerHTML = `<p class="xnote">Načítám ${files.length} soubor(ů)…</p>`;
      try { const rep = await importFiles(files); setTimeout(() => { re(); b.querySelector("#pfMsg").innerHTML = `<p class="xnote">✅ ${rep.join("<br>")}</p>`; }, 1500); }
      catch (err) { b.querySelector("#pfMsg").innerHTML = `<p class="xnote" style="color:var(--down)">Import se nepodařil: ${esc(err.message || String(err))}</p>`; }
    };
  }, true);
}
topBtn("portfolio", "Portfolio", "Portfolio – zisk/ztráta", openPortfolio);
window.__pfImport = importFiles; // used for local testing

// ---- Daily history + performance charts vs SPY ----
let pfMeta = store.get("pfMeta", {}), pfHist = store.get("pfHist", {});
const pfBase = n => (pfMeta[n] && pfMeta[n].base) || (Object.values(portfolios[n] || {}).some(h => h.costCur === "CZK") ? "CZK" : "USD");
// Each day the app is open, store today's value and invested amount of every portfolio (in its base currency)
HOOKS.afterQuotes.push(() => {
  const u = usdczk(); if (!u) return;
  const day = nyDate(); let changed = false;
  for (const n of pfNames()){
    const syms = Object.keys(portfolios[n]).filter(s => portfolios[n][s].qty > 0); if (!syms.length) continue;
    const ps = syms.map(s => posOf(s, [n])); if (ps.some(p => !p || p.valueCZK == null)) continue; // wait until every price is in
    let mv = ps.reduce((a, p) => a + p.valueCZK, 0), cost = ps.reduce((a, p) => a + p.costCZK, 0);
    if (pfBase(n) === "USD"){ mv /= u; cost /= u; }
    const h = pfHist[n] = pfHist[n] || [], last = h[h.length - 1];
    if (last && last.d > day) continue;
    // Stocktracker counts the invested amount at historical FX rates; align our figure to its last value once,
    // so the switch from imported to live data isn't mistaken for a deposit
    // Realised P/L + dividends from Stocktracker stay part of the value
    if (last && !last.live){ pfMeta[n] = { ...(pfMeta[n] || {}), off: last.cost - cost, rz: (last.v != null ? last.v - last.mv : 0) }; store.set("pfMeta", pfMeta); }
    cost += (pfMeta[n] && pfMeta[n].off) || 0;
    const v = mv + ((pfMeta[n] && pfMeta[n].rz) || 0);
    if (last && last.d === day){ if (Math.abs(last.mv - mv) > 0.01 || Math.abs(last.cost - cost) > 0.01){ last.mv = mv; last.cost = cost; last.v = v; last.live = 1; changed = true; } }
    else { h.push({ d: day, cost, mv, v, live: 1 }); changed = true; }
  }
  if (changed) store.set("pfHist", pfHist);
});
// Time-weighted return: new money (change of invested amount) does not count as performance
function twr(h, fromZero){
  const out = []; if (!h || !h.length) return out;
  const val = x => x.v != null ? x.v : x.mv;
  let cum = fromZero ? 1 : val(h[0]) / h[0].cost;
  out.push({ time: h[0].d, value: (cum - 1) * 100 });
  for (let i = 1; i < h.length; i++){
    const flow = h[i].cost - h[i - 1].cost, prev = val(h[i - 1]);
    if (prev > 0) cum *= (val(h[i]) - flow) / prev;
    out.push({ time: h[i].d, value: (cum - 1) * 100 });
  }
  return out;
}
// Daily benchmark price (optionally in CZK), as a function date → last known price on/before that date
async function benchPrices(sym, inCZK){
  const b = await fetchBars(sym, "1day");
  let fx = null;
  if (inCZK){ const f = await fetchBars("FX_IDC:USDCZK", "1day"); fx = new Map(f.map(x => [String(x.time), x.close])); }
  const days = [], px = []; let lastFx = null;
  for (const x of b){ const d = String(x.time); if (fx && fx.has(d)) lastFx = fx.get(d); const v = x.close * (inCZK ? (lastFx || NaN) : 1); if (isFinite(v)){ days.push(d); px.push(v); } }
  return d => { let lo = 0, hi = days.length - 1, r = -1; while (lo <= hi){ const m = (lo + hi) >> 1; if (days[m] <= d){ r = m; lo = m + 1; } else hi = m - 1; } return r < 0 ? null : px[r]; };
}
async function benchSeries(sym, inCZK, from){
  const b = await fetchBars(sym, "1day");
  let fx = null;
  if (inCZK){ const f = await fetchBars("FX_IDC:USDCZK", "1day"); fx = new Map(f.map(x => [String(x.time), x.close])); }
  const pts = []; let lastFx = null, base = null;
  for (const x of b){ const d = String(x.time); if (fx && fx.has(d)) lastFx = fx.get(d);
    if (d < from) continue; const v = x.close * (inCZK ? (lastFx || NaN) : 1); if (!isFinite(v)) continue;
    if (base == null) base = v; pts.push({ time: d, value: (v / base - 1) * 100 }); }
  return pts;
}
// Where a portfolio's chart starts: a date you chose, or automatically right after a big withdrawal
// (more than 40 % of the invested money taken out at once), so it doesn't distort the comparison.
function pfStart(n){
  const meta = pfMeta[n] || {};
  if (meta.start === "none") return null;
  if (meta.start) return { d: meta.start, auto: false };
  const h = pfHist[n] || []; let s = null;
  for (let i = 1; i < h.length; i++) if (h[i - 1].cost - h[i].cost > 0.4 * h[i - 1].cost) s = { d: h[i].d, auto: true };
  return s;
}
const PERF_RANGES = [["1M", 30], ["3M", 91], ["6M", 182], ["YTD", "ytd"], ["1R", 365], ["2R", 730], ["Vše", "all"]];
function rangeStart(r){
  if (r === "all") return "0000-00-00";
  const d = new Date();
  if (r === "ytd") return d.getFullYear() + "-01-01";
  d.setDate(d.getDate() - r); return d.toISOString().slice(0, 10);
}
function openPerf(){
  const charts = [];
  let range = store.get("perfRange", 365), mode = store.get("perfMode", "czk");
  const m = modal("Výkonnost portfolií vs SPY", (b, re) => {
    charts.splice(0).forEach(c => { try { c.remove(); } catch {} });
    const names = pfNames().filter(n => (pfHist[n] || []).length > 1);
    const on = "border-color:var(--accent);color:var(--accent)";
    b.innerHTML = names.length ? `<div class="xrow"><span>Zobrazit:</span><button class="xbtn" data-m="czk" style="${mode === "czk" ? on : ""}">v Kč – stejné vklady do SPY</button><button class="xbtn" data-m="pct" style="${mode === "pct" ? on : ""}">v % – výkonnost</button>
        <span style="flex:1"></span>Období: ${PERF_RANGES.map(([l, v]) => `<button class="xbtn" data-r="${v}" style="${String(v) === String(range) ? on : ""}">${l}</button>`).join("")}</div>`
      : `<p class="xnote">${pfNames().length
          ? `Portfolia máš (${pfNames().map(esc).join(", ")}), ale chybí jim historie. Nejspíš byla naimportovaná ve starší verzi aplikace, která list „Portfolio History“ ještě nečetla. Stačí soubory ze Stocktrackeru naimportovat znovu:`
          : "Zatím tu nejsou data. Naimportuj soubory ze Stocktrackeru – načtou se pozice i list „Portfolio History“:"}</p>
        <div class="xrow"><label class="primary" style="cursor:pointer">📥 Importovat ze Stocktrackeru (.xlsx)<input type="file" id="perfImp" accept=".xlsx,.xls" multiple hidden></label></div><div id="perfMsg"></div>
        <p class="xnote">Můžeš vybrat všechny soubory najednou. Potom se každý den, kdy aplikaci otevřeš, přidá další den.</p>`;
    const pi = b.querySelector("#perfImp");
    if (pi) pi.onchange = async e => {
      const files = [...e.target.files]; if (!files.length) return;
      b.querySelector("#perfMsg").innerHTML = `<p class="xnote">Načítám ${files.length} soubor(ů)…</p>`;
      try { const rep = await importFiles(files); const ok = pfNames().filter(n => (pfHist[n] || []).length > 1);
        if (ok.length) re(); else b.querySelector("#perfMsg").innerHTML = `<p class="xnote">${rep.join("<br>")}<br>⚠️ V souborech jsem nenašel list „Portfolio History“ s daty.</p>`; }
      catch (err) { b.querySelector("#perfMsg").innerHTML = `<p class="xnote" style="color:var(--down)">Import se nepodařil: ${esc(err.message || String(err))}</p>`; }
    };
    b.querySelectorAll("[data-r]").forEach(x => x.onclick = () => { range = isNaN(+x.dataset.r) ? x.dataset.r : +x.dataset.r; store.set("perfRange", range); re(); });
    b.querySelectorAll("[data-m]").forEach(x => x.onclick = () => { mode = x.dataset.m; store.set("perfMode", mode); re(); });
    const from = rangeStart(range);
    names.forEach(n => {
      const st0 = pfStart(n), hAll = pfHist[n].filter(x => !st0 || x.d >= st0.d), last = hAll[hAll.length - 1], base = pfBase(n), c = pfColor(n), tpl = (last.v != null ? last.v : last.mv) - last.cost;
      if (hAll.length < 2) return;
      // Start of the chosen period: last record on/before the start date (or the first record if the history is shorter)
      let i0 = 0; for (let i = 0; i < hAll.length; i++){ if (hAll[i].d <= from) i0 = i; else break; }
      const h = hAll.slice(i0), whole = i0 === 0 && from < hAll[0].d;
      const ret = twr(h, !(whole && range === "all")), myRet = ret[ret.length - 1].value;
      const box = el("div", { className:"xpf" });
      box.innerHTML = `<div class="xrow" style="margin:14px 0 6px"><b style="color:${c};font-size:16px">${esc(n)}</b>
        <span class="xnote" style="margin:0">od ${new Date(h[0].d).toLocaleDateString("cs-CZ")}${whole && range !== "all" ? " (kratší historie)" : ""}${st0 ? ` <span title="Začátek grafu (velký výběr se nepočítá)">· start ${new Date(st0.d).toLocaleDateString("cs-CZ")}${st0.auto ? " – po velkém výběru" : ""}</span>` : ""} <select data-st="${esc(n)}" title="Začátek grafu pro „Vše“" style="font-size:11px;padding:1px 4px"><option value="">📅 start: auto</option><option value="none" ${(pfMeta[n] || {}).start === "none" ? "selected" : ""}>od začátku historie</option><option value="custom" ${(pfMeta[n] || {}).start && (pfMeta[n] || {}).start !== "none" ? "selected" : ""}>vlastní datum…</option></select> · hodnota <b>${base === "CZK" ? czk(last.mv) : amt(money(last.mv))}</b> · vloženo ${base === "CZK" ? czk(last.cost) : amt(money(last.cost))} · celkový P/L <b class="${cls(tpl)}">${base === "CZK" ? (tpl > 0 ? "+" : "") + czk(tpl) : amt(sign(tpl) + " USD")}</b></span>
        <span style="flex:1"></span><span class="xnote" style="margin:0" data-res>Výkonnost <b class="${cls(myRet)}">${sign(myRet)} %</b> · SPY …</span></div>
        <div style="position:relative;height:230px;border:1px solid var(--line);border-radius:8px;overflow:hidden" data-c></div><div class="xnote" data-sub style="margin-top:4px"></div>`;
      b.appendChild(box);
      requestAnimationFrame(async () => {
        const cont = box.querySelector("[data-c]");
        const moneyFmt = v => base === "CZK" ? Math.round(v).toLocaleString("cs-CZ") + " Kč" : fmt(v, 0) + " $";
        const ch = LC.createChart(cont, { autoSize:true, layout:{ background:{ type:"solid", color:"#090c14" }, textColor:"#9aa1b2", fontSize:11 },
          grid:{ vertLines:{ color:"#121826" }, horzLines:{ color:"#121826" } }, rightPriceScale:{ borderColor:"#262b38" },
          timeScale:{ borderColor:"#262b38", rightBarStaysOnScroll:true }, localization:{ locale:"cs-CZ", priceFormatter: mode === "czk" ? v => priv ? "•••" : moneyFmt(v) : v => (v > 0 ? "+" : "") + v.toFixed(1) + " %" } });
        charts.push(ch);
        if (mode === "czk"){
          // My value vs. "every deposit/withdrawal bought/sold SPY on the same day"
          // Realised gains booked before the start of the chart (e.g. before a big withdrawal) don't belong to this period
          const rz0 = (h[0].v != null ? h[0].v : h[0].mv) - h[0].mv;
          const val = x => (x.v != null ? x.v : x.mv) - rz0, res = box.querySelector("[data-res]");
          const mine = h.map(x => ({ time: x.d, value: val(x) })), invested = h.map(x => ({ time: x.d, value: x.cost }));
          const ps = ch.addSeries(LC.AreaSeries, { lineColor:c, topColor:c + "44", bottomColor:c + "05", lineWidth:2, priceLineVisible:false, title:n });
          ps.setData(mine);
          const inv = ch.addSeries(LC.LineSeries, { color:"#7d8496", lineWidth:1, lineStyle:2, lineType:1, priceLineVisible:false, lastValueVisible:false, title:"vloženo" });
          inv.setData(invested);
          res.innerHTML = "SPY se načítá…";
          try {
            const spyAt = await benchPrices("AMEX:SPY", base === "CZK");
            const p0 = spyAt(h[0].d); if (!p0) throw new Error("SPY nemá data pro začátek období");
            let units = (range === "all" && whole ? h[0].cost : val(h[0])) / p0;
            const sim = [{ time: h[0].d, value: units * p0 }];
            for (let i = 1; i < h.length; i++){ const p = spyAt(h[i].d); if (!p) continue; units += (h[i].cost - h[i - 1].cost) / p; sim.push({ time: h[i].d, value: units * p }); }
            const ss = ch.addSeries(LC.LineSeries, { color:"#d6d9e0", lineWidth:2, priceLineVisible:false, title:"stejné vklady v SPY" });
            ss.setData(sim);
            const me = mine[mine.length - 1].value, sp = sim[sim.length - 1].value, diff = me - sp;
            const startV = range === "all" && whole ? h[0].cost : val(h[0]), added = h[h.length - 1].cost - h[0].cost;
            res.innerHTML = `Teď <b>${amt(moneyFmt(me))}</b> · v SPY by bylo <b>${amt(moneyFmt(sp))}</b> · <b class="${cls(diff)}">${diff >= 0 ? "o " + amt(moneyFmt(diff)) + " víc" : "o " + amt(moneyFmt(-diff)) + " méně"}</b>`;
            box.querySelector("[data-sub]").innerHTML = `Na začátku období ${amt(moneyFmt(startV))}, za období jsi ${added >= 0 ? "přidal" : "vybral"} ${amt(moneyFmt(Math.abs(added)))}. Šedá čárkovaná = vloženo celkem.`;
          } catch (e) { res.innerHTML = `SPY se nepodařilo načíst${e.needKey ? " (chybí klíč Twelve Data)" : e.message ? " – " + esc(e.message) : ""}`; }
          ch.timeScale().fitContent();
          return;
        }
        const ps = ch.addSeries(LC.AreaSeries, { lineColor:c, topColor:c + "44", bottomColor:c + "05", lineWidth:2, priceLineVisible:false, title:n });
        ps.setData(ret);
        ps.createPriceLine({ price:0, color:"#7d849666", lineWidth:1, lineStyle:2, axisLabelVisible:false });
        try {
          const spy = await benchSeries("AMEX:SPY", base === "CZK", h[0].d);
          const ss = ch.addSeries(LC.LineSeries, { color:"#9aa1b2", lineWidth:2, lineStyle:0, priceLineVisible:false, title:"SPY" + (base === "CZK" ? " (v Kč)" : "") });
          ss.setData(spy);
          const sr = spy.length ? spy[spy.length - 1].value : null, diff = sr != null ? myRet - sr : null;
          box.querySelector("[data-res]").innerHTML = `Výkonnost <b class="${cls(myRet)}">${sign(myRet)} %</b> · SPY${base === "CZK" ? " v Kč" : ""} <b class="${cls(sr)}">${sr != null ? sign(sr) + " %" : "–"}</b>${diff != null ? ` · <b class="${cls(diff)}">${diff >= 0 ? "o " + fmt(diff) + " p. b. lépe" : "o " + fmt(-diff) + " p. b. hůře"}</b>` : ""}`;
        } catch (e) { box.querySelector("[data-res]").innerHTML = `Výkonnost <b class="${cls(myRet)}">${sign(myRet)} %</b> · SPY se nepodařilo načíst${e.needKey ? " (chybí klíč Twelve Data)" : ""}`; }
        ch.timeScale().fitContent();
      });
    });
    b.querySelectorAll("select[data-st]").forEach(s => s.onchange = () => { const n = s.dataset.st; let v = s.value;
      if (v === "custom"){ const cur = (pfStart(n) || {}).d || (pfHist[n][0] || {}).d || ""; v = prompt(`Od kterého dne má graf ${n} začínat? (RRRR-MM-DD)`, cur); if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v.trim())) return re(); v = v.trim(); }
      pfMeta[n] = { ...(pfMeta[n] || {}) }; if (v) pfMeta[n].start = v; else delete pfMeta[n].start; store.set("pfMeta", pfMeta); re(); });
    if (names.length && mode === "czk") b.appendChild(el("p", { className:"xnote" }, "Bílá čára ukazuje, kolik bys měl, kdyby každý tvůj vklad (a výběr) ve stejný den koupil (prodal) SPY – na začátku období je v SPY stejná částka jako v portfoliu, u „Vše“ první vklad. Započítává tedy i načasování vkladů. Hodnota portfolia zahrnuje i realizované zisky a dividendy. Portfolia vedená v Kč se srovnávají se SPY přepočteným na Kč (včetně vlivu kurzu). Historie pochází ze Stocktrackeru a aplikace každý den, kdy ji otevřeš, přidá aktuální hodnotu."));
    else     if (names.length) b.appendChild(el("p", { className:"xnote" }, "Obě čáry začínají na 0 % na začátku zvoleného období. „Vše“ = od prvního dne historie portfolia (včetně zisku/ztráty prvního dne). Výkonnost je časově vážená (TWR): vklady a výběry se nepočítají jako zisk, takže je férově srovnatelná s indexem. Portfolia vedená v Kč se porovnávají se SPY přepočteným na Kč (včetně vlivu kurzu). Historie pochází ze Stocktrackeru (list Portfolio History) a aplikace každý den, kdy ji otevřeš, přidá aktuální hodnotu. SPY stojí 1 kredit Twelve Data denně (+1 za kurz USD/CZK)."));
  }, true);
  m.d.addEventListener("close", () => charts.forEach(c => { try { c.remove(); } catch {} }));
}
topBtn("compare", "Výkonnost", "Výkonnost portfolií vs SPY", openPerf);
HOOKS.moreSheet.push(g => chip(g, svgI(SYMI.compare) + "<small>Výkonnost</small>", false, () => { closeSheet(); openPerf(); }));
// =====================================================================
// 2) EARNINGS – next/last results in the card, next date in the chart
// =====================================================================
const dayDiff = ts => Math.round((new Date(ts * 1000).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); // calendar days from today
const dfmt = ts => new Date(ts * 1000).toLocaleDateString("cs-CZ", { day:"numeric", month:"numeric", year:"numeric" });
HOOKS.infoExtra.push(q => {
  if (!q || !q.earnings_release_next_date) return "";
  const days = dayDiff(q.earnings_release_next_date);
  const soon = days >= 0 && days <= 7;
  return `<div class="xpos" style="${soon ? "border-color:#e0b84a" : ""}">📅 Výsledky: <b>${dfmt(q.earnings_release_next_date)}</b> (${days > 1 ? "za " + days + (days < 5 ? " dny" : " dní") : days === 1 ? "zítra" : days === 0 ? "dnes" : "proběhly"})${q.earnings_release_date ? `<br><span style="color:var(--muted)">Minule: ${dfmt(q.earnings_release_date)}</span>` : ""}</div>`;
});
// Price reaction to past results (daily candles). TradingView gives only the latest release date, so for older
// quarters the reaction day is the highest-volume day around each ~91-day step back (an estimate).
const earnReact = {}; // sym -> [{ i, time, move, gap, exact }]
function calcEarnReact(){
  const q = quotes[current]; if (!q || !q.earnings_release_date || interval !== "1day" || bars.length < 30) return earnReact[current] || null;
  const vAvg = i => { let s = 0, n = 0; for (let k = Math.max(0, i - 25); k < i - 3; k++){ s += bars[k].volume; n++; } return n ? s / n : 0; };
  const out = [], used = new Set();
  for (let k = 0; k < 8; k++){
    const c = q.earnings_release_date - k * 91.3 * 86400, w = k ? 12 : 2; // ±12 days for estimates; the latest is exact (that day or the next)
    let best = -1;
    for (let i = 1; i < bars.length; i++){
      const t = bars[i].t, ok = k ? Math.abs(t - c) <= w * 86400 : t >= c - 43200 && t <= c + w * 86400;
      if (ok && !used.has(i) && (best < 0 || bars[i].volume > bars[best].volume)) best = i;
    }
    if (best < 1) break;
    if (k && bars[best].volume < 1.4 * vAvg(best)) continue; // no clear volume spike → don't guess
    used.add(best);
    const b = bars[best], p = bars[best - 1].close;
    out.push({ i: best, time: b.time, move: (b.close / p - 1) * 100, gap: (b.open / p - 1) * 100, exact: !k });
  }
  return earnReact[current] = out;
}
// Past results are not drawn in the chart (only the card shows the reactions); the next date keeps its dashed line.
function earnUpdate(){
  const q = quotes[current]; if (!q || !q.earnings_release_date || !bars.length) return;
  const before = JSON.stringify(earnReact[current] || null), R = calcEarnReact();
  if (JSON.stringify(R || null) !== before) renderInfo(); // card section "Reakce na výsledky"
}
HOOKS.infoExtra.push(() => {
  const R = earnReact[current]; if (!R || R.length < 2) return "";
  const avg = R.reduce((a, r) => a + Math.abs(r.move), 0) / R.length, up = R.filter(r => r.move > 0).length;
  const q = quotes[current], px = q && q.close;
  return `<div class="xpos">📈 <b>Reakce na výsledky</b> <small style="color:var(--muted)">(posledních ${R.length})</small><br>
    Průměrný pohyb v den reakce: <b>±${fmt(avg, 1)} %</b>${px ? ` <small style="color:var(--muted)">≈ ±${fmt(px * avg / 100)} ${esc(q.currency || "")}</small>` : ""} · nahoru ${up}× z ${R.length}<br>
    <span style="font-variant-numeric:tabular-nums">${R.map(r => `<span class="${cls(r.move)}" title="${esc(String(r.time))} · gap ${sign(r.gap)} %${r.exact ? "" : " · den odhadnut podle objemu"}">${sign(r.move)} %</span>`).join(" · ")}</span>
    <br><small style="color:var(--muted)">Od nejnovějších. Starší dny odhadnuty podle objemu (TradingView neuvádí jejich data).</small></div>`;
});
HOOKS.afterDraw.push(earnUpdate);
HOOKS.overlay.push((W, H) => {
  const q = quotes[current]; if (!q || !q.earnings_release_next_date || !chart || !bars.length) return "";
  const x = X(tToIdx(q.earnings_release_next_date)); if (x == null || x < 0 || x > W) return "";
  return `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#e0b84a" stroke-opacity=".6" stroke-dasharray="3 4"/>
    <circle cx="${x}" cy="${H - 14}" r="9" fill="#e0b84a"/><text x="${x}" y="${H - 10}" fill="#0f1117" font-size="11" font-weight="700" text-anchor="middle" font-family="system-ui,sans-serif">E</text>`;
});
let quotesSeenFor = "";
HOOKS.afterQuotes.push(() => { const k = current + ((quotes[current] || {}).earnings_release_date || ""); if (k !== quotesSeenFor){ quotesSeenFor = k; if (chart) earnUpdate(); drawVer++; } });

// =====================================================================
// 3) COMPARE – overlay other symbols, rebased to the first visible candle
// =====================================================================
let compares = store.get("compares", []);
const CMP_COL = ["#f06292", "#4dd0e1", "#ffb74d", "#aed581", "#ba68c8"];
HOOKS.afterDraw.push(() => {
  if (!compares.length || !chart || !bars.length) return;
  const myChart = chart, myBars = bars;
  compares.forEach(async (sym, k) => {
    let cb; try { cb = await fetchBars(sym, interval); } catch (e) { toast(`Porovnání <b>${esc(symOf(sym)[1])}</b> se nepodařilo načíst${e.unsupported ? " (Twelve Data ho zdarma nemá)" : ""}.`); return; }
    if (chart !== myChart || bars !== myBars) return;
    const byTime = new Map(cb.map(b => [String(b.time), b.close]));
    const r = chart.timeScale().getVisibleLogicalRange();
    let base = Math.max(0, Math.round(r ? r.from : 0));
    while (base < bars.length && !byTime.has(String(bars[base].time))) base++;
    if (base >= bars.length) return;
    const c0 = byTime.get(String(bars[base].time)), m0 = bars[base].close, col = CMP_COL[k % CMP_COL.length];
    const data = bars.map(b => { const v = byTime.get(String(b.time)); return v == null ? { time:b.time } : { time:b.time, value: v * m0 / c0 }; });
    const s = chart.addSeries(LC.LineSeries, { color: col, lineWidth: 2, priceLineVisible:false, lastValueVisible:true, crosshairMarkerVisible:false, title: symOf(sym)[1] }, 0);
    s.setData(data);
    const pct = { dataByIndex: i => { const v = byTime.get(String(bars[i] && bars[i].time)); return v == null ? null : { value: (v / c0 - 1) * 100 }; } };
    const mainPct = { dataByIndex: i => bars[i] ? { value: (bars[i].close / m0 - 1) * 100 } : null };
    legendSeries.push({ ind:null, label: symOf(sym)[1] + " vs " + symOf(current)[1], series:[s], vals:[{ s:pct, color:col, suffix:" %" }, { s:mainPct, color:"#9aa1b2", suffix:" %" }], color: col, pane: 0 });
    renderLegend(null);
  });
});
function openCompare(){
  modal("Porovnat s…", (b, re) => {
    b.innerHTML = `<p class="xnote">Přidá do grafu čáru jiného symbolu přepočtenou na stejný začátek (první viditelná svíčka), takže hned vidíš, kdo roste víc. V legendě je výkon obou v %. Každé porovnání stojí 1 kredit Twelve Data za den a časový rámec.</p>
      <div class="xrow"><input id="ci" placeholder="např. NASDAQ:QQQ" style="flex:1;min-width:0;text-transform:uppercase" autocapitalize="characters"><button class="primary" id="ca">Přidat</button></div>
      <div class="xrow">${["NASDAQ:QQQ","AMEX:SPY","NASDAQ:SMH","AMEX:IWM"].map(s => `<button class="xbtn" data-q="${s}">${symOf(s)[1]}</button>`).join("")}</div>
      <h4>V grafu</h4><div id="cl">${compares.length ? compares.map((s, k) => `<div class="xrow"><span style="color:${CMP_COL[k % CMP_COL.length]};font-weight:600;flex:1">${esc(s)}</span><button class="xbtn danger" data-r="${k}">Odebrat</button></div>`).join("") : '<p class="xnote">Nic.</p>'}</div>`;
    const add = async raw => { if (!(raw || "").trim()) return; const v = await symFull(raw); if (!v) return toast(`${esc(raw.trim().toUpperCase())} jsem nenašel.`, 4000); if (!compares.includes(v)){ compares.push(v); store.set("compares", compares); drawChart(); } re(); };
    b.querySelector("#ca").onclick = () => add(b.querySelector("#ci").value);
    b.querySelector("#ci").onkeydown = e => { if (e.key === "Enter") add(e.target.value); };
    b.querySelectorAll("[data-q]").forEach(x => x.onclick = () => add(x.dataset.q));
    b.querySelectorAll("[data-r]").forEach(x => x.onclick = () => { compares.splice(+x.dataset.r, 1); store.set("compares", compares); drawChart(); re(); });
  });
}
topBtn("compare", "Porovnat", "Porovnat s indexem nebo jinou akcií", openCompare);

// =====================================================================
// 4) ALERTS – price levels and drawn lines; notify while the app is open
// =====================================================================
let alerts = store.get("alerts", []);
const saveAlerts = () => { store.set("alerts", alerts); drawVer++; pushSoon(); };
const LINE_TYPES = ["hline","hray","trend","ray","extended","infoline"];
function lineLevel(a){
  if (a.kind !== "line") return a.price;
  const d = store.get("draw:" + a.sym, []).find(x => x.id === a.drawingId); if (!d) return null;
  if (d.type === "hline" || d.type === "hray") return d.pts[0].p;
  const [p, q] = d.pts; if (q.t === p.t) return q.p;
  const now = Date.now() / 1000;
  if ((d.type === "trend" || d.type === "infoline") && now > Math.max(p.t, q.t)) return null; // segment already ended
  return p.p + (q.p - p.p) * (now - p.t) / (q.t - p.t);
}
async function askNotify(){
  if (!("Notification" in window)) return false;
  if (Notification.permission === "default") { try { await Notification.requestPermission(); } catch {} }
  return Notification.permission === "granted";
}
function beep(){ try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.value = 0.08; o.start(); setTimeout(() => { o.frequency.value = 1175; }, 160); setTimeout(() => { o.stop(); c.close(); }, 380); } catch {} }
async function notify(title, body){
  toast(`🔔 <b>${esc(title)}</b><br>${esc(body).replace(/\n/g, "<br>")}`, 20000); beep();
  if (priv) [title, body] = [title, body].map(x => String(x).replace(AMT_ALL, "•••"));
  if ("Notification" in window && Notification.permission === "granted"){
    try { const reg = await navigator.serviceWorker.getRegistration(); if (reg && reg.showNotification) await reg.showNotification(title, { body, icon:"icons/icon-192.png", tag:title + body }); else new Notification(title, { body, icon:"icons/icon-192.png" }); } catch {}
  }
}
// Zone alert (box): price range of the drawn rectangle
const ZONE_TYPES = ["rect"];
function zoneRange(a){
  const d = store.get("draw:" + a.sym, []).find(x => x.id === a.drawingId); if (!d || !d.pts || d.pts.length < 2) return null;
  return [Math.min(d.pts[0].p, d.pts[1].p), Math.max(d.pts[0].p, d.pts[1].p)];
}
const inZone = (z, px) => px >= z[0] && px <= z[1];
// Re-arm: outside the zone → wait for entry, inside → wait for exit
const armZone = (a, z, px) => { a.dir = px != null && inZone(z, px) ? "out" : "in"; };
const zoneTxt = (a, z) => `${a.dir === "in" ? "vstup do zóny" : "opuštění zóny"} ${z ? fmt(z[0]) + " – " + fmt(z[1]) : "–"}`;
// "4 900,5", "4,900.50" and "4900.5" are the same price; when a comma could mean both, the reading closer to the market price wins
function numIn(v, near){
  const s = String(v || "").replace(/\s/g, ""), c = [s.replace(/,/g, ""), s.replace(/\./g, "").replace(",", "."), s.replace(",", ".")].filter(x => /^\d*\.?\d+$/.test(x)).map(Number).filter(x => x > 0);
  if (!c.length) return null; return near > 0 ? c.sort((a, b) => Math.abs(Math.log(a / near)) - Math.abs(Math.log(b / near)))[0] : c[c.length - 1];
}
// "KO" → "NYSE:KO" (your lists first, then TradingView); null = not found
async function symFull(v){
  v = String(v || "").trim().toUpperCase(); if (!v || v.includes(":")) return v || null;
  const own = list.find(x => x.endsWith(":" + v)); if (own) return own;
  try {
    const s = (await resolveTickers([{ ticker: v, cur: "" }]))[v]; if (s) return s;
    const t = v.replace("/", ""), c = ["TVC", "SP", "FX_IDC", "BINANCE", "HKEX"].map(x => x + ":" + t).concat("BINANCE:" + t + "T"), f = await scan(c, ["description"]); // indices, currencies, crypto (BTCUSD → BTCUSDT)
    return c.find(x => f[x]) || null;
  } catch { return null; }
}
HOOKS.symFull = symFull;
// Older versions kept a ticker without its exchange (no price ever came) → find the exchange, keep its place and drawings
setTimeout(async () => {
  let ch = false;
  for (const t of allItems().filter(x => !x.includes(":"))){
    const s = await symFull(t); if (!s) continue;
    const dup = allItems().includes(s), sec = sections.find(x => x.items.includes(t)); if (!sec) continue;
    dup ? sec.items.splice(sec.items.indexOf(t), 1) : sec.items.splice(sec.items.indexOf(t), 1, s);
    if (!store.get("draw:" + s, []).length && store.get("draw:" + t, []).length) store.set("draw:" + s, store.get("draw:" + t, []));
    if (current === t) select(s); ch = true;
  }
  if (ch){ save(); renderList(); loadQuotes(); }
}, 6000);
function addAlert(a){
  const q = quotes[a.sym];
  if (a.kind === "zone"){
    const z = zoneRange(a); if (!z){ alert("Box se nepodařilo najít."); return; }
    armZone(a, z, q && q.close);
    a.id = Date.now(); a.active = true; alerts.push(a); saveAlerts(); askNotify();
    toast(`🔔 Alert nastaven: <b>${esc(symOf(a.sym)[1])}</b> – ${zoneTxt(a, z)}`, 5000);
    return;
  }
  const lvl = a.kind === "line" ? lineLevel(a) : a.price;
  if (lvl == null){ alert("Pro tuhle čáru teď nejde určit cenu."); return; }
  a.dir = q && q.close != null ? (lvl >= q.close ? "above" : "below") : "above";
  a.id = Date.now(); a.active = true; alerts.push(a); saveAlerts(); askNotify();
  toast(`🔔 Alert nastaven: <b>${esc(symOf(a.sym)[1])}</b> ${a.dir === "above" ? "≥" : "≤"} ${fmt(lvl)}`, 5000);
}
// An alert stays on after it fires: it waits (fired) until the price moves away from the level, then it's armed again –
// so it reports every new entry, but stays quiet while the price keeps sitting in the box / behind the line.
const REARM = 0.005; // 0.5 % away, so small moves around the edge don't fire again and again
function checkAlerts(){
  if (!syncReady) return; // the other device may have reported it already
  let changed = false;
  for (const a of alerts){
    if (!a.active) continue;
    const q = quotes[a.sym]; if (!q || q.close == null) continue;
    const px = q.close, m = px * REARM;
    if (a.kind === "zone"){
      const z = zoneRange(a); if (!z) continue;
      const inside = inZone(z, px);
      if (a.fired){ if (px < z[0] - m || px > z[1] + m){ a.fired = false; a.dir = "in"; changed = true; } continue; }
      if ((a.dir === "in" && inside) || (a.dir === "out" && !inside)){
        const how = a.dir === "in" ? "vstoupila do zóny" : px > z[1] ? "opustila zónu nahoru" : "opustila zónu dolů";
        a.fired = true; a.hit = Date.now(); a.hitPrice = px; changed = true;
        notify(`${symOf(a.sym)[1]} ${how} ${fmt(z[0])} – ${fmt(z[1])}`, `Cena ${fmt(px)}${a.note ? " · " + a.note : ""} (box v grafu)`);
      }
      continue;
    }
    const lvl = lineLevel(a); if (lvl == null) continue;
    if (a.fired){ if (a.dir === "above" ? px < lvl - m : px > lvl + m){ a.fired = false; changed = true; } continue; }
    if ((a.dir === "above" && px >= lvl) || (a.dir === "below" && px <= lvl)){
      a.fired = true; a.hit = Date.now(); a.hitPrice = px; changed = true;
      notify(`${symOf(a.sym)[1]} ${a.dir === "above" ? "nad" : "pod"} ${fmt(lvl)}`, `Cena ${fmt(px)}${a.note ? " · " + a.note : ""}${a.kind === "line" ? " (čára v grafu)" : ""}`);
    }
  }
  if (changed) saveAlerts();
}
// Alerts that older versions switched off after firing: turn them back on (waiting for the price to leave first)
{
  const same = (a, b) => a.sym === b.sym && a.kind === b.kind && (a.drawingId ? a.drawingId === b.drawingId : a.price === b.price && a.dir === b.dir);
  let ch = false;
  for (const a of alerts){
    if (a.active || alerts.some(b => b !== a && b.active && same(a, b))) continue;
    if (a.drawingId && !store.get("draw:" + a.sym, []).some(d => d.id === a.drawingId)) continue; // its drawing is gone
    a.active = true; a.fired = true; ch = true;
  }
  if (ch) store.set("alerts", alerts); // runs before sync wraps store.set, so it does not count as a newer change
}
// checkAlerts runs from section 24 (only when the server is not doing it)
HOOKS.extraTickers.push(() => alerts.filter(a => a.active).map(a => a.sym));
HOOKS.itemMenu.push((p, full) => popBtn(p, "🔔 Alert na cenu…", () => {
  const q = quotes[full], v = prompt(`Alert pro ${symOf(full)[1]} – při jaké ceně?`, q && q.close != null ? String(+q.close.toFixed(4)).replace(".", ",") : "");
  const price = numIn(v, q && q.close); if (price > 0) addAlert({ sym: full, kind:"price", price });
}));
// Bell button in the selected-drawing bar for line drawings
const bell = el("button", { className:"btn", title:"Alert, když cena protne tuto čáru" }, "🔔");
$("selBar").insertBefore(bell, $("selDel"));
bell.onclick = () => { const d = drawings.find(x => x.id === selected); if (!d) return;
  if (ZONE_TYPES.includes(d.type)){
    const old = alerts.find(a => a.active && a.kind === "zone" && a.sym === current && a.drawingId === d.id);
    if (old){ if (confirm("Na tomhle boxu už alert je. Zrušit ho?")){ alerts = alerts.filter(a => a !== old); saveAlerts(); updateSelBar(); toast("🔕 Alert na box zrušen.", 2500); } return; }
    saveDrawings(); addAlert({ sym: current, kind:"zone", drawingId: d.id }); updateSelBar(); return;
  }
  // Same toggle for lines; removes every alert on this line (older versions could add duplicates)
  const mine = a => a.active && a.kind === "line" && a.sym === current && a.drawingId === d.id;
  if (alerts.some(mine)){ if (confirm("Na téhle čáře už alert je. Zrušit ho?")){ alerts = alerts.filter(a => !mine(a)); saveAlerts(); updateSelBar(); toast("🔕 Alert na čáru zrušen.", 2500); } return; }
  saveDrawings(); addAlert({ sym: current, kind:"line", drawingId: d.id }); updateSelBar(); };
const origUpd = updateSelBar;
updateSelBar = function(){ origUpd(); const d = drawings.find(x => x.id === selected);
  const zone = d && ZONE_TYPES.includes(d.type), on = d && alerts.some(a => a.active && a.kind === (zone ? "zone" : "line") && a.sym === current && a.drawingId === d.id);
  bell.style.display = d && (LINE_TYPES.includes(d.type) || zone) ? "" : "none";
  bell.title = zone ? (on ? "Alert na box je zapnutý – klikni pro zrušení" : "Alert, když cena vstoupí do boxu / opustí ho") : on ? "Alert na čáru je zapnutý – klikni pro zrušení" : "Alert, když cena protne tuto čáru";
  bell.classList.toggle("on", !!on); };
// Show active price alerts on the chart
HOOKS.overlay.push((W, H) => {
  let s = "";
  for (const a of alerts){ if (!a.active || a.sym !== current || a.kind !== "price") continue;
    const y = Y(a.price); if (y == null || y < 0 || y > H) continue;
    s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#ff9800" stroke-opacity=".8" stroke-dasharray="6 4"/><text x="${W - 70}" y="${y - 4}" fill="#ff9800" font-size="11" text-anchor="end" font-family="system-ui,sans-serif">🔔 ${fmt(a.price)}</text>`; }
  // 🔔 in the corner of boxes that have a zone alert
  for (const a of alerts){ if (!a.active || a.sym !== current || a.kind !== "zone") continue;
    const d = drawings.find(x => x.id === a.drawingId); if (!d || d.pts.length < 2) continue;
    const P = d.pts.map(toXY); if (P.some(p => p[0] == null || p[1] == null)) continue;
    const x = Math.max(4, Math.min(P[0][0], P[1][0]) + 4), y = Math.min(P[0][1], P[1][1]) + 13; if (y < 0 || y > H) continue;
    s += `<text x="${x}" y="${y}" font-size="11" font-family="system-ui,sans-serif">🔔</text>`; }
  // 🔔 on lines that have an alert: left of the small price label, or at the right end of a segment
  const done = new Set(), xMax = W - 24;
  for (const a of alerts){ if (!a.active || a.sym !== current || a.kind !== "line" || done.has(a.drawingId)) continue;
    const d = drawings.find(x => x.id === a.drawingId); if (!d) continue; done.add(a.drawingId);
    const P = d.pts.map(toXY); if (!P.length || P.some(p => p[0] == null || p[1] == null)) continue;
    let x, y;
    if (d.type === "hline" || d.type === "hray"){ x = W - 22 - fmt(d.pts[0].p).length * 5.8; y = P[0][1]; }
    else { const [p, q] = P; if (!q) continue;
      const toRight = d.type === "extended" || (d.type === "ray" && q[0] >= p[0]);
      const L = d.type === "extended" ? 0 : d.type === "ray" && q[0] < p[0] ? 0 : Math.min(p[0], q[0]), R = toRight ? W : Math.max(p[0], q[0]);
      if (R < 0 || L > W) continue;
      x = Math.max(4, Math.min(xMax, R)); y = q[0] === p[0] ? q[1] : p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]);
      if (y < 12 || y > H){ x = Math.max(4, Math.min(xMax, q[0])); y = q[1]; } }
    if (y < 0 || y > H) continue;
    s += `<text x="${x}" y="${y - 4}" font-size="11" font-family="system-ui,sans-serif">🔔</text>`; }
  return s;
});
function openAlerts(){
  modal("Alerty", (b, re) => {
    const perm = "Notification" in window ? Notification.permission : "unsupported";
    b.innerHTML = `<div class="xrow"><input id="as" placeholder="Symbol" value="${esc(current)}" style="width:150px;text-transform:uppercase"><input id="ap" type="number" step="any" placeholder="Cena" style="width:120px"><input id="an" placeholder="Poznámka (nepovinné)" style="flex:1;min-width:120px"><button class="primary" id="aa">Přidat</button></div>
      <p class="xnote">Alert na čáru nebo box: vyber v grafu čáru (upozorní při protnutí) nebo box (upozorní při vstupu do zóny, resp. opuštění, když už cena v zóně je) a klikni na 🔔. Po spuštění alert zůstává zapnutý: znovu se ozve, až cena odejde aspoň o 0,5 % a zase se vrátí. Kontrola každou minutu; ceny zpožděné ~15 min, u právě otevřené americké akcie během seance živě.<br>
      Bez zapnutých oznámení níže se ceny hlídají jen při otevřené aplikaci.</p><div id="pxBox"></div>
      <div class="xrow">${perm === "granted" ? "✅ Oznámení povolena" : perm === "denied" ? "🚫 Oznámení jsou v prohlížeči zakázaná – povol je v nastavení webu." : perm === "unsupported" ? "Tento prohlížeč oznámení nepodporuje (na iPhonu fungují jen v aplikaci přidané na plochu, iOS 16.4+)." : '<button class="xbtn" id="aperm">Povolit oznámení</button>'}</div>
      <table class="xt"><thead><tr><th>Symbol</th><th>Podmínka</th><th>Stav</th><th></th></tr></thead><tbody>
      ${alerts.slice().reverse().map(a => { const lvl = a.kind === "zone" ? null : lineLevel(a); return `<tr><td><b>${esc(symOf(a.sym)[1])}</b>${a.note ? `<br><small style="color:var(--muted)">${esc(a.note)}</small>` : ""}</td>
        <td>${a.kind === "zone" ? "box: " + zoneTxt(a, zoneRange(a)) : `${a.kind === "line" ? "čára " : ""}${a.dir === "above" ? "≥" : "≤"} ${lvl != null ? fmt(lvl) : "–"}`}</td>
        <td>${a.active && !a.fired ? "čeká" : `<span class="up">spuštěn</span>`}${a.active && a.fired ? ", čeká, až cena odejde" : ""}${a.hit ? `<br><small style="color:var(--muted)">naposledy ${new Date(a.hit).toLocaleString("cs-CZ")}</small>` : ""}</td>
        <td>${!a.active ? `<button class="xbtn" data-re="${a.id}">Znovu</button> ` : ""}<button class="xbtn danger" data-del="${a.id}">×</button></td></tr>`; }).join("") || '<tr><td colspan="4" class="xnote">Žádné alerty.</td></tr>'}
      </tbody></table>`;
    pushBox(b.querySelector("#pxBox"), re);
    b.querySelector("#aa").onclick = async () => { const raw = b.querySelector("#as").value;
      const price = parseFloat(b.querySelector("#ap").value); if (!(price > 0)) return alert("Zadej cenu.");
      const s = await symFull(raw); if (!s) return toast(`${esc(raw.trim().toUpperCase())} jsem nenašel. Zkus to i s burzou, např. NASDAQ:MSFT.`, 4000);
      if (!quotes[s]){ list.includes(s) || await scan([s], ["close"]).then(x => { if (x[s]) quotes[s] = { close: x[s].close }; }).catch(() => {}); } // the price decides whether it waits above or below
      addAlert({ sym:s, kind:"price", price, note: b.querySelector("#an").value.trim() }); loadQuotes(); re(); };
    const pb = b.querySelector("#aperm"); if (pb) pb.onclick = async () => { await askNotify(); re(); };
    b.querySelectorAll("[data-del]").forEach(x => x.onclick = () => { alerts = alerts.filter(a => String(a.id) !== x.dataset.del); saveAlerts(); re(); });
    b.querySelectorAll("[data-re]").forEach(x => x.onclick = () => { const a = alerts.find(a => String(a.id) === x.dataset.re); const q = quotes[a.sym];
      if (a.kind === "zone"){ const z = zoneRange(a); if (z) armZone(a, z, q && q.close); a.active = true; a.fired = false; a.at = Date.now(); saveAlerts(); re(); return; }
      const lvl = lineLevel(a); if (q && lvl != null) a.dir = lvl >= q.close ? "above" : "below"; a.active = true; a.fired = false; a.at = Date.now(); saveAlerts(); re(); });
  }, true);
}
topBtn("alert", "Alerty", "Cenové alerty", openAlerts);

// =====================================================================
// 5) HEATMAP – the whole list coloured by today's change
// =====================================================================
function heatColor(ch){
  if (ch == null) return "#2a2f3c";
  const t = Math.max(-1, Math.min(1, ch / 4));
  return t >= 0 ? `rgb(${Math.round(40 - 20*t)},${Math.round(60 + 110*t)},${Math.round(70 + 40*t)})` : `rgb(${Math.round(70 + 160*-t)},${Math.round(55 - 10*-t)},${Math.round(65 - 10*-t)})`;
}
function openHeatmap(){
  const m = modal("Heatmapa – dnešní změna", (b) => {
    b.innerHTML = "";
    sections.forEach(sec => {
      if (!sec.items.length) return;
      b.appendChild(el("div", { className:"heatH" }, esc(sec.name)));
      const g = el("div", { className:"heat" });
      sec.items.forEach(full => {
        const q = quotes[full] || {}, s = q.change != null && extSession(q) && q[extSession(q) + "market_change"] != null ? q[extSession(q) + "market_change"] : null;
        const t = el("button", { title: (q.description || full) }, `<b>${esc(symOf(full)[1])}</b><span>${q.change != null ? sign(q.change) + " %" : "–"}</span>${s != null ? `<span style="opacity:.75;font-size:11px">${extSession(q)} ${sign(s)} %</span>` : ""}`);
        t.style.background = heatColor(q.change);
        if (heldQty(full) > 0) t.style.outline = "2px solid #e0b84acc";
        t.onclick = () => { m.d.close(); select(full); };
        g.appendChild(t);
      });
      b.appendChild(g);
    });
    b.appendChild(el("p", { className:"xnote" }, "Barva podle dnešní změny (sytost do ±4 %). Žlutý okraj = máš pozici. Klepnutím otevřeš graf."));
  }, true);
}
topBtn("heat", "Heatmapa", "Heatmapa seznamu", openHeatmap);

// =====================================================================
// 6) EXTRA CHARTS – 2 or 4 charts side by side (desktop)
// =====================================================================
let layout = store.get("layout", 1);
let minis = store.get("minis", [{ sym:"=", tf:"1week" }, { sym:"NASDAQ:QQQ", tf:"1day" }, { sym:"=", tf:"1h" }]);
const miniBox = el("div", { id:"minis" }); $("chartWrap").appendChild(miniBox);
const miniCharts = [];
function applyLayout(){
  const on = layout > 1 && !mobile();
  miniBox.classList.toggle("show", on);
  const w = on ? "45%" : "0";
  miniBox.style.width = w;
  $("chart").style.right = on ? "45%" : "0";
  ["msg"].forEach(id => $(id).style.right = on ? "45%" : "");
  miniCharts.forEach(m => { try { m.chart && m.chart.remove(); } catch {} }); miniCharts.length = 0; miniBox.innerHTML = "";
  if (on) minis.slice(0, layout - 1).forEach((cfg, k) => buildMini(cfg, k));
  drawVer++;
}
function buildMini(cfg, k){
  const box = el("div", { className:"mini" }), head = el("div", { className:"miniH" }), cbox = el("div", { className:"miniC" }), msg = el("div", { className:"miniM" });
  head.innerHTML = `<input value="${cfg.sym === "=" ? "= hlavní" : esc(symOf(cfg.sym)[1])}" title="Symbol (= hlavní = stejný jako velký graf)"><select>${TF.map(([v, l]) => `<option value="${v}" ${v === cfg.tf ? "selected" : ""}>${l}</option>`).join("")}</select><button title="Otevřít ve velkém grafu">⤢</button>`;
  box.append(cbox, msg, head); miniBox.appendChild(box);
  const [inp, selTf, big] = head.children;
  inp.onchange = async () => { let v = inp.value.trim().toUpperCase(); v = !v || v.startsWith("=") ? "=" : await symFull(v) || "NASDAQ:" + v; minis[k].sym = v; store.set("minis", minis); applyLayout(); };
  selTf.onchange = () => { minis[k].tf = selTf.value; store.set("minis", minis); applyLayout(); };
  big.onclick = () => { const s = cfg.sym === "=" ? current : cfg.sym; if (cfg.tf !== interval){ interval = cfg.tf; save(); renderTf(); } select(s); };
  const m = { cfg, box, cbox, msg, chart:null };
  miniCharts.push(m); loadMini(m);
}
async function loadMini(m){
  const sym = m.cfg.sym === "=" ? current : m.cfg.sym;
  m.msg.textContent = "Načítám…"; m.msg.style.display = "";
  let mb; try { mb = await fetchBars(sym, m.cfg.tf); } catch (e) { m.msg.textContent = e.unsupported ? `${symOf(sym)[1]}: Twelve Data zdarma nemá` : e.needKey ? "Chybí klíč Twelve Data" : "Nepodařilo se načíst"; return; }
  if (!m.box.isConnected) return;
  m.msg.style.display = "none";
  if (m.chart) m.chart.remove();
  m.chart = LC.createChart(m.cbox, { autoSize:true, layout:{ background:{ type:"solid", color:"#090c14" }, textColor:"#9aa1b2", fontSize:10 },
    grid:{ vertLines:{ color:"#121826" }, horzLines:{ color:"#121826" } }, rightPriceScale:{ borderColor:"#262b38" },
    timeScale:{ borderColor:"#262b38", timeVisible: INTRADAY(m.cfg.tf), rightOffset:4, rightBarStaysOnScroll:true }, crosshair:{ mode:0 }, localization:{ locale:"cs-CZ" } });
  const cs = m.chart.addSeries(LC.CandlestickSeries, { upColor:UP, downColor:DN, borderVisible:false, wickUpColor:UP, wickDownColor:DN });
  cs.setData(mb.map(b => ({ time:b.time, open:b.open, high:b.high, low:b.low, close:b.close })));
  [[50, "#e0b84a"], [200, "#3d7bfd"]].forEach(([n, c]) => { const v = sma(mb.map(b => b.close), n), s = m.chart.addSeries(LC.LineSeries, { color:c, lineWidth:1, lineStyle:2, priceLineVisible:false, lastValueVisible:false, crosshairMarkerVisible:false });
    s.setData(mb.map((b, i) => v[i] == null ? { time:b.time } : { time:b.time, value:v[i] })); });
  const n = mb.length; m.chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - 120), to: n + 4 });
}
// Re-load "= hlavní" minis when the main symbol changes
let lastMainSym = current;
HOOKS.afterDraw.push(() => { if (current !== lastMainSym){ lastMainSym = current; miniCharts.forEach(m => { if (m.cfg.sym === "=") loadMini(m); }); } });
setInterval(() => { if (!document.hidden) miniCharts.forEach(m => { if (INTRADAY(m.cfg.tf)) loadMini(m); }); }, 300000);
addEventListener("resize", () => { const want = layout > 1 && !mobile(); if (want !== miniBox.classList.contains("show")) applyLayout(); });
const layBtn = topBtn("layout", "Rozložení", "Více grafů vedle sebe (1 / 2 / 4)", () => {
  popup(layBtn, p => { [[1, "1 graf"], [2, "2 grafy"], [4, "4 grafy"]].forEach(([n, l]) => popBtn(p, (layout === n ? "✓ " : "") + l, () => { layout = n; store.set("layout", n); applyLayout(); })); });
});
applyLayout();

// =====================================================================
// 7) KEYBOARD SHORTCUTS (TradingView-style)
// =====================================================================
const KEYS = [
  ["Alt+T", "Trendová čára", "KeyT", "trend"], ["Alt+H", "Horizontální čára", "KeyH", "hline"], ["Alt+J", "Horizontální paprsek", "KeyJ", "hray"],
  ["Alt+V", "Vertikální čára", "KeyV", "vline"], ["Alt+C", "Křížová čára", "KeyC", "crossline"], ["Alt+F", "Fib retracement", "KeyF", "fib"],
  ["Alt+R", "Obdélník", "KeyR", "rect"], ["Alt+M", "Měření", "KeyM", "measure"], ["Alt+P", "Paralelní kanál", "KeyP", "parallel"],
  ["Alt+B", "Štětec", "KeyB", "brush"], ["Alt+X", "Text", "KeyX", "text"], ["Alt+L", "Long pozice", "KeyL", "long"], ["Alt+S", "Short pozice", "KeyS", "short"],
];
addEventListener("keydown", e => {
  if (e.target.matches("input, select, textarea") || document.querySelector("dialog[open]")) return;
  if (e.altKey && !e.ctrlKey && !e.metaKey){
    const k = KEYS.find(x => x[2] === e.code); if (k){ e.preventDefault(); setTool(k[3]); return; }
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tfKeys = { Digit1:"1min", Digit2:"5min", Digit3:"15min", Digit4:"1h", Digit5:"4h", KeyD:"1day", KeyW:"1week", KeyM:"1month" };
  if (tfKeys[e.code] && !e.shiftKey){ interval = tfKeys[e.code]; save(); renderTf(); bars = []; renderChart(); renderMobile(); return; }
  if (e.code === "ArrowDown" || e.code === "ArrowUp"){ const all = allItems(); let i = all.indexOf(current); if (i < 0) return; e.preventDefault(); i = (i + (e.code === "ArrowDown" ? 1 : -1) + all.length) % all.length; select(all[i]); return; }
  if (e.key === "?" ) openKeys();
  if (e.code === "KeyI" && !e.shiftKey){ renderIndDialog(); $("indDlg").showModal(); }
});
function openKeys(){
  modal("Klávesové zkratky", b => {
    b.innerHTML = `<table class="xt"><tbody>
      ${KEYS.map(k => `<tr><td>${esc(k[1])}</td><td><kbd>${k[0]}</kbd></td></tr>`).join("")}
      <tr><td>Rychlé měření</td><td><kbd>Shift</kbd> + klik</td></tr>
      <tr><td>Zpět / Znovu</td><td><kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Y</kbd></td></tr>
      <tr><td>Smazat vybranou kresbu</td><td><kbd>Delete</kbd></td></tr>
      <tr><td>Zrušit kreslení / výběr</td><td><kbd>Esc</kbd></td></tr>
      <tr><td>Další / předchozí akcie v seznamu</td><td><kbd>↓</kbd> / <kbd>↑</kbd></td></tr>
      <tr><td>Časový rámec 1m · 5m · 15m · 1h · 4h</td><td><kbd>1</kbd> … <kbd>5</kbd></td></tr>
      <tr><td>Den · týden · měsíc</td><td><kbd>D</kbd> <kbd>W</kbd> <kbd>M</kbd></td></tr>
      <tr><td>Indikátory</td><td><kbd>I</kbd></td></tr>
      <tr><td>Skrýt / ukázat částky</td><td><kbd>P</kbd></td></tr>
      <tr><td>Tato nápověda</td><td><kbd>?</kbd></td></tr>
    </tbody></table>`;
  });
}
topBtn("keys", "", "Klávesové zkratky (?)", openKeys);

// =====================================================================
// 8) INDICATOR TEMPLATES – save / apply sets of indicators
// =====================================================================
const BUILTIN_TPL = {
  "Swing": [{ type:"vol", p:{} }, { type:"ema", p:{ length:21 }, color:"#ff8a65" }, { type:"sma", p:{ length:50 }, color:"#e0b84a" }, { type:"rsi", p:{ length:14 }, color:"#9c7bff" }, { type:"macd", p:{ fast:12, slow:26, signal:9 }, color:"#3d7bfd" }],
  "Dlouhodobé": [{ type:"vol", p:{} }, { type:"sma", p:{ length:50 }, color:"#e0b84a" }, { type:"sma", p:{ length:200 }, color:"#3d7bfd" }, { type:"liq", p:{ length:20, lookback:300 } }, { type:"rsi", p:{ length:14 }, color:"#9c7bff" }, { type:"atr", p:{ length:14, pct:true, avg:252 }, color:"#e0b84a" }],
  "Čistý graf": [{ type:"vol", p:{} }],
};
let templates = store.get("templates", {});
function applyTpl(list){ inds = list.map((x, i) => ({ id: Date.now() + i, ...JSON.parse(JSON.stringify(x)) })); save(); renderIndDialog(); drawChart(); }
const origRenderInd = renderIndDialog;
renderIndDialog = function(){
  origRenderInd();
  const body = $("indDlg").querySelector(".body");
  let box = body.querySelector("#tplBox");
  if (!box){ body.insertAdjacentHTML("afterbegin", `<h4>Šablony</h4><div class="tpl" id="tplBox"></div>`); box = body.querySelector("#tplBox"); }
  box.innerHTML = "";
  const all = { ...BUILTIN_TPL, ...templates };
  Object.keys(all).forEach(name => {
    const s = el("span"); const a = el("button", {}, esc(name)); a.onclick = () => applyTpl(all[name]); s.appendChild(a);
    if (templates[name]){ const x = el("button", { className:"x", title:"Smazat šablonu" }, "×"); x.onclick = () => { delete templates[name]; store.set("templates", templates); renderIndDialog(); }; s.appendChild(x); }
    box.appendChild(s);
  });
  const add = el("button", { className:"xbtn" }, "+ Uložit současné"); add.onclick = () => { const n = prompt("Název šablony:"); if (n && n.trim()){ templates[n.trim()] = inds.map(({ id, ...r }) => r); store.set("templates", templates); renderIndDialog(); } };
  box.appendChild(add);
};

// =====================================================================
// 9) SYNC – everything (except API keys) to a private GitHub Gist
// =====================================================================
const SYNC_KEYS = ["noteTold","trades","stSrc","stKey","evFrom","targets","posLimit","trShow","pushKey","pushOn","pushMacro","pushMkt","newsProxy","newsCs","notes","fboxOpen","calScope","scrOn","scrScope","sections","inds","portfolios","pfView","pfMeta","pfHist","toolDefaults","lockAll","alerts","compares","templates","layout","minis","magnet","ctype","scale"];
const isSynced = k => SYNC_KEYS.includes(k) || k.startsWith("draw:");
// Every synced key has its own time of last real change (syncStamps). Sync = read the Gist, keep the newer version of
// each key, write the result back – so opening the app on a phone can't overwrite newer lists from the computer.
let ghToken = store.get("ghtoken", ""), gistId = store.get("gistid", ""), pushTimer = null, lastPull = 0, syncStatus = "";
const baseStamp = store.get("syncStamp", 0); // from older versions: one time for everything
let keyStamps = store.get("syncStamps", null), legacyLocal = !keyStamps, syncReady = !ghToken, frozen = false, quietDirty = false, syncing = null;
keyStamps = keyStamps || {};
const origSet = store.set;
const saveStamps = () => origSet("syncStamps", keyStamps);
// Written by the app itself (daily portfolio value, open/closed card sections): synced, but they never start a sync
const QUIET = ["noteTold", "pfHist", "pfMeta", "fboxOpen"];
store.set = (k, v) => {
  if (frozen) return; // newer data was just written, the page is reloading
  if (!isSynced(k)) return origSet(k, v);
  if (localStorage.getItem(k) === JSON.stringify(v)) return; // nothing changed
  origSet(k, v);
  if (!ghToken) return;
  keyStamps[k] = Date.now(); saveStamps();
  if (QUIET.includes(k)){ quietDirty = true; return; }
  clearTimeout(pushTimer); pushTimer = setTimeout(() => { pushTimer = null; push(); }, 4000);
};
const gh = (path, opt = {}) => fetch("https://api.github.com" + path, { signal: AbortSignal.timeout ? AbortSignal.timeout(25000) : undefined, ...opt, headers:{ Authorization:"Bearer " + ghToken, Accept:"application/vnd.github+json", "Content-Type":"application/json" } });
const localKeys = () => { const a = []; for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (isSynced(k)) a.push(k); } return a; };
const localTime = k => keyStamps[k] != null ? keyStamps[k] : baseStamp;
const pack = (data, stamps) => ({ app:"muj-graf", v:2, updatedAt: Date.now(), stamps, data });
function snapshot(){ const data = {}, st = {}; localKeys().forEach(k => { data[k] = store.get(k, null); st[k] = localTime(k); }); return pack(data, st); }
const snapFile = () => { const s = snapshot(); ["pushKey", "stKey", "stSrc"].forEach(k => { delete s.data[k]; delete s.stamps[k]; }); return s; }; // a file on the disk carries no keys
const gistBody = snap => ({ description:"Charts – synchronizace", files:{ "muj-graf.json":{ content: JSON.stringify(snap) } } });
const ghErr = e => { const m = String(e && e.message || e); return m === "401" ? "GitHub token vypršel nebo neplatí, vytvoř a vlož nový" : m === "404" ? "token nemá povolené „gist“, vytvoř nový" : m === "403" || m === "429" ? "GitHub teď omezil přístup, zkusí se to znovu" : /^5\d\d$/.test(m) ? "GitHub má výpadek, zkusí se to znovu" : /fetch|network|load failed|abort|timed? ?out/i.test(m) ? "bez připojení, zkusí se to znovu" : m; };
async function findGist(){
  const r = await gh("/gists?per_page=100"); if (!r.ok) throw new Error(r.status);
  const g = (await r.json()).find(x => x.files && x.files["muj-graf.json"]); return g ? g.id : "";
}
// Portfolio history: days known only to the other device are kept
function joinHist(win, lose){
  const out = {}; for (const n in win){ const days = new Set(win[n].map(x => x.d)); out[n] = [...win[n], ...((lose && lose[n]) || []).filter(x => !days.has(x.d))].sort((a, b) => a.d < b.d ? -1 : 1); } return out;
}
// First sync after the upgrade: old times are unreliable (each start counted as a change), so join instead of choosing
function joinOld(k, win, lose){
  if (k === "sections" && Array.isArray(win) && Array.isArray(lose)){
    const out = JSON.parse(JSON.stringify(win)), have = new Set(out.flatMap(s => s.items));
    lose.forEach(s => { const miss = s.items.filter(x => !have.has(x)); miss.forEach(x => have.add(x)); const t = out.find(x => x.id === s.id); if (t) t.items.push(...miss); else out.push({ ...s, items: miss }); });
    return out;
  }
  if ((k === "alerts" || k.startsWith("draw:")) && Array.isArray(win) && Array.isArray(lose)){
    const out = win.slice(); lose.forEach(x => { if (!out.some(y => y.id === x.id || (k === "alerts" && x.drawingId && x.active && y.active && y.sym === x.sym && y.drawingId === x.drawingId))) out.push(x); });
    return out;
  }
  return win;
}
// Lists changed on both devices since the last sync: keep every addition and every removal from both sides
function mergeLists(base, win, lose){
  if (![base, win, lose].every(Array.isArray)) return win;
  const items = l => new Set(l.flatMap(s => s.items)), b = items(base), l = items(lose), out = JSON.parse(JSON.stringify(win)), have = items(out);
  out.forEach(s => s.items = s.items.filter(x => !b.has(x) || l.has(x)));
  lose.forEach(s => { const add = s.items.filter(x => !b.has(x) && !have.has(x)), t = out.find(x => x.id === s.id); if (t) t.items.push(...add); else if (add.length || !base.some(x => x.id === s.id)) out.push({ ...s, items: add }); });
  return out.filter(s => s.items.length || !base.some(x => x.id === s.id) || lose.some(x => x.id === s.id));
}
async function doSync(apply, again){
  if (!gistId){ gistId = await findGist(); if (gistId) origSet("gistid", gistId); }
  if (!gistId){
    const r = await gh("/gists", { method:"POST", body: JSON.stringify({ ...gistBody(snapshot()), public:false }) }); if (!r.ok) throw new Error(r.status);
    gistId = (await r.json()).id; origSet("gistid", gistId); localKeys().forEach(k => keyStamps[k] = localTime(k)); saveStamps(); legacyLocal = false; return;
  }
  const r = await gh("/gists/" + gistId, { cache:"no-store" });
  if (r.status === 404 && !again){ gistId = ""; origSet("gistid", ""); return doSync(apply, true); } // the Gist was deleted on GitHub → find it again or make a new one
  if (!r.ok) throw new Error(r.status);
  const f = (await r.json()).files["muj-graf.json"];
  const remote = f ? JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content) : { data:{}, stamps:{} };
  const rs = remote.stamps, legacy = !rs || legacyLocal, J = JSON.stringify, data = {}, st = {}, toLocal = {}; let needPush = !rs, newBase = null;
  quietDirty = false;
  for (const k of new Set([...localKeys(), ...Object.keys(remote.data).filter(isSynced)])){
    const L = localStorage.getItem(k) != null, R = k in remote.data, lv = store.get(k, null), rv = remote.data[k];
    const lt = L ? localTime(k) : -1, rt = R ? (rs ? rs[k] || 0 : remote.updatedAt || 0) : -1;
    let v = rt > lt ? rv : lv, t = Math.max(lt, rt);
    const sec = k === "sections", base = sec ? store.get("syncBase", null) : null;
    if (L && R && J(lv) !== J(rv)){
      const lose = rt > lt ? lv : rv, w = v;
      if (k === "pfHist") v = joinHist(w || {}, lose); else if (k === "noteTold") v = { ...lose, ...w }; 
      else if (sec && rs && legacyLocal) { v = rv; t = rt; } // a new device starts with the default lists: take yours, do not add the defaults back
      else if (sec && base) v = J(lv) === J(base) ? rv : J(rv) === J(base) ? lv : mergeLists(base, w, lose);
      else if (legacy) v = joinOld(k, w, lose);
      if (J(v) !== J(w) && !(sec && J(v) === J(rv))) t = Date.now();
    }
    data[k] = v; st[k] = t;
    if (!R || J(v) !== J(rv)) needPush = true;
    if (!L || J(v) !== J(lv)) toLocal[k] = v;
    if (apply || !(k in toLocal)) keyStamps[k] = t;
    if (sec && (apply || !(k in toLocal))) newBase = v;
  }
  if (needPush){ const p = await gh("/gists/" + gistId, { method:"PATCH", body: J(gistBody(pack(data, st))) }); if (!p.ok) throw new Error(p.status); }
  if (newBase) origSet("syncBase", newBase);
  saveStamps();
  if (!apply) return;
  legacyLocal = false;
  const ch = Object.keys(toLocal); if (!ch.length) return;
  ch.forEach(k => origSet(k, toLocal[k]));
  if (toLocal.pfHist) pfHist = toLocal.pfHist;
  if (toLocal.pfMeta) pfMeta = toLocal.pfMeta;
  if (ch.some(k => !QUIET.includes(k) && !/^push/.test(k))){ frozen = true; syncStatus = "Načteno z jiného zařízení"; location.reload(); }
}
async function runSync(apply){
  if (!ghToken || frozen) return;
  while (syncing) await syncing;
  syncing = doSync(apply).then(() => { if (!frozen) syncStatus = "Aktuální " + new Date().toLocaleTimeString("cs-CZ"); }, e => {
    syncStatus = "Chyba synchronizace (" + ghErr(e) + ")";
    // A dead token would fail silently for weeks: say it, once a day
    if (/^40[14]$/.test(e.message) && store.get("syncWarn", "") !== nyDate()){ origSet("syncWarn", nyDate()); toast("⚠️ Synchronizace nefunguje: " + esc(ghErr(e)) + ".<br><small>Klikni na ikonu synchronizace.</small>", 12000); }
  });
  await syncing; syncing = null; syncReady = true;
}
const push = () => runSync(false);
async function pull(manual){ if (!ghToken || (!manual && Date.now() - lastPull < 30000)) return; lastPull = Date.now(); await runSync(true); }
window.syncInfo = () => !ghToken ? "nenastaveno" : syncStatus || "připojeno";
document.addEventListener("visibilitychange", () => { if (!document.hidden) pull(); });
addEventListener("online", () => { if (/^Chyba/.test(syncStatus)) pull(true); });
if (ghToken) pull(true);
function openSync(){
  modal("Synchronizace mezi zařízeními", (b, re) => {
    b.innerHTML = `<p class="xnote">Seznamy, kresby, indikátory, portfolio, alerty a šablony se ukládají do <b>soukromého Gistu na tvém GitHubu</b>, takže je uvidíš na počítači i na mobilu. Klíč Twelve Data ani GitHub token se nesynchronizují.</p>
      <ol class="xnote" style="padding-left:18px">
        <li>Otevři <a href="https://github.com/settings/tokens/new?scopes=gist&description=Charts" target="_blank" rel="noopener">github.com → nový token</a> (už bude zaškrtnuté jen <b>gist</b>), nastav expiraci a klikni <b>Generate token</b>.</li>
        <li>Token zkopíruj a vlož sem. Totéž udělej na druhém zařízení (stejný token).</li>
      </ol>
      <div class="xrow"><input id="gt" type="password" placeholder="ghp_…" value="${esc(ghToken)}" style="flex:1;min-width:0" autocomplete="off"><button class="primary" id="gs">Uložit a synchronizovat</button></div>
      ${ghToken ? `<div class="xrow"><button class="xbtn" id="gn">Synchronizovat teď</button><button class="xbtn danger" id="go">Odpojit</button><span class="xnote">${esc(syncStatus || (gistId ? "Připojeno" : ""))}</span></div>` : ""}
      <p class="xnote">Ukládá se automaticky pár sekund po každé změně a při přepnutí do jiné aplikace. Když na obou zařízeních změníš totéž (třeba stejný seznam), vyhraje novější změna; ostatní se spojí. Token je uložený jen v tomto zařízení.</p>
      <h4 style="margin:16px 0 6px">Zálohy</h4>
      <div class="xrow"><button class="xbtn" id="bkDown">⬇ Stáhnout zálohu do souboru</button><button class="xbtn" id="bkUp">⬆ Obnovit ze souboru</button>${ghToken && gistId ? `<button class="xbtn" id="bkHist">🕘 Obnovit starší verzi z GitHubu</button>` : ""}<input type="file" id="bkFile" accept=".json,application/json" hidden></div>
      <div id="bkList"></div>
      <p class="xnote">Záloha obsahuje seznamy, kresby, indikátory, portfolia, poznámky a nastavení (bez klíčů a tokenů). GitHub si pamatuje každou uloženou verzi, takže se můžeš vrátit i o několik dní zpět.</p>`;
    b.querySelector("#bkDown").onclick = () => {
      const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(snapFile(), null, 1)], { type:"application/json" })), download: "charts-zaloha-" + new Date().toISOString().slice(0, 10) + ".json" });
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    };
    b.querySelector("#bkUp").onclick = () => b.querySelector("#bkFile").click();
    b.querySelector("#bkFile").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { const s = JSON.parse(await f.text()); if (!s || !s.data) throw 0; await restoreSnap(s.data, "soubor " + f.name); }
      catch { toast("Soubor není záloha z Charts.", 4000); }
    };
    const bh = b.querySelector("#bkHist"); if (bh) bh.onclick = async () => {
      const box = b.querySelector("#bkList"); box.innerHTML = `<p class="xnote">Načítám historii…</p>`;
      try {
        const r = await gh(`/gists/${gistId}/commits?per_page=60`); if (!r.ok) throw new Error(r.status);
        const list = await r.json();
        box.innerHTML = `<div style="max-height:240px;overflow:auto"><table class="xt"><tbody>${list.map((c, i) => `<tr class="click" data-v="${esc(c.version)}"><td>${new Date(c.committed_at).toLocaleString("cs-CZ", { weekday:"short", day:"numeric", month:"numeric", hour:"2-digit", minute:"2-digit" })}${i === 0 ? " <small style='color:var(--muted)'>(aktuální)</small>" : ""}</td><td style="color:var(--muted)">${c.change_status ? "+" + c.change_status.additions + " / −" + c.change_status.deletions + " řádků" : ""}</td><td><span class="xbtn" style="padding:2px 8px">Obnovit</span></td></tr>`).join("")}</tbody></table></div>`;
        box.querySelectorAll("tr[data-v]").forEach(tr => tr.onclick = async () => {
          const g = await (await gh(`/gists/${gistId}/${tr.dataset.v}`)).json(), f = g.files && g.files["muj-graf.json"]; if (!f) return toast("Tahle verze neobsahuje data.");
          const content = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
          await restoreSnap(JSON.parse(content).data, "verze z " + tr.cells[0].textContent);
        });
      } catch (e) { box.innerHTML = `<p class="xnote">Historii se nepodařilo načíst (${esc(ghErr(e))}).</p>`; }
    };
    b.querySelector("#gs").onclick = async () => { ghToken = b.querySelector("#gt").value.trim(); origSet("ghtoken", ghToken); if (!ghToken) return re();
      syncStatus = "Připojuji…"; re();
      try { const r = await gh("/user"); if (!r.ok) throw new Error(r.status); await pull(true); if (!syncStatus.startsWith("Chyba")) syncStatus = syncStatus || "Připojeno"; }
      catch (e) { syncStatus = "Chyba: " + ghErr(e); } re(); };
    const n = b.querySelector("#gn"); if (n) n.onclick = async () => { syncStatus = "Synchronizuji…"; re(); await pull(true); re(); };
    const o = b.querySelector("#go"); if (o) o.onclick = () => { ghToken = ""; gistId = ""; origSet("ghtoken", ""); origSet("gistid", ""); syncStatus = ""; re(); };
  });
}
// Restore a backup (file or older Gist version): replaces synced data, becomes the newest version, reload
async function restoreSnap(data, what){
  if (!confirm(`Obnovit zálohu (${what})?\n\nAktuální seznamy, kresby, portfolia a nastavení v tomto zařízení se nahradí.`)) return;
  const now = Date.now();
  localKeys().forEach(k => { if (k.startsWith("draw:") && !(k in data)){ origSet(k, []); keyStamps[k] = now; } });
  Object.entries(data).forEach(([k, v]) => { if (isSynced(k)){ origSet(k, v); keyStamps[k] = now; } });
  saveStamps(); legacyLocal = false;
  if (ghToken) await push();
  location.reload();
}
// The same app in two windows shares one storage: take over the other window's changes, never write old lists over them
let staleTab = false;
window.addEventListener("storage", e => {
  if (!e.key || !isSynced(e.key) || QUIET.includes(e.key) || /^push/.test(e.key)) return;
  if (e.key === "syncStamps") return;
  if (e.key === "sections"){ const s = store.get("sections", null); if (s){ sections = s; list = allItems(); renderList(); loadQuotes(); } }
  else if (e.key === "alerts"){ alerts = store.get("alerts", []); drawVer++; }
  else if (document.hidden) staleTab = true;
});
document.addEventListener("visibilitychange", () => { if (!document.hidden && staleTab && !document.querySelector("dialog[open]")){ frozen = true; location.reload(); } });
// Don't lose the last change when the app goes to the background (phone)
document.addEventListener("visibilitychange", () => { if (document.hidden && (pushTimer || quietDirty)){ clearTimeout(pushTimer); pushTimer = null; push(); } });
const syncBtn = topBtn("sync", "", "Synchronizace mezi zařízeními", openSync);
syncBtn.style.position = "relative";
const syncDot = el("i", {}); syncDot.style.cssText = "position:absolute;right:3px;top:3px;width:6px;height:6px;border-radius:50%;";
syncBtn.appendChild(syncDot);
setInterval(() => {
  const err = syncStatus.startsWith("Chyba");
  syncDot.style.background = !ghToken ? "transparent" : err ? DN : UP;
  syncBtn.title = "Synchronizace mezi zařízeními" + (ghToken ? " – " + (syncStatus || "připojeno") : " – nenastaveno");
}, 3000);
// Also from the settings dialog
$("setDlg").querySelector(".body").insertAdjacentHTML("beforeend", `<h4 style="margin-top:16px">Synchronizace</h4><p style="margin:0"><button class="xbtn" id="openSync">Nastavit synchronizaci mezi zařízeními</button></p>`);
$("openSync").onclick = () => { $("setDlg").close(); openSync(); };

// =====================================================================
// 10) DRAWING SETTINGS – Styl / Text / Souřadnice / Viditelnost, default style per tool
// =====================================================================
const FILL_TYPES = ["rect","rrect","parallel","regression","flattb","disjoint","pitchfork","schiff","mschiff","insidepf","circle","ellipse","triangle","sector","hs","tripattern","xabcd","cypher","gannbox","gannsqfixed","gannsquare","timecycles"];
const EXT_TYPES = ["trend","infoline","rect"];
let toolDefaults = store.get("toolDefaults", {});
// New drawings start with the default style saved for that tool
const origFinish = finishPending;
finishPending = function(){ if (pending && toolDefaults[pending.type]){ const t = toolDefaults[pending.type]; pending.color = t.color || pending.color; pending.style = JSON.parse(JSON.stringify(t.style || {})); } origFinish(); };
css.textContent += `
  .dtabs { display:flex; gap:18px; border-bottom:1px solid var(--line); margin:-4px 0 14px; }
  .dtabs button { background:none; border:0; color:var(--muted); font:inherit; font-size:14px; font-weight:600; padding:8px 0; cursor:pointer; border-bottom:2px solid transparent; }
  .dtabs button.on { color:var(--text); border-bottom-color:var(--text); }
  .dgrid { display:grid; grid-template-columns:120px 1fr; gap:12px 12px; align-items:center; }
  .dgrid label.chk { display:flex; align-items:center; gap:8px; }
  .dgrid .inl { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
  .dgrid input[type=color] { width:38px; height:32px; padding:2px; border-radius:6px; }
  .dgrid select, .dgrid input[type=number], .dgrid input[type=date], .dgrid input[type=datetime-local] { font-size:14px; padding:6px 8px; }
  .dgrid textarea { width:100%; min-height:70px; background:var(--bg); border:1px solid var(--line); color:var(--text); border-radius:6px; padding:8px; font:inherit; resize:vertical; }
  .dfoot { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-top:18px; padding-top:12px; border-top:1px solid var(--line); }
  .dfoot select { max-width:100%; min-width:0; flex:1 1 180px; }
  @media (max-width:760px){ .dgrid { grid-template-columns:96px 1fr; } .dtabs { gap:12px; overflow-x:auto; } }
  .dvis { display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; }
`;
const DASH_OPTS = [["solid","━━ plná"],["dash","╍╍ čárkovaná"],["dot","┈┈ tečkovaná"],["ldash","— — dlouhé čárky"]];
function openDrawSettings(id){
  const d = drawings.find(x => x.id === id); if (!d) return;
  const before = JSON.stringify(d); let tab = "style", ok = false;
  d.style = d.style || {};
  const st = d.style, upd = () => { drawVer++; updateSelBar(); };
  const intr = INTRADAY(interval);
  const m = modal(TOOL[d.type] ? TOOL[d.type].name : "Kresba", (b, re) => {
    const tabs = [["style","Styl"],["text","Text"],["coords","Souřadnice"],["vis","Viditelnost"]];
    b.innerHTML = `<div class="dtabs">${tabs.map(([k, l]) => `<button data-t="${k}" class="${k === tab ? "on" : ""}">${l}</button>`).join("")}</div><div id="dbody"></div>
      <div class="dfoot"><select id="dtpl" style="font-size:13px;padding:6px"><option value="">Šablona…</option><option value="save">Uložit jako výchozí pro „${esc(TOOL[d.type].name)}“</option>${toolDefaults[d.type] ? '<option value="apply">Použít výchozí</option><option value="clear">Zrušit výchozí</option>' : ""}<option value="reset">Obnovit původní vzhled</option></select>
      <span style="flex:1"></span><button class="xbtn" id="dcancel">Zrušit</button><button class="primary" id="dok">OK</button></div>`;
    b.querySelectorAll("[data-t]").forEach(x => x.onclick = () => { tab = x.dataset.t; re(); });
    const body = b.querySelector("#dbody");
    if (tab === "style"){
      body.innerHTML = `<div class="dgrid">
        <span>Čára</span><div class="inl"><input type="color" id="sc" value="${d.color}"><select id="sw">${[1,1.4,2,3,4].map(w => `<option value="${w}" ${(st.w || 1.4) == w ? "selected" : ""}>${w === 1.4 ? "1.5" : w} px</option>`).join("")}</select>
          <select id="sd">${DASH_OPTS.map(([v, l]) => `<option value="${v}" ${(st.dash || "solid") === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        ${EXT_TYPES.includes(d.type) ? `<span>Prodloužení</span><div><select id="se">${[["none","Neprodlužovat"],["left","Doleva"],["right","Doprava"],["both","Na obě strany"]].map(([v, l]) => `<option value="${v}" ${(st.ext || "none") === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>` : ""}
        ${d.type === "rect" ? `<label class="chk"><input type="checkbox" id="sb" ${st.border !== false ? "checked" : ""}>Ohraničení</label><div></div>
          <label class="chk"><input type="checkbox" id="sm" ${st.mid ? "checked" : ""}>Střední čára</label><div class="inl"><input type="color" id="smc" value="${st.midColor || d.color}"></div>` : ""}
        ${FILL_TYPES.includes(d.type) ? `<label class="chk"><input type="checkbox" id="sbg" ${st.bg !== false ? "checked" : ""}>Pozadí</label>
          <div class="inl"><input type="color" id="sbc" value="${st.bgColor || d.color}"><input type="range" id="sba" min="0" max="100" value="${Math.round((st.bgA != null ? st.bgA : 0.2) * 100)}" style="flex:1;min-width:120px"><span id="sbav">${Math.round((st.bgA != null ? st.bgA : 0.2) * 100)} %</span></div>` : ""}
      </div>`;
      const on = (id, ev, fn) => { const e = body.querySelector(id); if (e) e[ev] = fn; };
      on("#sc", "oninput", e => { d.color = e.target.value; upd(); });
      on("#sw", "onchange", e => { st.w = +e.target.value; upd(); });
      on("#sd", "onchange", e => { st.dash = e.target.value; upd(); });
      on("#se", "onchange", e => { st.ext = e.target.value; upd(); });
      on("#sb", "onchange", e => { st.border = e.target.checked; upd(); });
      on("#sm", "onchange", e => { st.mid = e.target.checked; upd(); });
      on("#smc", "oninput", e => { st.midColor = e.target.value; upd(); });
      on("#sbg", "onchange", e => { st.bg = e.target.checked; upd(); });
      on("#sbc", "oninput", e => { st.bgColor = e.target.value; if (st.bgA == null) st.bgA = 0.2; upd(); });
      on("#sba", "oninput", e => { st.bgA = e.target.value / 100; body.querySelector("#sbav").textContent = e.target.value + " %"; upd(); });
    } else if (tab === "text"){
      const isText = d.type === "text";
      body.innerHTML = `<div class="dgrid">
        <span>Text</span><textarea id="tt" placeholder="např. Silná podpora, Earnings gap…">${esc(isText ? d.text || "" : st.text || "")}</textarea>
        <span>Písmo</span><div class="inl"><input type="color" id="tc" value="${st.tc || d.color}"><select id="tf">${[10,11,12,13,14,16,18,20,24,28].map(s => `<option ${(st.fs || (isText ? 14 : 13)) == s ? "selected" : ""}>${s}</option>`).join("")}</select><label class="chk"><input type="checkbox" id="tb" ${st.bold ? "checked" : ""}>Tučně</label></div>
        ${isText ? "" : `<span>Umístění</span><div class="inl"><select id="tp"><option value="above" ${st.tpos !== "below" ? "selected" : ""}>Nad kresbou</option><option value="below" ${st.tpos === "below" ? "selected" : ""}>Pod kresbou</option></select>
          <select id="ta">${[["center","Na střed"],["left","Vlevo"],["right","Vpravo"]].map(([v, l]) => `<option value="${v}" ${(st.talign || "center") === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>`}
      </div>`;
      body.querySelector("#tt").oninput = e => { if (isText) d.text = e.target.value; else st.text = e.target.value; upd(); };
      body.querySelector("#tc").oninput = e => { st.tc = e.target.value; if (isText) d.color = e.target.value; upd(); };
      body.querySelector("#tf").onchange = e => { st.fs = +e.target.value; upd(); };
      body.querySelector("#tb").onchange = e => { st.bold = e.target.checked; upd(); };
      if (!isText){ body.querySelector("#tp").onchange = e => { st.tpos = e.target.value; upd(); }; body.querySelector("#ta").onchange = e => { st.talign = e.target.value; upd(); }; }
    } else if (tab === "coords"){
      const toLocal = t => { const dt = new Date(t * 1000); const z = n => String(n).padStart(2, "0");
        return intr ? `${dt.getFullYear()}-${z(dt.getMonth() + 1)}-${z(dt.getDate())}T${z(dt.getHours())}:${z(dt.getMinutes())}` : dt.toISOString().slice(0, 10); };
      body.innerHTML = `<div class="dgrid">${d.pts.map((p, k) => `<span>Bod ${k + 1}</span><div class="inl">
          <input type="number" step="any" data-pp="${k}" value="${+p.p.toFixed(4)}" style="width:130px" title="Cena">
          <input type="${intr ? "datetime-local" : "date"}" data-pt="${k}" value="${toLocal(p.t)}" title="Datum"></div>`).join("")}</div>
        <p class="xnote">Cenu a datum každého bodu můžeš zadat přesně.${TOOL[d.type].n === 0 ? " (U kresby štětcem se posouvá celá kresba.)" : ""}</p>`;
      body.querySelectorAll("[data-pp]").forEach(x => x.onchange = () => { const v = parseFloat(x.value); if (isFinite(v)){ if (TOOL[d.type].n === 0){ const dp = v - d.pts[+x.dataset.pp].p; d.pts.forEach(p => p.p += dp); } else d.pts[+x.dataset.pp].p = v; upd(); } });
      body.querySelectorAll("[data-pt]").forEach(x => x.onchange = () => { const t = intr ? Date.parse(x.value) / 1000 : Date.parse(x.value + "T00:00:00Z") / 1000; if (isFinite(t)){ d.pts[+x.dataset.pt].t = t; upd(); } });
    } else {
      d.vis = d.vis || {};
      body.innerHTML = `<p class="xnote" style="margin-top:0">Na kterých časových rámcích se má kresba zobrazovat:</p>
        <div class="dvis">${TF.map(([v, l]) => `<label class="chk" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-v="${v}" ${d.vis[v] !== false ? "checked" : ""}>${l}</label>`).join("")}</div>
        <div class="xrow" style="margin-top:12px"><button class="xbtn" id="vall">Všechny</button><button class="xbtn" id="vcur">Jen ${(TF.find(t => t[0] === interval) || [,""])[1]}</button><button class="xbtn" id="vhi">Jen D, W, M</button></div>`;
      body.querySelectorAll("[data-v]").forEach(x => x.onchange = () => { d.vis[x.dataset.v] = x.checked; upd(); });
      const setAll = f => { TF.forEach(([v]) => d.vis[v] = f(v)); upd(); re(); };
      body.querySelector("#vall").onclick = () => setAll(() => true);
      body.querySelector("#vcur").onclick = () => setAll(v => v === interval);
      body.querySelector("#vhi").onclick = () => setAll(v => !INTRADAY(v));
    }
    b.querySelector("#dtpl").onchange = e => {
      const v = e.target.value; e.target.value = "";
      if (v === "save"){ toolDefaults[d.type] = { color: d.color, style: JSON.parse(JSON.stringify(st)) }; delete toolDefaults[d.type].style.text; store.set("toolDefaults", toolDefaults); toast(`Výchozí vzhled pro „${esc(TOOL[d.type].name)}“ uložen.`, 3000); re(); }
      if (v === "apply" && toolDefaults[d.type]){ d.color = toolDefaults[d.type].color; d.style = Object.assign(JSON.parse(JSON.stringify(toolDefaults[d.type].style || {})), st.text ? { text: st.text } : {}); upd(); m.d.close(); openDrawSettings(id); }
      if (v === "clear"){ delete toolDefaults[d.type]; store.set("toolDefaults", toolDefaults); re(); }
      if (v === "reset"){ d.color = TOOL[d.type].color; d.style = st.text ? { text: st.text } : {}; upd(); m.d.close(); openDrawSettings(id); }
    };
    b.querySelector("#dcancel").onclick = () => m.d.close();
    b.querySelector("#dok").onclick = () => { ok = true; m.d.close(); };
  });
  m.d.addEventListener("close", () => {
    const i = drawings.findIndex(x => x.id === id);
    if (!ok && i >= 0){ drawings[i] = JSON.parse(before); drawVer++; updateSelBar(); return; }
    if (i >= 0 && JSON.stringify(drawings[i]) !== before) saveDrawings();
  });
}
// 🔒 lock / unlock the selected drawing (locked = can't be moved or resized)
const lockBtn = el("button", { className:"btn", title:"Zamknout / odemknout kresbu" });
$("selBar").insertBefore(lockBtn, $("selDel"));
lockBtn.onclick = () => {
  const d = drawings.find(x => x.id === selected); if (!d) return;
  // "Lock all drawings" is on: this button turns it off, otherwise the drawing still can't be edited
  if (lockAll){ lockAll = false; store.set("lockAll", false); d.locked = false; saveDrawings(); renderLeftBar(); updateSelBar(); toast("🔓 Všechny kresby odemčené.", 2500); return; }
  d.locked = !d.locked; saveDrawings(); updateSelBar(); toast(d.locked ? "🔒 Kresba zamčená – nejde posunout." : "🔓 Kresba odemčená.", 2500);
};
const origUpd2 = updateSelBar;
updateSelBar = function(){ origUpd2(); const d = drawings.find(x => x.id === selected); if (d){ const L = d.locked || lockAll; lockBtn.textContent = L ? "🔒" : "🔓"; lockBtn.classList.toggle("on", L);
  lockBtn.title = lockAll ? "Všechny kresby jsou zamčené – klikni pro odemčení" : "Zamknout / odemknout kresbu"; } };
const origMDraw = $("mDraw").onclick;
$("mDraw").onclick = () => { origMDraw(); const g = [...document.querySelectorAll("#sheet .grid")].pop();
  if (g) chip(g, glyph(lockAll ? "lock" : "unlock") + `<small>${lockAll ? "Odemknout kresby" : "Zamknout kresby"}</small>`, lockAll, () => { lockAll = !lockAll; store.set("lockAll", lockAll); drawVer++; renderLeftBar(); closeSheet(); }); };

// ⚙ in the selected-drawing bar + double-click on a drawing
const gear = el("button", { className:"btn", title:"Nastavení kresby (dvojklik na kresbu)" }, "⚙");
$("selBar").insertBefore(gear, $("selDel"));
gear.onclick = () => { if (selected != null) openDrawSettings(selected); };
svgEl.addEventListener("dblclick", e => { const id = e.target.dataset && e.target.dataset.id; if (tool !== "cursor" || !id || id === "quick") return; const d = drawings.find(x => String(x.id) === id); if (d){ selectDrawing(d.id); openDrawSettings(d.id); } });

// =====================================================================
// 11) RESIZABLE PANELS – drag the divider above the stock details and the left edge of the right panel
// =====================================================================
(() => {
  const root = document.documentElement;
  let curH = store.get("infoH", 230), curW = store.get("asideW", 340);
  root.style.setProperty("--infoH", curH + "px"); root.style.setProperty("--asideW", curW + "px");
  function drag(handle, move, end){
    handle.addEventListener("pointerdown", e => {
      e.preventDefault(); handle.setPointerCapture(e.pointerId); handle.classList.add("on");
      const mv = ev => move(ev), up = () => { handle.classList.remove("on"); handle.removeEventListener("pointermove", mv); handle.removeEventListener("pointerup", up); handle.removeEventListener("pointercancel", up); end(); };
      handle.addEventListener("pointermove", mv); handle.addEventListener("pointerup", up); handle.addEventListener("pointercancel", up);
    });
  }
  const aside = document.querySelector("aside");
  drag($("infoDrag"), e => { const bottom = $("info").getBoundingClientRect().bottom, max = aside.getBoundingClientRect().height - 170;
    curH = Math.round(Math.max(50, Math.min(max, bottom - e.clientY - 3))); root.style.setProperty("--infoH", curH + "px"); }, () => store.set("infoH", curH));
  drag($("asideDrag"), e => { curW = Math.round(Math.max(250, Math.min(innerWidth * 0.55, innerWidth - 8 - e.clientX))); root.style.setProperty("--asideW", curW + "px"); }, () => store.set("asideW", curW));
  $("infoDrag").ondblclick = () => { curH = 230; root.style.setProperty("--infoH", "230px"); store.set("infoH", 230); };
  $("asideDrag").ondblclick = () => { curW = 340; root.style.setProperty("--asideW", "340px"); store.set("asideW", 340); };
})();

// =====================================================================
// 12) FUNDAMENTALS & DIVIDENDS – from TradingView's scanner (free, no API credits)
// =====================================================================
const FCOLS = ["price_earnings_ttm","non_gaap_price_to_earnings_per_share_forecast_next_fy","earnings_per_share_forecast_next_fy","market_cap_basic","earnings_per_share_diluted_ttm","total_revenue_ttm","total_revenue_yoy_growth_ttm",
  "gross_margin_ttm","operating_margin_ttm","net_margin_ttm","return_on_equity_fq","debt_to_equity_fq","beta_1_year",
  "price_52_week_high","price_52_week_low","price_target_average","Recommend.All","country","sector","currency","close","change",
  "dividends_yield_current","dividend_payout_ratio_ttm","dps_common_stock_prim_issue_fy","ex_dividend_date_upcoming","ex_dividend_date_recent",
  "dividend_payment_date_upcoming","dividend_amount_upcoming","dividend_amount_recent",
  "RSI","SMA50","SMA200","Volatility.D","Perf.W","Perf.1M","Perf.YTD","earnings_release_next_date"];
let fund = store.get("fundCache", {}), fundAt = store.get("fundAt", 0), fundBusy = false;
async function loadFund(force){
  const syms = [...new Set([...allItems(), ...heldSyms()])].filter(s => s.includes(":"));
  const missing = syms.filter(s => !fund[s] || !(FCOLS[1] in fund[s]));
  if (fundBusy || (!force && !missing.length && Date.now() - fundAt < 15 * 60e3)) return;
  fundBusy = true;
  try {
    const r = await fetch("https://scanner.tradingview.com/global/scan", { method:"POST", body: JSON.stringify({ symbols:{ tickers: syms }, columns: FCOLS }) });
    const j = await r.json();
    (j.data || []).forEach(x => { const o = {}; FCOLS.forEach((c, i) => o[c] = x.d[i]); fund[x.s] = o; });
    fundAt = Date.now(); store.set("fundCache", fund); store.set("fundAt", fundAt);
    renderInfo(); checkEventAlerts();
  } catch {} finally { fundBusy = false; }
}
HOOKS.afterQuotes.push(() => loadFund());
const bigNum = v => v == null ? "–" : Math.abs(v) >= 1e12 ? fmt(v / 1e12) + " bil." : Math.abs(v) >= 1e9 ? fmt(v / 1e9) + " mld." : Math.abs(v) >= 1e6 ? fmt(v / 1e6) + " mil." : fmt(v);
const pct = (v, d = 1) => v == null ? "–" : fmt(v, d) + " %";
const recTxt = v => v == null ? "–" : v > 0.5 ? "Silný nákup" : v > 0.1 ? "Nákup" : v >= -0.1 ? "Neutrální" : v >= -0.5 ? "Prodej" : "Silný prodej";
const recCls = v => v == null ? "" : v > 0.1 ? "up" : v < -0.1 ? "dn" : "";
const dshort = ts => ts ? new Date(ts * 1000).toLocaleDateString("cs-CZ", { day:"numeric", month:"numeric", year:"numeric" }) : "–";
const divYear = r => { const f = fund[r.sym]; const fx = toCZK(r.cur); return f && f.dps_common_stock_prim_issue_fy && fx ? r.qty * f.dps_common_stock_prim_issue_fy * fx : 0; };
css.textContent += `
  @media (max-width:1600px){ .xlbl { display:none; } }
  .fgrid { display:grid; grid-template-columns:1fr auto; gap:3px 10px; font-size:12px; font-variant-numeric:tabular-nums; }
  .fgrid span:nth-child(odd) { color:var(--muted); }
  .fgrid span:nth-child(even) { text-align:right; }
  details.fbox { margin-top:8px; background:var(--bg); border:1px solid var(--line); border-radius:6px; padding:6px 9px; }
  details.fbox summary { cursor:pointer; font-size:12px; font-weight:600; color:var(--text); list-style:none; }
  details.fbox summary::after { content:"▾"; float:right; color:var(--muted); }
  details.fbox[open] summary { margin-bottom:6px; }
  .rng { position:relative; height:4px; background:#2c3242; border-radius:2px; margin:6px 0 2px; }
  .rng i { position:absolute; top:-3px; width:2px; height:10px; background:var(--text); }
  .donut { display:flex; gap:14px; align-items:center; flex-wrap:wrap; }
  .donut ul { list-style:none; padding:0; margin:0; font-size:12px; flex:1; min-width:150px; }
  .donut li { display:flex; gap:6px; align-items:center; padding:2px 0; }
  .donut li i { width:10px; height:10px; border-radius:2px; flex-shrink:0; }
  .donut li b { margin-left:auto; font-weight:500; font-variant-numeric:tabular-nums; }
  .agrid { display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:14px; }
  .chips { display:flex; flex-wrap:wrap; gap:6px; margin:6px 0 10px; }
  .chips button { background:var(--bg); border:1px solid var(--line); color:var(--text); border-radius:999px; padding:5px 11px; cursor:pointer; font:inherit; font-size:12px; }
  .chips button.on { border-color:var(--accent); color:var(--accent); background:#3d7bfd1a; }
  #rpBar { position:absolute; left:50%; bottom:46px; transform:translateX(-50%); z-index:7; display:none; gap:6px; align-items:center; background:var(--panel); border:1px solid var(--line); border-radius:8px; padding:5px 8px; box-shadow:0 6px 20px #000a; }
  #rpBar.show { display:flex; }
  #rpBar button { background:var(--bg); border:1px solid var(--line); color:var(--text); border-radius:5px; padding:4px 9px; cursor:pointer; font:inherit; font-size:13px; }
  #rpBar select { padding:3px 5px; font-size:12px; }
  #rpBar .d { color:var(--muted); font-size:12px; font-variant-numeric:tabular-nums; min-width:80px; text-align:center; }
`;
const openState = store.get("fboxOpen", { f: true, d: true });
HOOKS.infoExtra.push(q => {
  const f = fund[current]; if (!f) return "";
  const price = f.close != null ? f.close : q && q.close;
  const lo = f.price_52_week_low, hi = f.price_52_week_high, pos = lo != null && hi > lo && price != null ? Math.max(0, Math.min(100, (price - lo) / (hi - lo) * 100)) : null;
  const up = f.price_target_average && price ? (f.price_target_average / price - 1) * 100 : null;
  let s = `<details class="fbox" data-fb="f" ${openState.f ? "open" : ""}><summary>Fundamenty</summary><div class="fgrid">
    <span>Tržní kapitalizace</span><span>${bigNum(f.market_cap_basic)} ${esc(f.currency || "")}</span>
    <span>P/E (TTM)</span><span>${f.price_earnings_ttm != null ? fmt(f.price_earnings_ttm, 1) : "–"}</span>
    <span>Forward P/E</span><span>${f.non_gaap_price_to_earnings_per_share_forecast_next_fy != null ? fmt(f.non_gaap_price_to_earnings_per_share_forecast_next_fy, 1) : "–"}</span>
    <span>EPS (TTM)</span><span>${f.earnings_per_share_diluted_ttm != null ? fmt(f.earnings_per_share_diluted_ttm) : "–"}</span>
    <span>Tržby (TTM)</span><span>${bigNum(f.total_revenue_ttm)} <small class="${cls(f.total_revenue_yoy_growth_ttm)}">${f.total_revenue_yoy_growth_ttm != null ? sign(f.total_revenue_yoy_growth_ttm) + " %" : ""}</small></span>
    <span>Marže hrubá / provozní / čistá</span><span>${pct(f.gross_margin_ttm, 0)} / ${pct(f.operating_margin_ttm, 0)} / ${pct(f.net_margin_ttm, 0)}</span>
    <span>ROE</span><span>${pct(f.return_on_equity_fq)}</span>
    <span>Dluh / vlastní kapitál</span><span>${f.debt_to_equity_fq != null ? fmt(f.debt_to_equity_fq) : "–"}</span>
    <span>Beta (1 rok)</span><span>${f.beta_1_year != null ? fmt(f.beta_1_year) : "–"}</span>
    <span>Analytici</span><span class="${recCls(f["Recommend.All"])}">${recTxt(f["Recommend.All"])}</span>
    <span>Cílová cena (průměr)</span><span>${f.price_target_average ? fmt(f.price_target_average) + ` <small class="${cls(up)}">(${sign(up)} %)</small>` : "–"}</span>
  </div>${pos != null ? `<div style="font-size:12px;color:var(--muted);margin-top:6px">52 týdnů: ${fmt(lo)} – ${fmt(hi)}</div><div class="rng"><i style="left:${pos}%"></i></div>` : ""}</details>`;
  if (f.dividends_yield_current || f.dividend_amount_upcoming || f.dps_common_stock_prim_issue_fy){
    const per = pfNames().map(n => ({ n, ps: posOf(current, [n]) })).filter(x => x.ps);
    const amt = f.dividend_amount_upcoming || f.dividend_amount_recent, fx = toCZK(f.currency || (q && q.currency) || "USD");
    s += `<details class="fbox" data-fb="d" ${openState.d ? "open" : ""}><summary>Dividendy</summary><div class="fgrid">
      <span>Dividendový výnos</span><span>${pct(f.dividends_yield_current, 2)}</span>
      <span>Payout ratio (TTM)</span><span>${pct(f.dividend_payout_ratio_ttm)}</span>
      <span>Dividenda za rok (FY)</span><span>${f.dps_common_stock_prim_issue_fy != null ? fmt(f.dps_common_stock_prim_issue_fy, 3) : "–"}</span>
      <span>Příští dividenda</span><span>${f.dividend_amount_upcoming != null ? fmt(f.dividend_amount_upcoming, 3) : "–"}</span>
      <span>Příští ex-dividend datum</span><span>${dshort(f.ex_dividend_date_upcoming)}</span>
      <span>Příští výplata</span><span>${dshort(f.dividend_payment_date_upcoming)}</span>
      ${per.map(({ n, ps }) => `<span style="color:${pfColor(n)}">${esc(n)} dostane</span><span>${amt && fx ? czk(ps.qty * amt * fx) : "–"}${f.dps_common_stock_prim_issue_fy && fx ? ` · ${czk(ps.qty * f.dps_common_stock_prim_issue_fy * fx)}/rok` : ""}</span>`).join("")}
    </div></details>`;
  }
  return s;
});
document.addEventListener("toggle", e => { const d = e.target; if (d.matches && d.matches("details.fbox")){ openState[d.dataset.fb] = d.open; store.set("fboxOpen", openState); } }, true);

// =====================================================================
// 13) EVENTS CALENDAR – earnings, ex-dividend and payment dates; reminder a day before
// =====================================================================
function collectEvents(onlyHeld){
  const syms = onlyHeld ? heldSyms() : [...new Set([...allItems(), ...heldSyms()])];
  const ev = [], now = Date.now() / 1000 - 86400;
  for (const s of syms){
    const f = fund[s] || {}, q = quotes[s] || {}, held = heldQty(s) > 0;
    const er = q.earnings_release_next_date || f.earnings_release_next_date;
    if (er && er > now) ev.push({ t: er, s, kind:"earn", held });
    if (f.ex_dividend_date_upcoming > now) ev.push({ t: f.ex_dividend_date_upcoming, s, kind:"ex", held, amt: f.dividend_amount_upcoming, cur: f.currency });
    if (f.dividend_payment_date_upcoming > now) ev.push({ t: f.dividend_payment_date_upcoming, s, kind:"pay", held, amt: f.dividend_amount_upcoming, cur: f.currency });
  }
  return ev.sort((a, b) => a.t - b.t);
}
const EV_TXT = { earn:"📅 Výsledky", ex:"✂️ Ex-dividend (poslední den nákupu je den předtím)", pay:"💰 Výplata dividendy" };
// Dividend per portfolio in CZK: [{ n, v }] for every portfolio holding the stock
const divPerPf = (s, amt, cur, names = pfNames()) => { const fx = toCZK(cur || "USD"); if (!amt || !fx) return []; return names.map(n => ({ n, v: ((portfolios[n][s] || {}).qty || 0) * amt * fx })).filter(x => x.v > 0); };
const pfAmts = list => list.map(x => `<span style="color:${pfColor(x.n)}">${esc(x.n)}</span> <b>${czk(x.v)}</b>`).join(" · ");
function checkEventAlerts(){
  const told = store.get("evTold", {}), soon = Date.now() / 1000 + 36 * 3600; let ch = false;
  for (const e of collectEvents(true)){
    const k = e.s + e.kind + e.t; if (told[k] || e.t > soon) continue;
    told[k] = 1; ch = true;
    const per = e.kind === "earn" ? [] : divPerPf(e.s, e.amt, e.cur);
    notify(`${symOf(e.s)[1]}: ${EV_TXT[e.kind].split(" (")[0].replace(/^\S+ /, "")} ${dshort(e.t)}`, per.length ? per.map(x => `${x.n}: ${czk(x.v)}`).join(", ") : "Zítra / dnes");
  }
  if (ch) store.set("evTold", told);
}
function openCalendar(){
  let scope = store.get("calScope", "held"); if (scope !== "all" && scope !== "held" && !portfolios[scope]) scope = "held";
  modal("Kalendář událostí", (b, re) => {
    const names = scope === "all" || scope === "held" ? pfNames() : [scope];
    let ev = collectEvents(scope !== "all");
    if (names.length === 1) ev = ev.filter(e => ((portfolios[names[0]][e.s] || {}).qty || 0) > 0);
    b.innerHTML = `<div class="chips">${[["held", "Všechna portfolia"], ...pfNames().map(n => [n, n]), ["all", "Celý seznam"]].map(([v, l]) => `<button data-h="${esc(v)}" class="${scope === v ? "on" : ""}">${esc(l)}</button>`).join("")}</div>`;
    b.innerHTML += `<div id="macroBox"></div>`;
    // Dividends paid out in the next 30 days, per portfolio
    const sums = {}; ev.filter(e => e.kind === "pay" && e.t * 1000 - Date.now() < 30 * 864e5).forEach(e => divPerPf(e.s, e.amt, e.cur, names).forEach(x => sums[x.n] = (sums[x.n] || 0) + x.v));
    if (Object.keys(sums).length) b.innerHTML += `<div class="xsum">${Object.entries(sums).map(([n, v]) => `<div><small style="color:${pfColor(n)}">${esc(n)} – výplaty do 30 dní</small><b>${czk(v)}</b></div>`).join("")}</div>`;
    if (!ev.length) b.innerHTML += `<p class="xnote">Žádné nadcházející události${Object.keys(fund).length ? "" : " (data se načítají…)"}.</p>`;
    let lastWeek = "";
    const tbl = el("table", { className:"xt calT" }); let body = "";
    for (const e of ev){
      const d = new Date(e.t * 1000), wk = (() => { const m = new Date(d); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m.toLocaleDateString("cs-CZ", { day:"numeric", month:"numeric" }); })();
      if (wk !== lastWeek){ body += `<tr><td colspan="4" style="color:var(--muted);font-size:11px;text-transform:uppercase;padding-top:12px">Týden od ${wk}</td></tr>`; lastWeek = wk; }
      const days = dayDiff(e.t), per = e.kind === "earn" ? [] : divPerPf(e.s, e.amt, e.cur, names);
      body += `<tr class="click" data-s="${esc(e.s)}"><td><b>${esc(symOf(e.s)[1])}</b>${e.held ? " 💼" : ""}</td><td>${EV_TXT[e.kind].split(" (")[0]}</td>
        <td>${d.toLocaleDateString("cs-CZ", { weekday:"short", day:"numeric", month:"numeric" })} <small style="color:var(--muted)">${days < 0 ? "včera" : !days ? "dnes" : days === 1 ? "zítra" : "za " + days + " d"}</small></td>
        <td>${e.amt ? fmt(e.amt, 3) + " " + esc(e.cur || "") + " / akcie" : ""}${per.length ? `<br><small>${pfAmts(per)}</small>` : ""}</td></tr>`;
    }
    if (body){ tbl.innerHTML = `<thead><tr><th>Akcie</th><th>Událost</th><th>Kdy</th><th>Dividenda · podle portfolií</th></tr></thead><tbody>${body}</tbody>`; b.appendChild(tbl); }
    b.appendChild(el("p", { className:"xnote" }, "Den předem (u otevřené aplikace) přijde upozornění na výsledky, ex-dividend a výplatu u akcií, které držíš. Data z TradingView, Částky = kusy v daném portfoliu × dividenda na akcii, přepočteno na Kč."));
    macroBox(b.querySelector("#macroBox"));
    b.querySelectorAll("[data-h]").forEach(x => x.onclick = () => { scope = x.dataset.h; store.set("calScope", scope); re(); });
    b.querySelectorAll("tr.click").forEach(tr => tr.onclick = () => { document.querySelector("dialog[open]").close(); select(tr.dataset.s); });
  }, true);
}
topBtn("cal", "Kalendář", "Kalendář výsledků a dividend", openCalendar);
HOOKS.moreSheet.push(g => chip(g, svgI(SYMI.cal) + "<small>Kalendář</small>", false, () => { closeSheet(); openCalendar(); }));

// =====================================================================
// 14) SCREENER – quick filters over your lists (TradingView data, no credits)
// =====================================================================
const SCREENS = [
  ["rsiLo", "RSI < 30 (přeprodané)", f => f.RSI != null && f.RSI < 30],
  ["rsiHi", "RSI > 70 (překoupené)", f => f.RSI != null && f.RSI > 70],
  ["near200", "U SMA 200 (±3 %)", f => f.SMA200 && Math.abs(f.close / f.SMA200 - 1) <= 0.03],
  ["below200", "Pod SMA 200", f => f.SMA200 && f.close < f.SMA200],
  ["above200", "Nad SMA 200", f => f.SMA200 && f.close > f.SMA200],
  ["near52lo", "Blízko 52T minima (do 10 %)", f => f.price_52_week_low && f.close <= f.price_52_week_low * 1.10],
  ["near52hi", "Blízko 52T maxima (do 5 %)", f => f.price_52_week_high && f.close >= f.price_52_week_high * 0.95],
  ["vol", "Vysoká volatilita (denní > 4 %)", f => f["Volatility.D"] > 4],
  ["move", "Dnes ±3 % a víc", f => Math.abs(f.change || 0) >= 3],
  ["earn14", "Výsledky do 14 dní", (f, s) => { const t = (quotes[s] || {}).earnings_release_next_date || f.earnings_release_next_date; return t && t * 1000 - Date.now() < 14 * 864e5 && t * 1000 > Date.now() - 864e5; }],
  ["target", "Cílová cena o 20 %+ výš", f => f.price_target_average && f.price_target_average >= f.close * 1.2],
  ["div", "Dividenda nad 2 %", f => f.dividends_yield_current > 2],
];
function openScreener(){
  let on = new Set(store.get("scrOn", ["rsiLo"])), scope = store.get("scrScope", "all");
  modal("Screener", (b, re) => {
    const syms = scope === "held" ? heldSyms() : scope === "all" ? allItems() : (sections.find(x => x.id === scope) || { items: [] }).items;
    const act = SCREENS.filter(x => on.has(x[0]));
    const rows = syms.filter(s => fund[s] && act.every(x => x[2](fund[s], s)));
    b.innerHTML = `<div class="xrow"><span>Hledat v:</span><select id="scs">${[["all","celém seznamu"],["held","mých portfoliích"],...sections.map(x => [x.id, "sekci " + x.name])].map(([v, l]) => `<option value="${esc(v)}" ${v === scope ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></div>
      <div class="chips">${SCREENS.map(x => `<button data-k="${x[0]}" class="${on.has(x[0]) ? "on" : ""}">${esc(x[1])}</button>`).join("")}</div>
      <p class="xnote" style="margin:0 0 6px">${act.length ? `Splňuje všechny zvolené podmínky: <b>${rows.length}</b> z ${syms.length}` : "Vyber jednu nebo víc podmínek."}</p>
      <div style="overflow:auto"><table class="xt"><thead><tr><th>Akcie</th><th>Cena</th><th>Dnes</th><th>RSI</th><th>vs SMA200</th><th>52T pozice</th><th>Cíl analytiků</th><th>Výsledky</th></tr></thead><tbody>
      ${(act.length ? rows : []).map(s => { const f = fund[s], p52 = f.price_52_week_high > f.price_52_week_low ? (f.close - f.price_52_week_low) / (f.price_52_week_high - f.price_52_week_low) * 100 : null, er = (quotes[s] || {}).earnings_release_next_date || f.earnings_release_next_date;
        return `<tr class="click" data-s="${esc(s)}"><td><b>${esc(symOf(s)[1])}</b>${heldQty(s) > 0 ? " 💼" : ""}</td><td>${fmt(f.close)}</td><td class="${cls(f.change)}">${sign(f.change)} %</td>
          <td class="${f.RSI < 30 ? "up" : f.RSI > 70 ? "dn" : ""}">${f.RSI != null ? fmt(f.RSI, 0) : "–"}</td><td class="${cls(f.close - f.SMA200)}">${f.SMA200 ? sign((f.close / f.SMA200 - 1) * 100) + " %" : "–"}</td>
          <td>${p52 != null ? fmt(p52, 0) + " %" : "–"}</td><td class="${cls(f.price_target_average - f.close)}">${f.price_target_average ? sign((f.price_target_average / f.close - 1) * 100) + " %" : "–"}</td>
          <td>${er ? dshort(er) : "–"}</td></tr>`; }).join("")}
      </tbody></table></div>
      <p class="xnote">Data z TradingView (denní, zpožděná ~15 min), obnovují se každých 15 minut. 52T pozice: 0 % = na ročním minimu, 100 % = na maximu.</p>`;
    b.querySelector("#scs").onchange = e => { scope = e.target.value; store.set("scrScope", scope); re(); };
    b.querySelectorAll("[data-k]").forEach(x => x.onclick = () => { on.has(x.dataset.k) ? on.delete(x.dataset.k) : on.add(x.dataset.k); store.set("scrOn", [...on]); re(); });
    b.querySelectorAll("tr.click").forEach(tr => tr.onclick = () => { document.querySelector("dialog[open]").close(); select(tr.dataset.s); });
  }, true);
  loadFund();
}
topBtn("scr", "Screener", "Screener tvých seznamů", openScreener);
HOOKS.moreSheet.push(g => chip(g, svgI(SYMI.scr) + "<small>Screener</small>", false, () => { closeSheet(); openScreener(); }));

// =====================================================================
// 15) ALLOCATION – sector, country, currency, top positions + weighted beta / P/E
// =====================================================================
const DCOL = ["#3d7bfd","#26a69a","#e0b84a","#f06292","#9c7bff","#ff8a65","#4dd0e1","#aed581","#ba68c8","#90a4ae","#ffd54f","#7986cb"];
function donut(parts){
  const tot = parts.reduce((a, p) => a + p.v, 0) || 1; let a0 = -Math.PI / 2, s = "";
  parts.forEach((p, i) => { const a1 = a0 + p.v / tot * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0, r = 46, R = 70, c = DCOL[i % DCOL.length];
    const P = (rad, a) => `${80 + rad * Math.cos(a)},${80 + rad * Math.sin(a)}`;
    s += parts.length === 1 ? `<circle cx="80" cy="80" r="58" fill="none" stroke="${c}" stroke-width="24"/>` : `<path d="M${P(R, a0)} A${R},${R} 0 ${big} 1 ${P(R, a1)} L${P(r, a1)} A${r},${r} 0 ${big} 0 ${P(r, a0)} Z" fill="${c}"/>`; a0 = a1; });
  return `<div class="donut"><svg width="160" height="160" viewBox="0 0 160 160">${s}</svg><ul>${parts.map((p, i) => `<li><i style="background:${DCOL[i % DCOL.length]}"></i>${esc(p.k)}<b>${fmt(p.v / tot * 100, 1)} %</b></li>`).join("")}</ul></div>`;
}
const SECT = { "Electronic Technology":"Elektronika a čipy", "Technology Services":"Software a IT služby", "Retail Trade":"Maloobchod", "Finance":"Finance", "Health Technology":"Farmacie a zdrav. technika", "Health Services":"Zdravotní služby", "Consumer Non-Durables":"Spotřební zboží", "Consumer Durables":"Zboží dlouhodobé spotřeby", "Consumer Services":"Spotřebitelské služby", "Producer Manufacturing":"Průmyslová výroba", "Energy Minerals":"Energie (ropa, plyn)", "Non-Energy Minerals":"Těžba kovů a surovin", "Utilities":"Utility", "Communications":"Telekomunikace", "Transportation":"Doprava", "Process Industries":"Zpracovatelský průmysl", "Industrial Services":"Průmyslové služby", "Commercial Services":"Komerční služby", "Distribution Services":"Distribuce", "Miscellaneous":"Ostatní (ETF, fondy)", "Government":"Státní" };
function openAlloc(view){
  modal("Složení portfolia", (b, re) => {
    const names = pfNames(); if (view !== "Vše" && !portfolios[view]) view = "Vše";
    const sel = view === "Vše" ? names : [view];
    const rows = [...new Set(sel.flatMap(n => Object.keys(portfolios[n])))].map(s => posOf(s, sel)).filter(p => p && p.valueCZK);
    const tot = rows.reduce((a, r) => a + r.valueCZK, 0);
    const group = key => { const m = {}; rows.forEach(r => { const k = key(r) || "Neznámé"; m[k] = (m[k] || 0) + r.valueCZK; }); let arr = Object.entries(m).map(([k, v]) => ({ k, v })).sort((a, c) => c.v - a.v); if (arr.length > 9){ const rest = arr.slice(8).reduce((a, x) => a + x.v, 0); arr = arr.slice(0, 8).concat([{ k:"Ostatní", v:rest }]); } return arr; };
    const w = (field) => { let s = 0, ww = 0; rows.forEach(r => { const v = (fund[r.sym] || {})[field]; if (v != null && isFinite(v)){ s += v * r.valueCZK; ww += r.valueCZK; } }); return ww ? s / ww : null; };
    const cz = { "United States":"USA", "Taiwan":"Tchaj-wan", "Canada":"Kanada", "Netherlands":"Nizozemsko", "United Kingdom":"Velká Británie", "Brazil":"Brazílie", "China":"Čína", "Uruguay":"Uruguay", "Argentina":"Argentina", "Singapore":"Singapur", "Ireland":"Irsko", "Germany":"Německo", "Hong Kong":"Hongkong", "Luxembourg":"Lucembursko", "Sweden":"Švédsko", "Cayman Islands":"Kajmanské ostrovy" };
    b.innerHTML = `<div class="xrow">${["Vše", ...names].map(n => `<button class="xbtn" data-v="${esc(n)}" style="${n === view ? "border-color:var(--accent);color:var(--accent)" : ""}">${esc(n)}</button>`).join("")}</div>` +
      (rows.length ? `<div class="xsum"><div><small>Hodnota</small><b>${czk(tot)}</b></div><div><small>Vážená beta (1 rok)</small><b>${w("beta_1_year") != null ? fmt(w("beta_1_year")) : "–"}</b><small>1 = jako trh, víc = kolísavější</small></div>
        <div><small>Vážené P/E</small><b>${w("price_earnings_ttm") != null ? fmt(w("price_earnings_ttm"), 1) : "–"}</b></div><div><small>Dividendový výnos</small><b>${w("dividends_yield_current") != null ? pct(w("dividends_yield_current"), 2) : "–"}</b></div></div>
        <div class="agrid"><div><h4>Sektory</h4>${donut(group(r => { const x = (fund[r.sym] || {}).sector; return SECT[x] || x; }))}</div><div><h4>Země</h4>${donut(group(r => { const c = (fund[r.sym] || {}).country; return cz[c] || c; }))}</div>
        <div><h4>Měna</h4>${donut(group(r => r.cur))}</div><div><h4>Největší pozice</h4>${donut(group(r => symOf(r.sym)[1]))}</div></div>
        <p class="xnote">Podle aktuální hodnoty pozic v Kč. Sektory a země podle TradingView (u ADR jako TSM nebo ASML země sídla firmy).</p>` : `<p class="xnote">${Object.keys(fund).length ? "V tomto portfoliu nejsou pozice s cenou." : "Načítám data…"}</p>`);
    b.querySelectorAll("[data-v]").forEach(x => x.onclick = () => { view = x.dataset.v; re(); });
  }, true);
  loadFund();
}
HOOKS.moreSheet.push(g => chip(g, svgI(SYMI.alloc) + "<small>Složení</small>", false, () => { closeSheet(); openAlloc(pfView); }));

// =====================================================================
// 16) SORTING SECTIONS – manual, today's change, name, or position size in a portfolio
// =====================================================================
HOOKS.sortItems = sec => {
  let mode = sec.sort;
  if (!mode && /portfolio/i.test(sec.name) && portfolios["Family"]) mode = "pf:Family"; // default asked for: Portfolio by Family position size
  if (!mode || mode === "manual") return null;
  const items = sec.items.slice(), val = s => { if (mode === "pf:*") { const p = posOf(s); return p ? p.valueCZK || 0 : -1; } const p = posOf(s, [mode.slice(3)]); return p ? p.valueCZK || 0 : -1; };
  if (mode === "chg") items.sort((a, c) => ((quotes[c] || {}).change ?? -999) - ((quotes[a] || {}).change ?? -999));
  else if (mode === "name") items.sort((a, c) => symOf(a)[1].localeCompare(symOf(c)[1]));
  else if (mode.startsWith("pf:")) items.sort((a, c) => val(c) - val(a));
  return items;
};
HOOKS.sectionMenu.push((p, sec) => {
  const cur = sec.sort || (/portfolio/i.test(sec.name) && portfolios["Family"] ? "pf:Family" : "manual");
  popLbl(p, "Řadit");
  [["manual","Ručně"],["chg","Podle dnešní změny"],["name","Abecedně"],["pf:*","Podle velikosti pozice (všechna portfolia)"], ...pfNames().map(n => ["pf:" + n, "Podle velikosti pozice – " + n])]
    .forEach(([v, l]) => popBtn(p, (cur === v ? "✓ " : "") + l, () => { sec.sort = v; save(); renderList(); }));
  popLbl(p, "");
});
renderList();

// =====================================================================
// 17) BAR REPLAY – replay the chart candle by candle from a chosen point
// =====================================================================
const rp = { on:false, picking:false, full:null, idx:0, timer:null, speed:1 };
// Another time frame ends the replay: its candles do not belong to the new chart
HOOKS.blockReload = () => { if ((rp.on || rp.picking) && rp.tf !== interval){ rpPause(); rp.on = rp.picking = false; rp.full = null; rpBar.classList.remove("show"); $("hintBar").classList.remove("show"); } return rp.on; };
const rpBar = el("div", { id:"rpBar" });
rpBar.innerHTML = `<button id="rpBack" title="O svíčku zpět">⏮</button><button id="rpPlay" title="Přehrát / pauza">▶</button><button id="rpStep" title="O svíčku dál">⏭</button>
  <select id="rpSpeed" title="Rychlost">${[1,2,5,10].map(s => `<option value="${s}">${s}×</option>`).join("")}</select><span class="d" id="rpDate"></span>
  <button id="rpPick" title="Vybrat nový začátek">✂ Začátek</button><button id="rpExit" title="Ukončit replay">✕</button>`;
$("chartWrap").appendChild(rpBar);
function rpShow(){
  bars = rp.full.slice(0, rp.idx + 1); drawChart();
  const b = bars[bars.length - 1]; $("rpDate").textContent = b ? (typeof b.time === "string" ? new Date(b.time).toLocaleDateString("cs-CZ") : new Date(b.t * 1000).toLocaleString("cs-CZ", { day:"numeric", month:"numeric", hour:"2-digit", minute:"2-digit" })) : "";
}
function rpPause(){ clearInterval(rp.timer); rp.timer = null; $("rpPlay").textContent = "▶"; }
function rpStep(d){ const n = Math.max(20, Math.min(rp.full.length - 1, rp.idx + d)); if (n === rp.idx){ rpPause(); return; } rp.idx = n; rpShow(); if (rp.idx >= rp.full.length - 1) rpPause(); }
function rpStart(){
  if (!chart || !bars.length){ toast("Replay potřebuje vlastní graf (s klíčem Twelve Data).", 4000); return; }
  rp.full = rp.full || bars.slice(); rp.picking = true; rp.tf = interval;
  $("hintBar").textContent = "Replay: klikni do grafu, odkud se má začít · Esc = zrušit"; $("hintBar").classList.add("show");
}
function rpExit(){ rpPause(); rp.on = false; rp.picking = false; if (rp.full){ bars = rp.full; rp.full = null; drawChart(); } rpBar.classList.remove("show"); $("hintBar").classList.remove("show"); }
$("chartWrap").addEventListener("pointerdown", e => {
  if (!rp.picking || !chart) return;
  e.stopPropagation(); e.preventDefault();
  const r = $("chart").getBoundingClientRect(), i = Math.round(chart.timeScale().coordinateToLogical(e.clientX - r.left));
  rp.picking = false; $("hintBar").classList.remove("show");
  rp.idx = Math.max(20, Math.min(rp.full.length - 2, i)); rp.on = true; rpBar.classList.add("show"); rpShow();
}, true);
$("rpPlay").onclick = () => { if (rp.timer) return rpPause(); $("rpPlay").textContent = "⏸"; rp.timer = setInterval(() => rpStep(1), 900 / rp.speed); };
$("rpStep").onclick = () => { rpPause(); rpStep(1); };
$("rpBack").onclick = () => { rpPause(); rpStep(-1); };
$("rpSpeed").onchange = e => { rp.speed = +e.target.value; if (rp.timer){ rpPause(); $("rpPlay").click(); } };
$("rpPick").onclick = () => { rpPause(); rp.on = false; bars = rp.full; drawChart(); rpBar.classList.remove("show"); rpStart(); };
$("rpExit").onclick = rpExit;
addEventListener("keydown", e => { if (document.querySelector("dialog[open]")) return; if (e.key === "Escape" && (rp.on || rp.picking)) rpExit(); if (rp.on && !e.target.matches("input, select, textarea")){ if (e.key === "ArrowRight"){ e.preventDefault(); rpPause(); rpStep(1); } if (e.key === "ArrowLeft"){ e.preventDefault(); rpPause(); rpStep(-1); } } });
// leaving the symbol/timeframe ends the replay
const origSelect = select; select = function(...a){ if (rp.on || rp.picking) rpExit(); return origSelect.apply(this, a); };
topBtn("replay", "Replay", "Přehrát graf svíčku po svíčce", () => rp.on ? rpExit() : rpStart());
HOOKS.moreSheet.push(g => chip(g, svgI(SYMI.replay) + "<small>Replay</small>", false, () => { closeSheet(); rp.on ? rpExit() : rpStart(); }));
loadFund();

// =====================================================================
// 18) NOTES & TARGET PRICES – thesis per stock, buy/sell targets as lines + notification
// =====================================================================
let notes = store.get("notes", {});
css.textContent += `
  .xnotes { margin-top:8px; background:var(--bg); border:1px solid var(--line); border-radius:6px; padding:7px 9px; font-size:12px; }
  .xnotes .tg { display:inline-block; margin:0 10px 3px 0; font-weight:600; }
  .xnotes .nt { white-space:pre-wrap; color:var(--text); margin:3px 0 5px; max-height:120px; overflow:auto; line-height:1.4; }
  .xnotes a { color:var(--accent); text-decoration:none; }
  .ebars { display:block; width:100%; height:86px; margin:4px 0 2px; }
`;
HOOKS.extraTickers.push(() => Object.keys(notes).filter(s => notes[s].buy || notes[s].sell || notes[s].tz));
HOOKS.infoExtra.push(q => {
  const n = notes[current] || {}, px = q && q.close, dist = v => px ? ` <small style="font-weight:400;color:var(--muted)">(${sign((v / px - 1) * 100)} %)</small>` : "";
  if (!n.t && !n.buy && !n.sell) return `<div class="xnotes"><a href="#" data-note-edit>📝 Přidat poznámku / cílovou cenu</a></div>`;
  return `<div class="xnotes">${n.buy ? `<span class="tg up">🎯 Koupit ≤ ${fmt(n.buy)}${dist(n.buy)}</span>` : ""}${n.sell ? `<span class="tg dn">🏁 Prodat ≥ ${fmt(n.sell)}${dist(n.sell)}</span>` : ""}
    ${n.t ? `<div class="nt">${esc(n.t)}</div>` : ""}<a href="#" data-note-edit>✏️ Upravit poznámku</a>${n.at ? ` <small style="color:var(--muted)">· ${new Date(n.at).toLocaleDateString("cs-CZ")}</small>` : ""}</div>`;
});
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-note-edit]")){ e.preventDefault(); openNotes(current); } });
function openNotes(sym){
  const n = notes[sym] || {};
  modal("Poznámka – " + symOf(sym)[1], (b, re, d) => {
    b.innerHTML = `<p class="xnote" style="margin-top:0">Proč ji držíš / chceš koupit, co musí platit, kdy prodat…</p>
      <textarea id="nT" rows="7" style="width:100%;box-sizing:border-box;resize:vertical;font:inherit;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:8px">${esc(n.t || "")}</textarea>
      <div class="xrow" style="margin-top:10px"><label>🎯 Koupit při ceně ≤ <input id="nB" type="number" step="any" value="${n.buy || ""}" style="width:110px"></label>
        <label>🏁 Prodat při ceně ≥ <input id="nS" type="number" step="any" value="${n.sell || ""}" style="width:110px"></label></div>
      <p class="xnote">Cílové ceny se ukážou v grafu jako čáry a když na ně cena dojde, přijde upozornění (se zapnutými oznámeními v Alertech i při zavřené aplikaci). Aktuální cena: <b>${fmt((quotes[sym] || {}).close)}</b></p>
      <div class="xrow"><button class="primary" id="nOk">Uložit</button>${notes[sym] ? `<button class="xbtn danger" id="nDel">Smazat</button>` : ""}</div>`;
    b.querySelector("#nOk").onclick = () => {
      const t = b.querySelector("#nT").value.trim(), buy = +b.querySelector("#nB").value || null, sell = +b.querySelector("#nS").value || null;
      const keep = notes[sym] && notes[sym].tz ? { tz: notes[sym].tz, tzAt: notes[sym].tzAt } : null; // imported thesis stays
      if (t || buy || sell) notes[sym] = { ...keep, t, buy, sell, at: Date.now() }; else if (keep) notes[sym] = keep; else delete notes[sym];
      store.set("notes", notes); d.close(); renderInfo(); drawVer++; loadQuotes();
    };
    const del = b.querySelector("#nDel"); if (del) del.onclick = () => { if (notes[sym].tz) notes[sym] = { tz: notes[sym].tz, tzAt: notes[sym].tzAt }; else delete notes[sym]; store.set("notes", notes); d.close(); renderInfo(); drawVer++; };
  });
}
HOOKS.overlay.push((W, H) => {
  const n = notes[current]; if (!n) return "";
  let s = "";
  [[n.buy, UP, "🎯 Koupit"], [n.sell, DN, "🏁 Prodat"]].forEach(([v, c, l]) => {
    if (!v) return; const y = Y(v); if (y == null || y < 0 || y > H) return;
    s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${c}" stroke-opacity=".8" stroke-width="1" stroke-dasharray="6 4"/>
      <text x="${W / 2}" y="${y - 4}" fill="${c}" font-size="11" text-anchor="middle" font-family="system-ui,sans-serif">${l} ${fmt(v)}</text>`;
  });
  return s;
});
// A crossed price level is announced once – ever, on any device. Again only after the level itself changes
// (your new target, newly imported thesis). Several at once = one message.
function tellOnce(hits, icon, many, quiet){
  if (!syncReady) return; // first learn what the other device has already shown
  const told = store.get("noteTold", {}), news = []; let ch = false;
  for (const h of hits){
    const key = h.s + h.k, v = String(h.lim); if (told[key] === v) continue;
    const old = told[key] != null && isNaN(told[key]); // date saved by older versions = already seen
    told[key] = v; ch = true; if (!old) news.push(h);
  }
  if (ch) store.set("noteTold", told);
  if (quiet) return; // the server sends these itself
  if (news.length === 1) notify(`${icon} ${symOf(news[0].s)[1]} ${news[0].msg}`, news[0].body || "");
  else if (news.length) notify(`${icon} ${many}: ${news.length}`, news.map(h => `${symOf(h.s)[1]} ${h.short}`).join(" · "));
}
HOOKS.afterQuotes.push(() => {
  const hits = [];
  for (const [s, n] of Object.entries(notes)){
    const q = quotes[s]; if (!q || q.close == null) continue;
    const es = extSession(q), px = (es && q[es + "market_close"]) || q.close, body = n.t ? n.t.slice(0, 120) : "";
    if (n.buy && px <= n.buy) hits.push({ s, k:"buy", lim: n.buy, body, msg:`je na tvé nákupní ceně: ${fmt(px)} ≤ ${fmt(n.buy)}`, short:`nákup ≤ ${fmt(n.buy)}` });
    if (n.sell && px >= n.sell) hits.push({ s, k:"sell", lim: n.sell, body, msg:`dosáhla prodejního cíle: ${fmt(px)} ≥ ${fmt(n.sell)}`, short:`prodej ≥ ${fmt(n.sell)}` });
  }
  tellOnce(hits, "🎯", "Dosažené cílové ceny", pushUp && srvOk());
});

// ---- Theses from the Stocktracker sheet "Teze" (imported with the .xlsx; kept separate from your own note) ----
const TZ = { "Ticker":"ticker", "Firma":"name", "Portfolio":"pf", "Sentiment":"sent", "Stav teze":"stav", "Teze":"teze", "Bull scénář":"bullTxt", "Bear scénář":"bearTxt",
  "Co sledovat":"watch", "Poslední hodnocení":"last", "Datum hodnocení":"lastAt", "Výsledky (kvartál)":"eq", "Datum výsledků":"eqAt", "Verdikt výsledků":"verdict",
  "Co se změnilo":"changes", "Report":"report", "Férová cena (base)":"fair", "Bear hodnota":"fbear", "Bull hodnota":"fbull", "Ocenění k datu":"valAt",
  "Jak spočteno":"how", "Měna (auto)":"cur", "Témata (rizika)":"themes", "Ohrožení násobku":"risk", "Klíčové ukazatele (verdikt)":"kpi", "Hloubková teze":"deep" };
const tzNum = v => { if (v == null || v === "") return null; const n = typeof v === "number" ? v : parseFloat(String(v).replace(/\s/g, "").replace(",", ".")); return isFinite(n) && n > 0 ? n : null; };
const tzDate = v => typeof v === "number" ? new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10) : v ? String(v).trim() : "";
async function importTeze(rows){
  const hi = rows.findIndex(r => r && r.some(c => String(c).trim() === "Ticker") && r.some(c => String(c).trim() === "Teze"));
  if (hi < 0) return "list „Teze“ nemá očekávané sloupce";
  const H = rows[hi].map(c => String(c || "").trim()), items = [];
  for (let i = hi + 1; i < rows.length; i++){
    const r = rows[i]; if (!r) continue; const o = {};
    H.forEach((h, j) => { const k = TZ[h]; if (k && r[j] != null && String(r[j]).trim() !== "") o[k] = r[j]; });
    if (!o.ticker) continue;
    ["fair", "fbear", "fbull"].forEach(k => o[k] = tzNum(o[k]));
    ["lastAt", "eqAt", "valAt"].forEach(k => o[k] = tzDate(o[k]));
    ["name","pf","sent","stav","teze","bullTxt","bearTxt","watch","last","eq","verdict","changes","report","how","cur","themes","risk","kpi","deep"].forEach(k => { if (o[k] != null) o[k] = String(o[k]).trim(); });
    items.push(o);
  }
  const map = await resolveTickers(items.map(o => ({ ticker: String(o.ticker), cur: o.cur || "" })));
  let ok = 0; const miss = [];
  items.forEach(o => { const s = map[String(o.ticker)]; if (!s){ miss.push(o.ticker); return; }
    const n = notes[s] || {}; delete o.ticker; notes[s] = { ...n, tz: o, tzAt: n.tzAt && JSON.stringify(n.tz) === JSON.stringify(o) ? n.tzAt : Date.now() }; ok++; });
  store.set("notes", notes); drawVer++; renderInfo();
  return `načteno ${ok} ${ok === 1 ? "teze" : ok >= 2 && ok <= 4 ? "teze" : "tezí"}${miss.length ? ` (nenašel jsem: ${miss.join(", ")})` : ""}`;
}
css.textContent += `
  .tzh { display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-bottom:6px; }
  .tzb { font-size:11px; padding:1px 7px; border-radius:999px; border:1px solid var(--line); }
  .tzb.up { border-color:#26a69a88; } .tzb.dn { border-color:#ef535088; }
  .tzt { font-size:12px; line-height:1.45; margin:4px 0; color:var(--text); }
  .tzt small, .tzm { color:var(--muted); font-size:11.5px; }
  .tzv { position:relative; height:6px; background:linear-gradient(90deg, #ef535055, #e0b84a55 50%, #26a69a55); border-radius:3px; margin:16px 30px 18px; }
  .tzv i { position:absolute; top:-4px; width:2px; height:14px; background:var(--text); }
  .tzv span { position:absolute; top:9px; font-size:10px; color:var(--muted); transform:translateX(-50%); white-space:nowrap; }
  .tzv span.p { top:-15px; color:var(--text); font-weight:600; }
  .tzdoc h4 { margin:14px 0 4px; font-size:13px; } .tzdoc p, .tzdoc li { font-size:13px; line-height:1.5; } .tzdoc ul { padding-left:18px; margin:4px 0; }
`;
const sentCls = s => /pozit/i.test(s || "") ? "up" : /negat/i.test(s || "") ? "dn" : "";
const stavCls = s => /plat/i.test(s || "") ? "up" : /tlak|padá|neplat/i.test(s || "") ? "dn" : "";
const nl = s => esc(s || "").replace(/\n/g, "<br>");
HOOKS.infoExtra.push(q => {
  const z = (notes[current] || {}).tz; if (!z) return "";
  const px = q && q.close, up = z.fair && px ? (z.fair / px - 1) * 100 : null;
  let bar = "";
  if (z.fbear && z.fbull && z.fbull > z.fbear && px){
    const lo = Math.min(z.fbear, px) , hi = Math.max(z.fbull, px), P = v => ((v - lo) / (hi - lo) * 100).toFixed(1);
    bar = `<div class="tzv"><i style="left:${P(px)}%"></i><span class="p" style="left:${P(px)}%">${fmt(px)}</span>
      <span style="left:${P(z.fbear)}%">bear ${fmt(z.fbear)}</span>${z.fair ? `<span style="left:${P(z.fair)}%">férová ${fmt(z.fair)}</span>` : ""}<span style="left:${P(z.fbull)}%">bull ${fmt(z.fbull)}</span></div>`;
  }
  return `<details class="fbox" data-fb="t" ${openState.t !== false ? "open" : ""}><summary>Teze${z.pf ? ` <small style="font-weight:400;color:var(--muted)">· ${esc(z.pf)}</small>` : ""}</summary>
    <div class="tzh">${z.sent ? `<span class="tzb ${sentCls(z.sent)}">${esc(z.sent)}</span>` : ""}${z.stav ? `<span class="tzb ${stavCls(z.stav)}">${esc(z.stav)}</span>` : ""}${z.verdict ? `<span class="tzb ${/siln/i.test(z.verdict) ? "up" : /slab/i.test(z.verdict) ? "dn" : ""}">výsledky: ${esc(z.verdict)}</span>` : ""}</div>
    ${z.fair ? `<div class="tzt">Férová cena <b>${fmt(z.fair)}</b>${up != null ? ` <span class="${cls(up)}">(${sign(up)} % od ceny)</span>` : ""}${z.valAt ? ` <small>· ${esc(z.valAt)}</small>` : ""}</div>${bar}` : ""}
    ${z.teze ? `<div class="tzt">${nl(z.teze)}</div>` : ""}
    ${z.last ? `<div class="tzt"><small>Poslední hodnocení${z.lastAt ? " " + esc(z.lastAt) : ""}:</small><br>${nl(z.last)}</div>` : ""}
    <a href="#" data-tz-open style="font-size:12px;color:var(--accent);text-decoration:none">📖 Celá teze</a>${/^https?:/i.test(z.report || "") ? ` · <a href="${esc(z.report)}" target="_blank" rel="noopener" style="font-size:12px;color:var(--accent);text-decoration:none">Report ↗</a>` : ""}
  </details>`;
});
// very small markdown (## headings, - lists, paragraphs) for the deep thesis
const md = s => esc(s || "").split(/\n{2,}/).map(b => b.startsWith("## ") ? `<h4>${b.slice(3)}</h4>` : /^- /m.test(b) ? `<ul>${b.split("\n").map(l => `<li>${l.replace(/^- /, "")}</li>`).join("")}</ul>` : `<p>${b.replace(/\n/g, "<br>")}</p>`).join("");
function openTeze(sym){
  const z = (notes[sym] || {}).tz; if (!z) return;
  const row = (l, v) => v ? `<h4>${l}</h4><p>${nl(v)}</p>` : "";
  modal(`Teze – ${symOf(sym)[1]}${z.name ? " · " + z.name : ""}`, b => {
    b.innerHTML = `<div class="tzdoc">
      <div class="tzh">${z.sent ? `<span class="tzb ${sentCls(z.sent)}">${esc(z.sent)}</span>` : ""}${z.stav ? `<span class="tzb ${stavCls(z.stav)}">${esc(z.stav)}</span>` : ""}${z.pf ? `<span class="tzb">${esc(z.pf)}</span>` : ""}${z.themes ? `<span class="tzb">${esc(z.themes)}</span>` : ""}</div>
      ${z.fair ? `<div class="xsum"><div><small>Bear</small><b>${fmt(z.fbear)}</b></div><div><small>Férová cena</small><b>${fmt(z.fair)}</b></div><div><small>Bull</small><b>${fmt(z.fbull)}</b></div><div><small>Cena teď</small><b>${fmt((quotes[sym] || {}).close)}</b></div></div>` : ""}
      ${row("Teze", z.teze)}${row("Bull scénář", z.bullTxt)}${row("Bear scénář", z.bearTxt)}${row("Co sledovat", z.watch)}
      ${row("Poslední hodnocení" + (z.lastAt ? " (" + esc(z.lastAt) + ")" : ""), z.last)}
      ${row("Výsledky " + esc(z.eq || "") + (z.eqAt ? " (" + esc(z.eqAt) + ")" : "") + (z.verdict ? " – " + esc(z.verdict) : ""), z.changes)}
      ${row("Jak je spočtená férová cena", z.how)}${row("Ohrožení násobku", z.risk)}${row("Klíčové ukazatele", z.kpi)}
      ${z.deep ? `<h4 style="margin-top:20px;border-top:1px solid var(--line);padding-top:12px">Hloubková teze</h4>${md(z.deep)}` : ""}
      ${/^https?:/i.test(z.report || "") ? `<p><a href="${esc(z.report)}" target="_blank" rel="noopener">Otevřít report ↗</a></p>` : ""}
      <p class="xnote">Ze Stocktrackeru (list „Teze“), naposledy importováno ${new Date(notes[sym].tzAt).toLocaleString("cs-CZ")}. Aktualizuješ znovu importem .xlsx v okně Portfolio.</p></div>`;
  }, true);
}
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-tz-open]")){ e.preventDefault(); openTeze(current); } });
// Valuation lines in the chart: fair value (solid-ish), bear / bull (faint)
HOOKS.overlay.push((W, H) => {
  const z = (notes[current] || {}).tz; if (!z) return "";
  let s = "";
  [[z.fbear, "#ef5350", "Bear", ".45", "2 5"], [z.fair, "#4dd0e1", "Férová cena", ".9", "8 4"], [z.fbull, "#26a69a", "Bull", ".45", "2 5"]].forEach(([v, c, l, op, da]) => {
    if (!v) return; const y = Y(v); if (y == null || y < 0 || y > H) return;
    s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${c}" stroke-opacity="${op}" stroke-width="1" stroke-dasharray="${da}"/>
      <text x="${W * 0.7}" y="${y - 4}" fill="${c}" fill-opacity="${Math.min(1, +op + .3)}" font-size="11" text-anchor="middle" font-family="system-ui,sans-serif">${l} ${fmt(v)}</text>`;
  });
  return s;
});
// Notify once when the price falls below the bear value or rises above the bull value
HOOKS.afterQuotes.push(() => {
  const hits = [];
  for (const [s, n] of Object.entries(notes)){
    const z = n.tz, q = quotes[s]; if (!z || !q || q.close == null) continue;
    const body = z.stav ? "Stav teze: " + z.stav : "";
    if (z.fbear && q.close <= z.fbear) hits.push({ s, k:"tzBear", lim: z.fbear, body, msg:`je pod bear hodnotou ze teze: ${fmt(q.close)} ≤ ${fmt(z.fbear)}`, short:`pod bear ${fmt(z.fbear)}` });
    if (z.fbull && q.close >= z.fbull) hits.push({ s, k:"tzBull", lim: z.fbull, body, msg:`je nad bull hodnotou ze teze: ${fmt(q.close)} ≥ ${fmt(z.fbull)}`, short:`nad bull ${fmt(z.fbull)}` });
  }
  tellOnce(hits, "📖", "Akcie mimo rozpětí teze");
});

// =====================================================================
// 19) EARNINGS HISTORY – EPS & revenue actual vs. estimate, last 8 quarters (TradingView)
// =====================================================================
const earnHist = {};
async function loadEarnHist(sym){
  if (earnHist[sym] && (earnHist[sym].busy || Date.now() - earnHist[sym].at < 6 * 3600e3)) return;
  earnHist[sym] = { busy: true, at: Date.now() };
  try {
    const j = await (await fetch(`https://scanner.tradingview.com/symbol?symbol=${encodeURIComponent(sym)}&fields=earnings_fq_h,revenues_fq_h&no_404=true`)).json();
    earnHist[sym] = { at: Date.now(), e: j.earnings_fq_h || [], r: j.revenues_fq_h || [] };
  } catch { earnHist[sym] = { at: Date.now() - 5.5 * 3600e3, e: [], r: [] }; }
  if (sym === current) renderInfo();
}
const surp = (a, e) => a != null && e ? (a - e) / Math.abs(e) * 100 : null;
HOOKS.infoExtra.push(() => {
  const h = earnHist[current]; if (!h || !h.e){ loadEarnHist(current); return ""; }
  const rep = h.e.filter(x => x.IsReported && x.Actual != null).slice(-8); if (!rep.length) return "";
  const rev = Object.fromEntries((h.r || []).map(x => [x.FiscalPeriod, x])), next = h.e.find(x => !x.IsReported), nextR = next && rev[next.FiscalPeriod];
  const beats = rep.filter(x => x.Estimate != null && x.Actual >= x.Estimate).length;
  // small bar chart: estimate = outline, actual = filled (green beat / red miss)
  const vals = rep.flatMap(x => [x.Actual, x.Estimate || 0]), mx = Math.max(0, ...vals), mn = Math.min(0, ...vals), span = mx - mn || 1;
  const W = 300, H = 70, cw = W / rep.length, y = v => 6 + (mx - v) / span * (H - 12);
  let svg = `<line x1="0" y1="${y(0)}" x2="${W}" y2="${y(0)}" stroke="#2c3242"/>`;
  rep.forEach((x, i) => { const cx = i * cw + cw * 0.2, w = cw * 0.6, beat = x.Estimate == null || x.Actual >= x.Estimate;
    if (x.Estimate != null) svg += `<rect x="${cx}" y="${Math.min(y(x.Estimate), y(0))}" width="${w}" height="${Math.max(1, Math.abs(y(x.Estimate) - y(0)))}" fill="none" stroke="#7d8496" stroke-dasharray="2 2"/>`;
    svg += `<rect x="${cx + w * 0.2}" y="${Math.min(y(x.Actual), y(0))}" width="${w * 0.6}" height="${Math.max(1, Math.abs(y(x.Actual) - y(0)))}" fill="${beat ? UP : DN}" fill-opacity=".85"/>
      <text x="${cx + w / 2}" y="${H + 12}" fill="#7d8496" font-size="9" text-anchor="middle">${esc(x.FiscalPeriod.slice(2).replace("-", " "))}</text>`; });
  return `<details class="fbox" data-fb="e" ${openState.e ? "open" : ""}><summary>Výsledky – historie <small style="font-weight:400;color:var(--muted)">· překonal odhad ${beats}× z ${rep.length}</small></summary>
    <svg class="ebars" viewBox="0 0 ${W} ${H + 16}" preserveAspectRatio="none">${svg}</svg>
    <table class="xt" style="font-size:11.5px"><thead><tr><th>Q</th><th>EPS / odhad</th><th>Překv.</th><th>Tržby</th><th>Překv.</th></tr></thead><tbody>
    ${rep.slice().reverse().map(x => { const r = rev[x.FiscalPeriod] || {}, se = surp(x.Actual, x.Estimate), sr = surp(r.Actual, r.Estimate);
      return `<tr><td>${esc(x.FiscalPeriod)}</td><td>${fmt(x.Actual)} / ${x.Estimate != null ? fmt(x.Estimate) : "–"}</td><td class="${cls(se)}">${se != null ? sign(se) + " %" : "–"}</td><td>${r.Actual != null ? bigNum(r.Actual) : "–"}</td><td class="${cls(sr)}">${sr != null ? sign(sr) + " %" : "–"}</td></tr>`; }).join("")}
    </tbody></table>
    ${next ? `<p class="xnote" style="margin:6px 0 0">Příští (${esc(next.FiscalPeriod)}): odhad EPS <b>${fmt(next.Estimate)}</b>${nextR && nextR.Estimate ? ` · tržby <b>${bigNum(nextR.Estimate)}</b>` : ""}${rep.length && next.Estimate != null ? ` <small>(${sign(surp(next.Estimate, rep[rep.length - 1].Actual))} % vs. minulé Q)</small>` : ""}</p>` : ""}
  </details>`;
});

// =====================================================================
// 20) TWELVE DATA CREDITS – today's usage next to the clock (asking costs no credits)
// =====================================================================
const credEl = el("span", { id:"credits", className:"cred", title:"Kredity Twelve Data dnes (bezplatně 800 za den, 8 za minutu)" });
$("clock").before(credEl);
css.textContent += `.cred { font-size:11px; color:var(--muted); margin-right:10px; font-variant-numeric:tabular-nums; cursor:default; white-space:nowrap; }
  .cred.warn { color:#e0b84a; } .cred.bad { color:var(--down); font-weight:600; }`;
let credAt = 0;
async function loadCredits(force){
  if (!apiKey || apiKey === "demo"){ credEl.textContent = ""; return; }
  if (document.hidden || (!force && Date.now() - credAt < 4.5 * 60e3)) return;
  credAt = Date.now();
  try {
    const j = await (await fetch("https://api.twelvedata.com/api_usage?apikey=" + encodeURIComponent(apiKey))).json();
    if (j.daily_usage == null) return;
    const used = j.daily_usage, lim = j.plan_daily_limit || 800, r = used / lim;
    credEl.textContent = `TD ${used}/${lim}`;
    credEl.title = `Kredity Twelve Data: dnes ${used} z ${lim}, tuto minutu ${j.current_usage ?? "?"} z ${j.plan_limit ?? 8}. Den se nuluje o půlnoci UTC (1:00 našeho času).`;
    credEl.className = "cred" + (r >= 0.9 ? " bad" : r >= 0.75 ? " warn" : "");
    const day = new Date().toISOString().slice(0, 10), told = store.get("credTold", "");
    if (r >= 0.75 && told !== day){ store.set("credTold", day); toast(`⚠️ Twelve Data: dnes už ${used} z ${lim} kreditů. Po vyčerpání se grafy ukážou přes TradingView.`, 12000); }
  } catch {}
}
setInterval(loadCredits, 60e3); setTimeout(() => loadCredits(true), 5000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) loadCredits(); });

// =====================================================================
// 21) DAILY SUMMARY – after the US close, one notification per day with each portfolio's day
// =====================================================================
function daySummary(test){
  const { dow, min } = nyNow();
  if (!test && (dow < 1 || dow > 5 || min < 965)) return; // weekdays from 16:05 New York (22:05 here)
  if (!test && pushOn() && pushUp && mktSet().close && (!srv.tried || srv.day)) return; // the server sends it, even with the app closed
  const day = nyDate(); if (!test && store.get("daySumTold", "") === day) return;
  const syms = heldSyms(); if (!syms.length || !usdczk()) return;
  if (syms.some(s => !quotes[s] || quotes[s].close == null)) return; // wait until every price is in
  if (!test && syms.every(s => !quotes[s].change)) return; // holiday: nothing moved
  const parts = pfNames().map(n => {
    const ps = Object.keys(portfolios[n]).map(s => posOf(s, [n])).filter(p => p && p.valueCZK != null && p.dayCZK != null);
    if (!ps.length) return null;
    const val = ps.reduce((a, p) => a + p.valueCZK, 0), d = ps.reduce((a, p) => a + p.dayCZK, 0), base = val - d;
    return `${n} ${sign(base ? d / base * 100 : 0)} % (${d >= 0 ? "+" : "−"}${czk(Math.abs(d))})`;
  }).filter(Boolean);
  if (!parts.length) return;
  const mv = syms.map(s => ({ s, c: quotes[s].change })).filter(x => x.c != null).sort((a, b) => b.c - a.c);
  const top = mv[0], flop = mv[mv.length - 1];
  const body = top ? `Nejlepší ${symOf(top.s)[1]} ${sign(top.c)} % · nejhorší ${symOf(flop.s)[1]} ${sign(flop.c)} %` : "";
  if (!test) store.set("daySumTold", day);
  notify("📊 Den na burze: " + parts.join(" · "), body);
}
HOOKS.afterQuotes.push(() => daySummary());
window.daySummary = () => daySummary(true); // manual preview (console)

// =====================================================================
// 22) NEWS – headlines per stock + "why is it moving today", market & economy news (TradingView, translated to Czech)
// =====================================================================
SYMI.news = '<rect x="3" y="4" width="14" height="12" rx="1.5"/><path d="M6 7.5h8M6 10h8M6 12.5h5"/>';
css.textContent += `
  .nws { list-style:none; margin:0; padding:0; }
  .nws li { padding:7px 0; border-bottom:1px solid #1c2130; font-size:12.5px; line-height:1.4; }
  .nws li:last-child { border-bottom:0; }
  .nws .h { cursor:pointer; color:var(--text); }
  .nws .h:hover { color:var(--accent); }
  .nws .m { color:var(--muted); font-size:11px; }
  .nws .sd { margin:5px 0 2px; color:#c5cad6; background:var(--bg); border-left:2px solid var(--accent); padding:6px 8px; border-radius:0 4px 4px 0; }
  .nws a { color:var(--accent); text-decoration:none; font-size:11.5px; }
  .why { margin:2px 0 8px; padding:7px 9px; border-radius:6px; background:var(--bg); border:1px solid var(--line); font-size:12.5px; line-height:1.45; }
  .why b { font-size:12.5px; }
  details.more > summary { cursor:pointer; color:var(--accent); font-size:12px; margin:6px 0 2px; list-style:none; }
  details.more > summary::before { content:"▸ "; } details.more[open] > summary::before { content:"▾ "; }
  .sumL { margin:5px 0 0; padding-left:16px; }
  .sumL li { margin:0 0 6px; }
  .sumL li:last-child { margin-bottom:0; }
  .sumL a { color:var(--muted); font-size:11px; text-decoration:none; white-space:nowrap; }
  .sumL a:hover { color:var(--accent); }
  .ntabs { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; align-items:center; }
  .mover { padding:9px 0; border-bottom:1px solid var(--line); }
  .mover .top { display:flex; gap:8px; align-items:baseline; cursor:pointer; }
  .mover .top b { font-size:14px; }
`;
const NEWS = "https://news-headlines.tradingview.com/v2/";
let newsCs = store.get("newsCs", true);
// TradingView news allows only localhost (CORS) → elsewhere it goes through the user's own Cloudflare Worker
const newsDirect = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const proxyOf = () => String(store.get("newsProxy", "") || "").trim().replace(/\/+$/, ""); // synced between devices
const newsReady = () => newsDirect || !!proxyOf();
const viaProxy = (u, p = proxyOf()) => p ? p + "/?u=" + encodeURIComponent(u) : u;
const nf = u => fetch(viaProxy(u));
// Setup form (shown until a proxy is saved): paste the worker address, test it, save
function proxyForm(box, done){
  box.innerHTML = `<div class="why" style="font-size:13px"><b>📰 Zprávy potřebují tvůj vlastní Cloudflare proxy</b><br>
    TradingView neumožňuje číst zprávy přímo z adresy aplikace. Vytvoř si zdarma Cloudflare Worker s kódem ze souboru
    <a href="cloudflare-news-proxy.js" target="_blank" style="color:var(--accent)">cloudflare-news-proxy.js</a> a sem vlož jeho adresu.</div>
    <div class="xrow"><input id="npx" placeholder="https://neco.tvuj-ucet.workers.dev" value="${esc(proxyOf())}" style="flex:1;min-width:220px"><button class="primary" id="npxOk">Vyzkoušet a uložit</button></div>
    <p class="xnote" id="npxMsg"></p>`;
  box.querySelector("#npxOk").onclick = async () => {
    const msg = box.querySelector("#npxMsg"), p = box.querySelector("#npx").value.trim().replace(/\/+$/, "");
    if (!/^https:\/\/[^/]+/.test(p)){ msg.textContent = "Zadej adresu začínající https://"; return; }
    msg.textContent = "Zkouším…";
    try {
      const j = await (await fetch(viaProxy(NEWS + "headlines?client=web&lang=en&symbol=NASDAQ%3AAAPL", p))).json();
      if (!j.items || !j.items.length) throw 0;
      store.set("newsProxy", p); for (const k in newsCache) delete newsCache[k]; for (const k in symNews) delete symNews[k];
      msg.innerHTML = `<span class="up">✅ Funguje! Zprávy se načítají (např. „${esc(j.items[0].title)}“).</span>`;
      renderInfo(); setTimeout(done, 1200);
    } catch { msg.innerHTML = `<span class="dn">Nefunguje – zkontroluj adresu a jestli je ve Workeru vložený a nasazený (Deploy) kód.</span>`; }
  };
}
const newsCache = {}, storyCache = {}, trCache = {};
async function newsList(qs){
  const c = newsCache[qs]; if (c && Date.now() - c.at < 5 * 60e3) return c.items;
  const j = await (await nf(NEWS + "headlines?client=web&lang=en&" + qs)).json();
  const items = (j.items || []).filter(i => i.title && i.published).slice(0, 40);
  newsCache[qs] = { at: Date.now(), items }; return items;
}
async function story(id){
  if (id in storyCache) return storyCache[id];
  try { const j = await (await nf(NEWS + "story?id=" + encodeURIComponent(id) + "&lang=en")).json(); return storyCache[id] = (j.shortDescription || "").replace(/^By \p{Lu}[^\n]{1,80}?\p{Ll}(?=\p{Lu}\p{Ll})/u, "").trim(); } // drop a glued byline ("By Adam ClarkDell …")
  catch { return ""; }
}
// Machine translation EN → CS (Google). Several texts in one request, separated by new lines.
async function trMany(arr){
  if (!newsCs) return arr;
  const need = [...new Set(arr.filter(Boolean).map(t => t.replace(/\n/g, " ")))].filter(t => !(t in trCache));
  for (let i = 0; i < need.length; ){
    const chunk = []; let len = 0;
    while (i < need.length && (len + need[i].length < 1500 || !chunk.length)){ chunk.push(need[i]); len += need[i].length; i++; }
    try {
      const j = await (await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=cs&dt=t&q=" + encodeURIComponent(chunk.join("\n")))).json();
      const out = j[0].map(x => x[0]).join("").split("\n").map(s => s.trim()).filter(Boolean);
      if (out.length === chunk.length) chunk.forEach((t, k) => trCache[t] = out[k]);
      else if (chunk.length === 1) trCache[chunk[0]] = out.join(" ");
    } catch {}
  }
  return arr.map(t => (t && trCache[t.replace(/\n/g, " ")]) || t);
}
const ago = ts => { const m = Math.round((Date.now() / 1000 - ts) / 60);
  return m < 60 ? `před ${Math.max(1, m)} min` : m < 24 * 60 ? `před ${Math.round(m / 60)} h` : new Date(ts * 1000).toLocaleDateString("cs-CZ", { day:"numeric", month:"numeric" }); };
const storyUrl = it => (/^https?:/i.test(it.link || "") && it.link) || "https://www.tradingview.com" + (it.storyPath || "/news/");
function newsLi(it, title, open){
  const src = it.source || (it.provider && it.provider.name) || "";
  return `<li><div class="h" data-nid="${esc(it.id)}">${it.pay ? '<span title="Celý článek je placený">🔒 </span>' : ""}${esc(title)}</div><div class="m">${ago(it.published)}${src ? " · " + esc(src) : ""}</div>
    ${open ? `<div class="sd">${open === true ? "Načítám…" : esc(open)}</div><a href="${esc(storyUrl(it))}" target="_blank" rel="noopener">Celý článek ↗</a>` : ""}</li>`;
}
// Summary of a Yahoo Finance article: the first paragraphs of the page (or its description)
const ySumCache = {};
async function yahooSummary(link){
  if (link in ySumCache) return ySumCache[link];
  let out = "";
  try {
    if (!/^https:\/\/finance\.yahoo\.com\//.test(link)) return "";
    const r = await nf(link); if (!r.ok) return ySumCache[link] = "";
    const doc = new DOMParser().parseFromString(await r.text(), "text/html");
    const desc = (doc.querySelector('meta[name="description"], meta[property="og:description"]') || {}).content || "";
    const ps = [...doc.querySelectorAll("article p, .caas-body p, .atoms-wrapper p, .body p")].map(p => p.textContent.replace(/\s+/g, " ").trim())
      .filter(t => t.length > 70 && !/^(Story continues|Read more|Click here|Sign up|Related:|Also read|This article)/i.test(t));
    let body = ""; for (const p of ps){ if (body.length > 380) break; body += (body ? " " : "") + p; }
    if (body.length > 520) body = body.slice(0, 500).replace(/\s+\S*$/, "") + "…";
    out = (body.length > desc.length ? body : desc).replace(/\s*\($/, "").trim();
    if (out && !/[.!?…"”)]$/.test(out)) out += "…"; // Yahoo cuts some descriptions mid-sentence
  } catch {}
  return ySumCache[link] = out;
}
// Expanded headline → its short description (translated)
const newsOpen = {}; // id -> true (loading) | text
const newsById = {};
async function toggleNews(id, rerender){
  if (newsOpen[id]){ delete newsOpen[id]; rerender(); return; }
  newsOpen[id] = true; rerender();
  const it = newsById[id] || {};
  const sd = id.startsWith("y:") ? await yahooSummary(it.link) : await story(id);
  const [t] = await trMany([sd || "Shrnutí není k dispozici – otevři celý článek."]);
  if (newsOpen[id]) { newsOpen[id] = t; rerender(); }
}
// TradingView headlines + Yahoo articles in one list: about the company first, then newest; duplicates dropped
function mergeNews(sym, tv, arts, skip = new Set()){
  const seen = new Set(), out = [];
  const all = [...tv.map(it => ({ it, t: it.title })), ...arts.map(a => { const it = { ...a, id: "y:" + a.link }; newsById[it.id] = it; return { it, t: a.title }; })];
  for (const x of all){
    if (skip.has(x.it.id)) continue;
    const k = x.t.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40); if (seen.has(k)) continue; seen.add(k);
    x.sc = relScore(sym, x.t, "", x.it); if (x.sc <= -2) continue; out.push(x);
  }
  return out.sort((a, b) => (b.sc >= 4) - (a.sc >= 4) || b.it.published - a.it.published);
}
// --- readable articles from the open web: Google News + Yahoo Finance (links to the original sites) ---
const PAY_HOST = /(wsj\.com|barrons\.com|bloomberg\.com|ft\.com|nytimes\.com|economist\.com|investors\.com|washingtonpost\.com|businessinsider\.com|theinformation\.com|thetimes\.|telegraph\.co\.uk|handelsblatt|nikkei\.com)/i;
const PAY_SRC = /^(The Wall Street Journal|WSJ|Barron'?s|Barrons\.com|Bloomberg|Financial Times|The New York Times|The Economist|Investor's Business Daily|Business Insider|The Information|Nikkei)/i;
const cleanName = d => String(d || "").replace(/\b(Class [A-Z]|Incorporated|Inc|Corporation|Corp|Company|Co|Holdings?|Group|Ltd|PLC|N\.?V|S\.?A|AG|SE|Sponsored ADR|ADR|Common Stock|Ordinary Shares|Registered Shares)\b\.?/gi, "").replace(/[,]/g, " ").replace(/\s+/g, " ").trim();
// Google News blocks Cloudflare's servers (503) → after a failure don't ask again for a day (it only slows loading)
let gDead = Date.now() - store.get("gNewsDead", 0) < 864e5;
async function gNews(sym){
  if (gDead) return null;
  const q = quotes[sym] || {}, t = symOf(sym)[1], name = cleanName(q.description) || t;
  const r = await nf(`https://news.google.com/rss/search?q=${encodeURIComponent(`"${name}" stock when:7d`)}&hl=en-US&gl=US&ceid=US:en`);
  if (!r.ok){ gDead = true; store.set("gNewsDead", Date.now()); return null; }
  const x = await r.text();
  const doc = new DOMParser().parseFromString(x, "text/xml");
  return [...doc.querySelectorAll("item")].slice(0, 20).map(it => {
    const src = it.querySelector("source"), s = src ? src.textContent : "";
    let title = (it.querySelector("title") || {}).textContent || ""; if (s && title.endsWith(" - " + s)) title = title.slice(0, -(s.length + 3));
    return { title, link: (it.querySelector("link") || {}).textContent, published: Date.parse((it.querySelector("pubDate") || {}).textContent) / 1000, source: s, host: src ? src.getAttribute("url") || "" : "" };
  }).filter(a => a.title && /^https?:/i.test(a.link) && a.published);
}
async function yNews(sym){
  const [ex, t] = symOf(sym); if (!US_EX.test(ex)) return []; // Yahoo uses other tickers abroad
  // query2 works from Cloudflare (query1 answers 403 there); query1 as a fallback
  let r = await nf(`https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(t)}&quotesCount=0&newsCount=12`);
  if (!r.ok) r = await nf(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(t)}&quotesCount=0&newsCount=12`);
  if (!r.ok) throw 0;
  const j = await r.json();
  return (j.news || []).filter(n => !n.relatedTickers || n.relatedTickers.includes(t)).map(n => ({ title: n.title, link: n.link, published: n.providerPublishTime, source: n.publisher || "Yahoo Finance", host: "" }));
}
// How much a story is about THIS company: name/ticker in the title counts most; roundups ("sector update",
// "stocks rising", "midday movers", lists of many tickers) count against it.
const GENERIC = /(sector update|stocks? (to watch|rise|fall|gain|drop|rally|slump|climb|move)|market (wrap|update|movers|close)|midday|pre-?market|after-?hours movers|top (stories|movers|gainers|losers)|movers|wall st|stock market today|futures|dow|s&p 500|nasdaq (rises|falls|gains)|biggest (gainers|losers)|stocks making|what to watch|morning brief|week ahead|\d+ stocks| vs\.? |better (stock|buy|investment)|which (stock|is the better)|(stock|shares) (is|to) (a )?buy)/i;
function relTerms(sym){
  const t = symOf(sym)[1], name = cleanName((quotes[sym] || {}).description), first = name.split(" ")[0] || "";
  const terms = [t.length >= 2 ? new RegExp(`(^|[^A-Za-z])${t.replace(/[^A-Z0-9]/gi, "")}([^A-Za-z]|$)`) : null];
  if (name.length >= 3) terms.push(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"));
  if (first.length >= 4 && !/^(the|first|american|united|general|international|global|national)$/i.test(first)) terms.push(new RegExp(`\\b${first.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i"));
  return terms.filter(Boolean);
}
function relScore(sym, title, text, item){
  const T = relTerms(sym), inT = T.some(r => r.test(title || "")), inD = T.some(r => r.test((text || "").slice(0, 400)));
  let s = (inT ? 4 : 0) + (inD ? 2 : 0);
  if (GENERIC.test(title || "")) s -= 3;
  if (/\bare two\b|two of the (largest|biggest|leading|most)|better (buy|stock)/i.test((text || "").slice(0, 500))) s -= 5; // "X or Y, which is better" articles explain nothing
  const n = item && item.relatedSymbols ? item.relatedSymbols.length : 0; if (n > 4) s -= 2; else if (n && n <= 2) s += 1;
  return s;
}
const artCache = {};
async function articles(sym){
  const c = artCache[sym]; if (c && Date.now() - c.at < 10 * 60e3) return c.list;
  const [g, y] = await Promise.all([gNews(sym).catch(() => null), yNews(sym).catch(() => null)]);
  if (!g && !y) throw 0;
  const seen = new Set(), out = [];
  for (const a of [...(y || []), ...(g || [])].sort((p, q) => q.published - p.published)){
    const k = a.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40); if (seen.has(k)) continue; seen.add(k);
    a.pay = PAY_HOST.test(a.host) || PAY_HOST.test(a.link) || PAY_SRC.test(a.source); a.sc = relScore(sym, a.title, "", null); out.push(a);
  }
  // Articles about the company first (free before paywalled), roundups and unrelated ones last / dropped
  const about = out.filter(a => a.sc >= 4), other = out.filter(a => a.sc < 4 && a.sc > -2);
  const list = [...about.filter(a => !a.pay), ...about.filter(a => a.pay), ...other.filter(a => !a.pay)].slice(0, 10);
  artCache[sym] = { at: Date.now(), list }; return list;
}
const artLi = (a, title) => `<li><a class="h" href="${esc(a.link)}" target="_blank" rel="noopener" style="text-decoration:none">${a.pay ? '<span title="Placený obsah">🔒 </span>' : ""}${esc(title)}</a>
  <div class="m">${ago(a.published)}${a.source ? " · " + esc(a.source) : ""}</div></li>`;

// --- card: news for the open stock + why it moves today ---
const symNews = {}; // sym -> { at, items, titles, arts, artTitles, why, whyId }
async function loadSymNews(sym){
  const s = symNews[sym]; if (s && (s.busy || Date.now() - s.at < 5 * 60e3)) return;
  symNews[sym] = { ...(s || {}), busy: true, at: Date.now() };
  try {
    const [items0, arts] = await Promise.all([newsList("symbol=" + encodeURIComponent(sym)).catch(() => null), articles(sym).catch(() => [])]);
    if (!items0 && !arts.length) throw 0;
    const items = (items0 || []).slice(0, 8);
    items.forEach(i => newsById[i.id] = i);
    const tAll = await trMany([...items.map(i => i.title), ...arts.map(a => a.title)]);
    const titles = tAll.slice(0, items.length), artTitles = tAll.slice(items.length);
    const r = { at: Date.now(), items, titles, arts, artTitles };
    // Summary: up to 3 recent stories (last 3 days) that are really ABOUT this company – not sector/market roundups
    const cand = items.filter(i => Date.now() / 1000 - i.published < 3 * 86400 && relScore(sym, i.title, "", i) > -2).slice(0, 10);
    const sds = await Promise.all(cand.map(i => story(i.id)));
    const ranked = cand.map((it, k) => ({ it, t: sds[k], sc: relScore(sym, it.title, sds[k], it) })).filter(x => x.t && x.sc >= 2)
      .sort((a, b) => (b.sc >= 4) - (a.sc >= 4) || b.it.published - a.it.published); // clearly about the company first, then newest
    const seen = new Set(), pick = [];
    ranked.forEach(({ it, t }) => { if (pick.length >= 3) return;
      const key = t.toLowerCase().replace(/[^a-z]/g, "").slice(0, 60); if (seen.has(key)) return; seen.add(key); pick.push({ it, t }); });
    const tt = await trMany(pick.map(p => p.t));
    r.sum = pick.map((p, k) => ({ id: p.it.id, text: tt[k], published: p.it.published, source: p.it.source || (p.it.provider && p.it.provider.name) || "" }));
    symNews[sym] = r;
  } catch { symNews[sym] = { at: Date.now() - 4 * 60e3, items: [], titles: [], arts: [], artTitles: [] }; }
  if (sym === current) renderInfo();
}
HOOKS.infoExtra.push(q => {
  if (!newsReady()) return `<div class="xnotes"><a href="#" data-news-setup>📰 Zapnout zprávy (jednorázové nastavení)</a></div>`;
  const s = symNews[current]; if (!s || !s.items){ loadSymNews(current); return ""; }
  if (Date.now() - s.at > 5 * 60e3) loadSymNews(current);
  const arts = s.arts || [];
  if (!s.items.length && !arts.length) return "";
  // Summary box: "why it moves today" when it moves ≥ 2 %, otherwise "what's new" – bullets, no need to open articles
  const sum = s.sum || [], moving = q && Math.abs(q.change || 0) >= 2;
  const why = sum.length ? `<div class="why"><b class="${moving ? cls(q.change) : ""}">${moving ? `Proč dnes ${sign(q.change)} %` : "Shrnutí zpráv"}</b>
    <ul class="sumL">${sum.map(x => `<li>${esc(x.text)} <a href="${esc(storyUrl(newsById[x.id] || {}))}" target="_blank" rel="noopener" title="Zdroj">${ago(x.published)}${x.source ? " · " + esc(x.source) : ""} ↗</a></li>`).join("")}</ul></div>` : "";
  const newest = Math.max(...arts.map(a => a.published), ...s.items.map(i => i.published));
  // More news: click on a headline = its short summary right here (no redirect); about the company first.
  // Links to whole articles on the open web are a separate, collapsed list.
  // TradingView + Yahoo in one list, translated titles kept by id
  const trT = {}; s.items.forEach((it, k) => trT[it.id] = s.titles[k]); arts.forEach((a, k) => trT["y:" + a.link] = s.artTitles[k]);
  const more = mergeNews(current, s.items, arts, new Set(sum.map(x => x.id))).slice(0, 8);
  const listHtml = more.length ? `<details class="more" ${openState.nm ? "open" : ""}><summary>Další zprávy (${more.length}) – klikni pro shrnutí</summary>
      <ul class="nws">${more.map(x => newsLi(x.it, trT[x.it.id] || x.t, newsOpen[x.it.id])).join("")}</ul></details>` : "";
  return `<details class="fbox" data-fb="n" ${openState.n !== false ? "open" : ""}><summary>Zprávy <small style="font-weight:400;color:var(--muted)">· ${ago(newest)}</small></summary>
    ${why}${listHtml}${newsCs ? `<p class="xnote" style="margin:4px 0 0">Strojový překlad z angličtiny.</p>` : ""}</details>`;
});
document.addEventListener("toggle", e => { if (e.target.matches && e.target.matches("#info details.more")){ openState.nm = e.target.open; store.set("fboxOpen", openState); } }, true);
document.addEventListener("click", e => {
  if (e.target.closest && e.target.closest("[data-news-setup]")){ e.preventDefault(); openNews(); return; }
  const h = e.target.closest && e.target.closest("#info [data-nid]"); if (!h) return;
  toggleNews(h.dataset.nid, renderInfo);
});
// --- modal: movers in your lists, market, economy ---
let newsTab = "movers";
function openNews(){
  modal("Zprávy z trhů", async (b, re) => {
    const tabs = [["movers", "Moje akcie – co se hýbe"], ["index", "Trh"], ["economic", "Ekonomika"]];
    b.innerHTML = `<div class="ntabs">${tabs.map(([k, l]) => `<button class="xbtn" data-tab="${k}" style="${k === newsTab ? "border-color:var(--accent);color:var(--accent)" : ""}">${l}</button>`).join("")}
      <label style="margin-left:auto;font-size:12px;color:var(--muted)"><input type="checkbox" id="ncs" ${newsCs ? "checked" : ""}> česky (strojový překlad)</label>
      ${proxyOf() ? `<button class="xbtn" id="npxEdit" title="Adresa Cloudflare proxy pro zprávy">⚙</button>` : ""}</div><div id="nbody" class="xnote">Načítám…</div>`;
    b.querySelectorAll("[data-tab]").forEach(x => x.onclick = () => { newsTab = x.dataset.tab; re(); });
    const pe = b.querySelector("#npxEdit"); if (pe) pe.onclick = () => { const box = b.querySelector("#nbody"); box.className = ""; proxyForm(box, re); };
    if (!newsReady()){ const box = b.querySelector("#nbody"); box.className = ""; proxyForm(box, re); return; }
    b.querySelector("#ncs").onchange = e => { newsCs = e.target.checked; store.set("newsCs", newsCs); for (const k in symNews) delete symNews[k]; renderInfo(); re(); };
    const box = b.querySelector("#nbody");
    const draw = html => { if (box.isConnected && !box.querySelector("#npx")) { box.className = ""; box.innerHTML = html; } };
    try {
      if (newsTab === "movers"){
        const syms = [...new Set([...list, ...heldSyms()])].filter(s => quotes[s] && quotes[s].change != null && /^(NASDAQ|NYSE|AMEX|ARCA|NYSEARCA|BATS|TSX|LSE|XETR|EURONEXT)/.test(s));
        const mv = syms.map(s => ({ s, q: quotes[s] })).filter(x => Math.abs(x.q.change) >= 2).sort((a, c) => Math.abs(c.q.change) - Math.abs(a.q.change)).slice(0, 10);
        if (!mv.length){ draw(`<p class="xnote">Dnes se žádná z tvých akcií nehýbe o 2 % a víc. 🙂</p>`); return; }
        const rows = await Promise.all(mv.map(async x => {
          let err = 0;
          const [tv, ar] = await Promise.all([
            newsList("symbol=" + encodeURIComponent(x.s)).catch(() => { err++; return []; }),
            articles(x.s).catch(() => { err++; return []; })]);
          // TradingView + Yahoo merged, about the company first; the summary from the best TradingView story
          const fresh = tv.filter(i => Date.now() / 1000 - i.published < 3 * 86400);
          const all = mergeNews(x.s, fresh, ar.filter(a => Date.now() / 1000 - a.published < 3 * 86400));
          all.forEach(y => newsById[y.it.id] = y.it);
          let sd = "", sdId = "";
          for (const y of all.filter(y => !y.it.id.startsWith("y:")).slice(0, 3)){ const t = await story(y.it.id); if (t && relScore(x.s, y.t, t, y.it) >= 2){ sd = t; sdId = y.it.id; break; } }
          const list = all.filter(y => y.it.id !== sdId).slice(0, 4).map(y => y.it);
          return { ...x, list, sd, err: err === 2 };
        }));
        if (rows.every(r => r.err)) throw 0; // nothing loaded at all → show the error, not "no news"
        const tr = await trMany(rows.flatMap(r => [r.sd, ...r.list.map(i => i.title)]));
        let k = 0;
        draw(`<p class="xnote" style="margin-top:0">Akcie z tvých seznamů a portfolií, které se dnes hýbou o 2 % a víc. Klikni na titulek pro krátké shrnutí zprávy.</p>` + rows.map(r => {
          const sd = tr[k++], list = r.list, titles = list.map(() => tr[k++]);
          return `<div class="mover"><div class="top" data-go="${esc(r.s)}">${logoHtml(r.s)}<b>${esc(symOf(r.s)[1])}</b><span class="${cls(r.q.change)}">${sign(r.q.change)} %</span><small style="color:var(--muted)">${esc(r.q.description || "")}</small></div>
            ${r.sd ? `<div class="why" style="margin-top:6px">${esc(sd)}</div>` : list.length ? "" : `<p class="xnote">Žádná čerstvá zpráva – pohyb může být součástí širšího trhu nebo sektoru.</p>`}
            ${list.length ? `<ul class="nws">${list.map((it, j) => newsLi(it, titles[j], newsOpen[it.id])).join("")}</ul>` : ""}</div>`;
        }).join(""));
      } else {
        const items = (await newsList("category=" + newsTab)).slice(0, 30);
        items.forEach(i => newsById[i.id] = i);
        // The 6 newest stories with their summary shown right away (skip one-line flash headlines without text)
        const top = items.slice(0, 12), sds = await Promise.all(top.map(i => story(i.id)));
        const withSd = top.map((it, k) => ({ it, sd: sds[k] })).filter(x => x.sd && x.sd.length > 60).slice(0, 6);
        const rest = items.filter(i => !withSd.some(x => x.it === i)).slice(0, 20);
        const tr = await trMany([...withSd.flatMap(x => [x.it.title, x.sd]), ...rest.map(i => i.title)]);
        let k = 0;
        const sumHtml = withSd.map(x => { const t = tr[k++], d = tr[k++]; const src = x.it.source || (x.it.provider && x.it.provider.name) || "";
          return `<div class="mover"><b style="font-size:13.5px">${esc(t)}</b><div class="m" style="color:var(--muted);font-size:11px">${ago(x.it.published)}${src ? " · " + esc(src) : ""} · <a href="${esc(storyUrl(x.it))}" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:none">zdroj ↗</a></div>
            <div style="margin-top:4px;font-size:12.5px;line-height:1.45;color:#c5cad6">${esc(d)}</div></div>`; }).join("");
        draw(`<p class="xnote" style="margin-top:0">Nejnovější zprávy se shrnutím${newsTab === "economic" ? " (Fed, sazby, makrodata)" : " (Wall Street, indexy, sektory)"}.</p>${sumHtml}
          ${rest.length ? `<div class="heatH">Další titulky</div><ul class="nws">${rest.map(it => newsLi(it, tr[k++], newsOpen[it.id])).join("")}</ul>` : ""}`);
      }
      box.onclick = e => {
        const g = e.target.closest("[data-go]"); if (g){ select(g.dataset.go); b.closest("dialog").close(); return; }
        const h = e.target.closest("[data-nid]"); if (h) toggleNews(h.dataset.nid, re);
      };
    } catch { draw(`<p class="xnote">Zprávy se nepodařilo načíst – zkus to za chvíli.</p>`); }
  }, true);
}
topBtn("news", "Zprávy", "Zprávy z trhů – co hýbe tvými akciemi", openNews);
HOOKS.moreSheet.push(g => chip(g, svgI(SYMI.news) + "<small>Zprávy</small>", false, () => { closeSheet(); openNews(); }));

// =====================================================================
// 26) TODAY – one screen for the morning: movers with the reason, results, macro data, nearest alerts
// =====================================================================
SYMI.today = '<circle cx="10" cy="10" r="3.4"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4"/>';
css.textContent += `
  .tdH { display:flex; justify-content:space-between; align-items:baseline; color:var(--muted); font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.06em; margin:18px 0 4px; }
  .tdR { display:flex; gap:10px; align-items:center; padding:9px 4px; border-bottom:1px solid #ffffff12; cursor:pointer; border-radius:8px; }
  .tdR:hover { background:#ffffff0a; } .tdR:last-child { border-bottom:0; }
  .tdR .m { flex:1; min-width:0; line-height:1.35; } .tdR .m b { font-size:14px; } .tdR .m small { display:block; color:var(--muted); font-size:12px; }
  .tdR .v { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; line-height:1.3; } .tdR .v small { display:block; color:var(--muted); font-size:11.5px; }
  .tdR .logo2 { width:28px; height:28px; }
  .tdI { display:grid; grid-template-columns:repeat(auto-fit, minmax(88px, 1fr)); gap:8px; }
  .tdI button { text-align:left; background:#ffffff0a; border:1px solid #ffffff1c; border-radius:11px; padding:8px 10px; color:var(--text); font:inherit; cursor:pointer; font-variant-numeric:tabular-nums; }
  .tdI small { display:block; color:var(--muted); font-size:11px; } .tdI b { font-size:14px; } .tdI span { font-size:12px; display:block; }
`;
const TD_IDX = ["SP:SPX", "NASDAQ:QQQ", "TVC:VIX", "TVC:US10Y", "FX_IDC:USDCZK", "TVC:USOIL", "TVC:GOLD", "BINANCE:BTCUSDT.P", "BINANCE:ETHUSDT.P"];
HOOKS.extraTickers.push(() => TD_IDX);
const sessOf = q => { const s = String((q || {}).current_session || ""); return /^pre/.test(s) ? "pre" : /^post/.test(s) ? "post" : s === "market" ? "open" : "closed"; };
// Which number matters now: before the open the pre-market move, after the close the after-hours one, otherwise the day
const nowMove = q => { const s = sessOf(q); return s === "pre" ? q.premarket_change : s === "post" && q.postmarket_change != null ? q.postmarket_change : s === "pre" ? null : q.change; };
async function macroLoad(){ if (Date.now() - macroC.at > 10 * 60e3){ const ev = (await pushApi("/macro")).events; macroC = { at: Date.now(), ev }; } return macroC.ev; }
let tdMacro = null, tdAll = false;
function openToday(){
  modal("Dnes", (b, re) => {
    const held = heldSyms(), us = held.concat(list).map(s => quotes[s]).find(q => q && US_EX.test(q.exchange || "") && q.current_session), ses = us ? sessOf(us) : "closed";
    const sesTxt = { pre:"před otevřením · otevírá " + nyAt(570, 0), open:"trh je otevřený · zavírá " + nyAt(usClose(), 0) + (usClose() < 960 ? " (zkrácený den)" : ""), post:"po zavření trhu", closed:"trh je zavřený" + (usDay() === "closed" && nyNow().dow % 6 ? " (svátek v USA)" : "") }[ses];
    const day = new Date().toLocaleDateString("cs-CZ", { weekday:"long", day:"numeric", month:"long" });
    // Movers
    const pool = [...new Set([...held, ...(tdAll ? list : [])])].filter(s => quotes[s] && nowMove(quotes[s]) != null && !/^(TVC|FX|FX_IDC|ECONOMICS|SP|BINANCE|CRYPTO|CAPITALCOM)/.test(s));
    const mv = pool.map(s => ({ s, q: quotes[s], v: nowMove(quotes[s]) })).filter(x => Math.abs(x.v) >= 1).sort((a, c) => Math.abs(c.v) - Math.abs(a.v)).slice(0, 6);
    const why = s => { const n = symNews[s]; if (!newsReady()) return ""; if (!n || (n.busy && !n.sum)) return "Hledám důvod…"; const x = (n.sum || [])[0]; if (x) return x.text.length > 170 ? x.text.slice(0, 168).replace(/\s\S*$/, "") + "…" : x.text; return (n.titles || [])[0] || (n.artTitles || [])[0] || "Žádná čerstvá zpráva o firmě."; };
    // Results and dividends in the next 3 days
    const lim = Date.now() / 1000 + 3 * 86400, today0 = new Date().setHours(0, 0, 0, 0) / 1000, ev = collectEvents(false).filter(e => e.t >= today0 && e.t < lim && (e.held || e.kind === "earn")).slice(0, 8);
    const when = t => { const n = Math.round((new Date(t * 1000).setHours(0, 0, 0, 0) / 1000 - today0) / 86400); return n <= 0 ? "dnes" : n === 1 ? "zítra" : new Date(t * 1000).toLocaleDateString("cs-CZ", { weekday:"long" }); };
    // Alerts by distance from the current price
    const al = alerts.filter(a => a.active && !a.fired && quotes[a.sym] && quotes[a.sym].close != null).map(a => { const px = quotes[a.sym].close, z = a.kind === "zone" ? zoneRange(a) : null, l = a.kind === "zone" ? (z && (inZone(z, px) ? (px - z[0] < z[1] - px ? z[0] : z[1]) : px > z[1] ? z[1] : z[0])) : lineLevel(a); return l ? { a, l, z, dist: (l / px - 1) * 100 } : null; }).filter(Boolean).sort((x, y) => Math.abs(x.dist) - Math.abs(y.dist)).slice(0, 5);
    const flag = { US:"🇺🇸", EU:"🇪🇺", CZ:"🇨🇿" }, mu = (e, x) => x == null ? "–" : String(x).replace(".", ",") + e.unit, md = (tdMacro || []).filter(e => e.t / 1000 >= today0 && e.t / 1000 < today0 + 86400);
    const H = (t, r = "") => `<div class="tdH"><span>${t}</span><span style="text-transform:none;letter-spacing:0;font-weight:400">${r}</span></div>`;
    b.innerHTML = `<p class="xnote" style="margin:0 0 10px">${esc(day)} · ${sesTxt}</p>
      <div class="tdI">${TD_IDX.filter(s => quotes[s] && quotes[s].close != null).map(s => { const q = quotes[s], v = sessOf(q) === "pre" && q.premarket_change != null ? q.premarket_change : q.change; return `<button data-go="${esc(s)}"><small>${esc({ "SP:SPX":"S&P 500", "NASDAQ:QQQ":"Nasdaq", "TVC:US10Y":"USA 10 let", "TVC:USOIL":"Ropa WTI", "TVC:GOLD":"Zlato", "BINANCE:ETHUSDT.P":"Ethereum", "BINANCE:BTCUSDT.P":"Bitcoin", "FX_IDC:USDCZK":"USD/CZK" }[s] || symOf(s)[1])}</small><b>${fmtP(q, q.close)}</b><span class="${cls(v)}">${v != null ? sign(v) + " %" : ""}</span></button>`; }).join("")}</div>
      ${H(ses === "pre" ? "Co se hýbe před otevřením" : ses === "post" ? "Co se hýbe po zavření" : "Co se dnes hýbe", `<label><input type="checkbox" id="tdAll" ${tdAll ? "checked" : ""}> i sledované</label>`)}
      ${mv.length ? mv.map(x => `<div class="tdR" data-go="${esc(x.s)}">${logoHtml(x.s)}<div class="m"><b>${esc(symOf(x.s)[1])}</b>${whoHolds(x.s).length ? ` <span style="font-size:12px">${whoHolds(x.s).map(h => `<span style="color:${pfColor(h.n)}">${esc(h.n)} ${fmt(h.w, 0)} %</span>`).join(" · ")}</span>` : ""}<small>${esc(why(x.s))}</small></div><div class="v"><b class="${cls(x.v)}">${sign(x.v)} %</b></div></div>`).join("") : `<p class="xnote">Žádná ${tdAll ? "" : "z tvých "}akci${tdAll ? "e" : "í"} se nehýbe o 1 % a víc.</p>`}
      ${(() => { const h = pfNames().flatMap(hitRows); return h.length ? H("Velikost pozic") + h.slice(0, 8).map(o => `<div class="tdR" data-dep="${esc(o.n)}">${logoHtml(o.s)}<div class="m"><b>${esc(symOf(o.s)[1])}</b> <span style="font-size:12px;color:${pfColor(o.n)}">${esc(o.n)}</span><small>${o.txt}</small></div></div>`).join("") : ""; })()}
      ${H("Makrodata dnes")}
      ${tdMacro === null ? '<p class="xnote">Načítám…</p>' : tdMacro === false ? '<p class="xnote">Makrodata se nepodařilo načíst.</p>' : md.length ? md.map(e => `<div class="tdR" style="cursor:default"><div class="m"><b>${flag[e.cc] || ""} ${esc(e.name)}</b><small>${new Date(e.t).toLocaleTimeString("cs-CZ", { hour:"numeric", minute:"2-digit" })} · čeká se ${mu(e, e.fc)} · minule ${mu(e, e.prev)}</small></div><div class="v"><b>${e.act != null ? mu(e, e.act) : ""}</b></div></div>`).join("") : '<p class="xnote">Dnes nevychází nic důležitého.</p>'}
      ${H("Výsledky a dividendy, 3 dny")}
      ${ev.length ? ev.map(e => `<div class="tdR" data-go="${esc(e.s)}">${logoHtml(e.s)}<div class="m"><b>${esc(symOf(e.s)[1])}</b>${e.held ? " 💼" : ""}<small>${EV_TXT[e.kind].split(" (")[0]}</small></div><div class="v">${when(e.t)}</div></div>`).join("") : `<p class="xnote">${Object.keys(fund).length ? "V příštích 3 dnech nic." : "Načítám…"}</p>`}
      ${H("Nejbližší alerty")}
      ${al.length ? al.map(x => `<div class="tdR" data-go="${esc(x.a.sym)}">${logoHtml(x.a.sym)}<div class="m"><b>${esc(symOf(x.a.sym)[1])}</b><small>${x.z ? "box " + fmt(x.z[0]) + " – " + fmt(x.z[1]) : (x.a.dir === "above" ? "nad " : "pod ") + fmt(x.l)}${x.a.note ? " · " + esc(x.a.note) : ""}</small></div><div class="v"><b>${fmt(Math.abs(x.dist), 1)} %</b><small>${x.dist >= 0 ? "nad cenou" : "pod cenou"}</small></div></div>`).join("") : '<p class="xnote">Nemáš žádné čekající alerty.</p>'}
      <p class="xnote" style="margin-top:14px">Ceny amerických akcií jsou zpožděné asi o 15 minut.</p>`;
    b.querySelectorAll("[data-go]").forEach(x => x.onclick = () => { const dl = b.closest("dialog"); if (dl) dl.close(); select(x.dataset.go); });
    b.querySelectorAll("[data-dep]").forEach(x => x.onclick = () => openDeposit(x.dataset.dep));
    b.querySelector("#tdAll").onchange = e => { tdAll = e.target.checked; re(); };
    const again = () => { if (b.isConnected){ const y = b.scrollTop; re(); b.scrollTop = y; } };
    if (tdMacro === null || Date.now() - macroC.at > 10 * 60e3){ if (!openToday.mb){ openToday.mb = true; macroLoad().then(x => tdMacro = x, () => tdMacro = false).finally(() => { openToday.mb = false; if (tdMacro) again(); else if (!openToday.failed){ openToday.failed = true; again(); } }); } }
    if (newsReady() && !openToday.nb){ // reasons one after another, so the news servers are not flooded
      const need = mv.map(x => x.s).filter(s => !symNews[s]); if (need.length){ openToday.nb = true; (async () => { for (const s of need) await loadSymNews(s); })().catch(() => {}).finally(() => { openToday.nb = false; again(); }); }
    }
    if (!Object.keys(fund).length && !openToday.fb){ openToday.fb = true; Promise.resolve(loadFund()).finally(again); }
  }, true);
}
topBtn("today", "Dnes", "Dnes – přehled na jedné obrazovce", openToday);

// =====================================================================
// 23) PHONE – bottom tabs (Seznamy / Zprávy / Portfolio / Alerty / Více), stock info page, screen fit
// =====================================================================
const mTabs = el("div", { id:"mTabs" });
const TABS = [["list", "Seznamy", '<path d="M7 5h10M7 10h10M7 15h10M3 5h.5M3 10h.5M3 15h.5"/>', null], ["today", "Dnes", SYMI.today, openToday], ["news", "Zprávy", SYMI.news, openNews], ["pf", "Portfolio", SYMI.portfolio, openPortfolio],
  ["alerts", "Alerty", SYMI.alert, openAlerts], ["more", "Více", '<rect x="3.5" y="3.5" width="5" height="5" rx="1"/><rect x="11.5" y="3.5" width="5" height="5" rx="1"/><rect x="3.5" y="11.5" width="5" height="5" rx="1"/><rect x="11.5" y="11.5" width="5" height="5" rx="1"/>', null]];
let curPage = null;
const markTab = k => mTabs.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.t === k));
const closePage = () => { const d = curPage; curPage = null; if (d) d.close(); };
openPage = d => { closePage(); curPage = d; d.classList.add("page"); d.addEventListener("close", () => { if (curPage === d){ curPage = null; markTab("list"); } }); d.show(); };
TABS.forEach(([k, label, icon, open]) => {
  const b = el("button", { type:"button" }, svgI(icon) + `<span>${label}</span>`); b.dataset.t = k; mTabs.appendChild(b);
  b.onclick = () => {
    if (k === "more") return openMore();
    closeSheet(); closePage();
    if (open){ asPage = true; try { open(); } finally { asPage = false; } }
    else if (b.classList.contains("on")) $("list").scrollTo({ top:0, behavior:"smooth" }); // second tap = back to the top
    markTab(k);
  };
});
document.body.appendChild(mTabs); markTab("list");
function openMore(){
  openSheet(b => {
    sheetH(b, "Nástroje");
    const g = sheetGrid(b, "g3"), skip = ["Portfolio", "Alerty", "Zprávy", "Replay", "Porovnat"]; // in the tabs / only useful on the chart
    HOOKS.moreSheet.forEach(f => f(g));
    [...g.children].forEach(c => { if (skip.includes((c.querySelector("small") || {}).textContent)) c.remove(); });
    chip(g, "⚙<small>Nastavení</small>", false, () => { closeSheet(); openSettings(); });
    const s = window.syncInfo(), bad = /^(Chyba|nenastaveno)/.test(s);
    const p = el("p", { className:"xnote" }, `Synchronizace s počítačem: <b style="color:${bad ? DN : UP}">${esc(s)}</b>`); p.onclick = () => { closeSheet(); openSync(); }; b.appendChild(p);
    if (document.documentElement.classList.contains("gap")) b.appendChild(el("p", { className:"xnote", style:"opacity:.6" }, `Displej ${screen.height} · stránka ${innerHeight} · dokument ${document.documentElement.offsetHeight}`));
  });
}
// The card with price, news and fundamentals (right panel on the computer) as a page on the phone
$("mInfo").onclick = () => {
  const info = $("info"), home = info.parentNode, next = info.nextSibling;
  modal(symOf(current)[1], (b, re, d) => { d.id = "mInfoDlg"; b.appendChild(info); d.addEventListener("close", () => home.insertBefore(info, next)); });
  info.scrollTop = 0;
};
$("mAdd").onclick = () => { if (document.body.classList.toggle("m-add")) $("addInput").focus(); };
// iOS home-screen apps: with a see-through status bar the page can be reported shorter than the screen
const probe = el("div"); probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top)"; document.body.appendChild(probe);
function fitScreen(){
  const top = parseFloat(getComputedStyle(probe).paddingTop) || 0, full = innerHeight > innerWidth ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
  const miss = full - innerHeight, on = !!navigator.standalone && top > 0 && miss > 20 && miss <= top + 12; // more than that = keyboard
  if (miss > top + 12 && navigator.standalone) return;
  document.documentElement.classList.toggle("gap", on); document.documentElement.style.setProperty("--full", full + "px");
}
// The page is then a bit taller than what iOS thinks is visible – never let it scroll away
addEventListener("scroll", () => { if (document.documentElement.classList.contains("gap") && scrollY) scrollTo(0, 0); });
fitScreen(); addEventListener("resize", fitScreen); addEventListener("orientationchange", () => setTimeout(fitScreen, 300));
css.textContent += `
  @media (max-width:760px){
    #toasts { left:12px; right:12px; bottom:auto; top:calc(var(--st) + 8px); } .toast { max-width:none; }
    .ntabs { display:flex; flex-wrap:wrap; }
    .calT { font-size:12.5px; } .calT th, .calT td { white-space:normal; padding-left:4px; padding-right:4px; } .calT th:nth-child(2), .calT td:nth-child(2) { text-align:left; } .calT td .amt, .calT td b { white-space:nowrap; } /* fits the screen instead of scrolling sideways */
    .xt th:first-child, .xt td:first-child { position:sticky; left:0; background:#0b0d12; z-index:1; }
  }
`;

// =====================================================================
// 24) PUSH – alerts and macro news while the app is closed (the user's own Cloudflare Worker checks prices every 2 min)
// =====================================================================
// When push is on, the server decides when an alert fires; the app only shows its state, so nothing is reported twice.
let srv = { run:0, tried:0, missing:[] }, pushSent = store.get("pushSent", null), pushErr = "", pushTimer2 = null, pushUp = false;
const pushOn = () => !!store.get("pushOn", false) && !!proxyOf() && !!store.get("pushKey", "");
const srvOk = () => pushOn() && Date.now() - Math.max(srv.run, (pushSent && pushSent.t) || 0) < 45 * 60e3;
async function pushApi(path, body, base = proxyOf()){
  const key = store.get("pushKey", ""), h = body ? { "Content-Type":"application/json" } : {}; if (key && !/info|macro/.test(path)) h["X-Key"] = key; // info and macro: plain request, so an older worker can answer too
  const r = await fetch(base + path, body ? { method:"POST", headers:h, body: JSON.stringify(body) } : { headers:h });
  let j; try { j = await r.json(); } catch { throw new Error("old"); } // the older worker answers with plain text
  if (!r.ok || j.error) throw new Error(j.error || r.status);
  return j;
}
const pushErrTxt = e => ({ old:"Ve Workeru je ještě starý kód.", "no-kv":"Worker nemá připojené úložiště DATA.", key: !ghToken ? "Na tomto zařízení není zapnutá synchronizace, takže nezná klíč z počítače." : /^Chyba/.test(syncStatus) ? "Synchronizace na tomto zařízení nefunguje: " + syncStatus + "." : "Server má uložený jiný klíč než tvoje zařízení." }[e && e.message] || "Server neodpověděl (" + (e && e.message || e) + ").");
// What the server needs to know about each alert: the price level, the zone, or the line as two points
function pushPayload(){
  const out = [];
  for (const a of alerts){
    if (!a.active) continue;
    const o = { id:a.id, at:a.at || a.id, sym:a.sym, name:symOf(a.sym)[1], kind:a.kind, dir:a.dir, note:a.note || "", fired:!!a.fired, hit:a.hit || 0 };
    if (a.kind === "zone"){ const z = zoneRange(a); if (!z) continue; [o.lo, o.hi] = z; }
    else if (a.kind === "line"){
      const d = store.get("draw:" + a.sym, []).find(x => x.id === a.drawingId); if (!d || !d.pts || !d.pts.length) continue;
      if (d.type === "hline" || d.type === "hray" || d.pts.length < 2) o.lvl = d.pts[0].p;
      else o.seg = [d.pts[0].t, d.pts[0].p, d.pts[1].t, d.pts[1].p, d.type === "trend" || d.type === "infoline"];
    } else o.lvl = a.price;
    out.push(o);
  }
  // Target prices from the notes are watched the same way
  for (const [s, n] of Object.entries(notes)) for (const [k, dir, txt] of [["buy", "below", "tvoje cena pro nákup"], ["sell", "above", "tvoje cena pro prodej"]]){
    const v = n[k], px = (quotes[s] || {}).close; if (v > 0 && px > 0) out.push({ id:"n:" + s + ":" + k, at:v, sym:s, name:symOf(s)[1], kind:"price", dir, note:txt, fired: dir === "above" ? px >= v : px <= v, hit:0, lvl:v });
  }
  const mk = mktSet(), syms = [...new Set(mk.scope === "all" ? [...heldSyms(), ...allItems()] : heldSyms())].filter(s => US_EX.test(symOf(s)[0])).sort();
  // Weights for "whose stock it is" and for the size limits: only names, weights and today's price, never amounts
  const pf = pfNames().map(n => { const x = pfWeights(n); return x ? { n, ...limOf(n), h: Object.keys(x.w).filter(s => US_EX.test(symOf(s)[0])).map(s => [s, +x.w[s].toFixed(3), quotes[s].close, (targets[n] || {})[s] || 0]) } : null; }).filter(Boolean);
  return { alerts: out, macro: store.get("pushMacro", { morning:true, result:true }), mkt: { ...mk, watch: syms.map(s => [s, symOf(s)[1]]), pf } };
}
const mktSet = () => ({ moves:true, results:true, open:true, close:true, thr:5, scope:"held", ...store.get("pushMkt", {}) }); // big moves, results, pre-open summary
// Compare without the state (dir/fired/hit) – that belongs to the server
// Weights move with every price – the server recalculates them itself, so only a changed position, target or limit is sent again
const pushSig = p => JSON.stringify([p.alerts.map(({ dir, fired, hit, ...x }) => x), p.macro, { ...p.mkt, pf: pfNames().map(n => [n, limOf(n), targets[n] || 0, Object.entries(portfolios[n]).map(([s, h]) => [s, h.qty])]) }]);
const pfReady = () => pfNames().every(n => !Object.keys(portfolios[n]).length || pfWeights(n)); let pfWait = 0;
async function pushSend(force){
  if (!pushOn() || !syncReady) return;
  if (!pfReady() && pfWait++ < 8) return; // wait for the prices; a stock without one must not block it forever
  const p = pushPayload(), sig = pushSig(p); if (!force && pushSent && pushSent.sig === sig) return;
  try { await pushApi("/push/alerts", p); pushSent = { sig, t: Date.now() }; store.set("pushSent", pushSent); pushErr = ""; }
  catch (e) { pushErr = pushErrTxt(e); }
}
const pushSoon = () => { clearTimeout(pushTimer2); pushTimer2 = setTimeout(() => pushSend(), 3000); };
// Take over what the server has already reported
async function pushPull(){
  if (!pushOn() || Date.now() - srv.tried < 50e3) return;
  srv.tried = Date.now();
  try {
    const s = await pushApi("/push/state"); srv = { ...srv, run: s.run || 0, missing: s.missing || [], devices: s.devices, names: s.names, alerts: s.alerts, lim: !!s.lim, day: !!s.day }; pushErr = ""; if (s.devices) keyWorks();
    if (s.mkt === false && Date.now() - (pushPull.mk || 0) > 5 * 60e3){ pushPull.mk = Date.now(); pushSend(true); } // the Worker was just updated: give it the settings the old code did not keep
    let ch = false;
    for (const a of alerts){
      const x = s.a[a.id]; if (!a.active || !x || x.at !== (a.at || a.id)) continue;
      if (!!a.fired === !!x.fired && a.dir === x.dir && (a.hit || 0) === (x.hit || 0)) continue;
      if (!pushUp && x.hit > (a.hit || 0) && Date.now() - x.hit < 6 * 60e3) notify(`${symOf(a.sym)[1]}: alert spuštěn`, `Cena ${fmt(x.px)}${a.note ? " · " + a.note : ""}`); // this device has no push
      a.fired = !!x.fired; a.dir = x.dir; if (x.hit){ a.hit = x.hit; a.hitPrice = x.px; } ch = true;
    }
    if (ch){ origSet("alerts", alerts); drawVer++; } // not a change made by the user → must not win the sync
    return ch;
  } catch (e) { pushErr = pushErrTxt(e); if (e.message === "key" && keyBack()) srv.tried = 0; }
}
HOOKS.afterQuotes.push(async () => { if (pushOn()){ await pushPull(); await pushSend(); } if (!srvOk()) checkAlerts(); });

const pushCan = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const mySub = async () => { try { const r = await navigator.serviceWorker.getRegistration(); return r && await r.pushManager.getSubscription(); } catch { return null; } };
const devName = () => /iPhone|iPad/.test(navigator.userAgent) ? "iPhone" : /Android/.test(navigator.userAgent) ? "Android" : "Počítač";
// All devices share one key (through the sync). The one that the server really accepted is kept on the side ("pushKeyOk",
// this device only), so a wrong key brought by the sync is put right again.
const keyWorks = () => { const k = store.get("pushKey", ""); if (k && store.get("pushKeyOk", "") !== k) origSet("pushKeyOk", k); };
const keyBack = () => { const ok = store.get("pushKeyOk", ""); if (!ok || ok === store.get("pushKey", "")) return false; store.set("pushKey", ok); return true; };
const keyDrop = () => { localStorage.removeItem("pushKey"); localStorage.removeItem("pushKeyOk"); delete keyStamps.pushKey; saveStamps(); };
async function pushSync(){ // get the newest data; false = the sync does not work here
  if (!ghToken) return false;
  await pull(true); if (frozen) throw new Error("Načetla se novější data, aplikace se obnoví. Pak klikni na Zapnout ještě jednou.");
  return !/^Chyba/.test(syncStatus);
}
async function pushRegister(sub){
  const send = () => pushApi("/push/sub", { sub: sub.toJSON(), name: devName() });
  if (!store.get("pushKey", "")) await pushSync();
  let made = false;
  if (!store.get("pushKey", "")){ store.set("pushKey", [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, "0")).join("")); made = true; }
  try { await send(); } catch (e) {
    if (e.message !== "key") throw e;
    if (!made && keyBack()) { try { await send(); keyWorks(); return; } catch (e2) { if (e2.message !== "key") throw e2; } }
    keyDrop(); // never keep a refused key – the sync would spread it
    if (!await pushSync() || !store.get("pushKey", "")) throw e;
    try { await send(); } catch (e2) { if (e2.message === "key") keyDrop(); throw e2; }
  }
  keyWorks();
}
async function pushEnable(){
  if (await Notification.requestPermission() !== "granted") throw new Error("Oznámení nejsou povolená – povol je v nastavení zařízení.");
  if (syncing) await syncing;
  const { vapid } = await pushApi("/push/info");
  const reg = await navigator.serviceWorker.ready, raw = Uint8Array.from(atob(vapid.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  let sub = await reg.pushManager.getSubscription();
  if (sub && String(new Uint8Array(sub.options.applicationServerKey || new ArrayBuffer(0))) !== String(raw)){ await sub.unsubscribe(); sub = null; } // made for an older server key
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey: raw });
  await pushRegister(sub);
  store.set("pushOn", true); pushUp = true; await pushSend(true);
}
async function pushDisable(){
  const sub = await mySub(); if (!sub) return;
  const r = await pushApi("/push/sub", { sub: sub.toJSON(), remove:true });
  await sub.unsubscribe(); pushUp = false; if (!r.devices) store.set("pushOn", false); // nobody left → the app checks prices itself again
}
const PUSH_STEPS = `<ol style="margin:6px 0 8px;padding-left:20px;line-height:1.6">
  <li>Na <a href="https://dash.cloudflare.com" target="_blank" rel="noopener" style="color:var(--accent)">dash.cloudflare.com</a> otevři <b>Workers KV</b> (v nabídce Storage &amp; databases) a vytvoř úložiště (<b>Create instance</b>), název třeba <b>charts</b>.</li>
  <li>Otevři svůj Worker <b>charts-news → Bindings → Add binding → KV namespace</b>. Variable name napiš přesně <b>DATA</b>, vyber úložiště charts a ulož.</li>
  <li><b>Edit code</b>: smaž starý kód, vlož nový a dej <b>Deploy</b>. <button class="xbtn" id="pxCopy">Kopírovat nový kód</button></li>
  <li><b>Settings → Triggers → Cron Triggers</b> (Add) a vlož <b>*/2 * * * *</b> (kontrola každé 2 minuty).</li>
  <li>Vrať se sem a dej <b>Zkusit znovu</b>.</li></ol>`;
async function pushBox(box, relist){
  const draw = h => { box.innerHTML = `<div class="why" style="font-size:13px"><b>📲 Oznámení při zavřené aplikaci</b><br>${h}</div>`; };
  const again = () => pushBox(box, relist);
  if (!proxyOf()) return draw("Nejdřív je potřeba Cloudflare Worker – nastavíš ho v okně Zprávy.");
  draw("Zjišťuji stav…");
  const copyBtn = () => { const c = box.querySelector("#pxCopy"); if (c) c.onclick = async () => { try { await navigator.clipboard.writeText(await (await fetch("cloudflare-news-proxy.js", { cache:"no-cache" })).text()); c.textContent = "✓ Zkopírováno"; } catch { window.open("cloudflare-news-proxy.js"); } }; };
  let ver = 0; const info = () => pushApi("/push/info").then(x => ver = x.v || 0);
  try { await info().catch(e => { if (!(e instanceof TypeError)) throw e; return new Promise(r => setTimeout(r, 1200)).then(info); }); } catch (e) { // one retry when the connection drops
    draw(`${esc(pushErrTxt(e))} ${/old|no-kv/.test(e.message) ? `Jednorázové nastavení (asi 5 minut):${PUSH_STEPS}` : ""}<button class="xbtn" id="pxAgain">Zkusit znovu</button> <span id="pxMsg"></span>`);
    box.querySelector("#pxAgain").onclick = again;
    copyBtn();
    return;
  }
  if (!pushCan()) return draw("Tady oznámení nejdou zapnout. Na iPhonu fungují jen v aplikaci přidané na plochu (iOS 16.4 a novější).");
  const sub = pushOn() && await mySub(); pushUp = !!sub; srv.tried = 0; if (await pushPull() && relist && box.isConnected) return relist(); // the list above shows the state too
  const k = mktSet();
  const m = store.get("pushMacro", { morning:true, result:true }), waiting = pushOn() && srv.alerts > 0 && pushSent && Date.now() - pushSent.t > 6 * 60e3 && Date.now() - srv.run > 45 * 60e3;
  draw(`${sub ? `✅ Na tomto zařízení zapnuto${srv.devices > 1 ? ` (celkem zařízení: ${srv.devices})` : ""}.` : "Server hlídá ceny každé 2 minuty a pošle oznámení, i když je aplikace zavřená. Zapni zvlášť na mobilu i na počítači."}
    ${srv.names && srv.names.length ? `<br><small style="color:var(--muted)">Přihlášená zařízení: ${srv.names.map(esc).join(", ")}</small>` : ""}
    ${srv.run && pushOn() ? `<br><small style="color:var(--muted)">Server hlídá ${srv.alerts} cen (alerty a cílové ceny z poznámek), poslední záznam ${new Date(srv.run).toLocaleTimeString("cs-CZ", { hour:"numeric", minute:"2-digit" })}</small>` : ""}
    ${waiting ? `<br><span style="color:${DN}">⚠️ Server ceny nekontroluje – zkontroluj ve Workeru Cron Trigger */2 * * * *.</span>` : ""}
    ${pushErr && pushOn() ? `<br><span style="color:${DN}">⚠️ ${esc(pushErr)}</span>` : ""}
    ${srv.missing.length && pushOn() ? `<br><small style="color:var(--muted)">Bez ceny na serveru: ${srv.missing.map(s => esc(symOf(s)[1])).join(", ")}</small>` : ""}
    <div class="xrow" style="margin:8px 0 4px">${sub ? '<button class="xbtn" id="pxTest">Poslat zkušební</button><button class="xbtn" id="pxOff">Vypnout tady</button>' : '<button class="primary" id="pxOn">Zapnout na tomto zařízení</button>'}</div>
    ${pushOn() ? `<label style="display:block;margin-top:6px"><input type="checkbox" id="pxM" ${m.morning ? "checked" : ""}> Ráno přehled, jaká makrodata dnes vyjdou</label>
    <label style="display:block;margin-top:4px"><input type="checkbox" id="pxR" ${m.result ? "checked" : ""}> Výsledek hned po zveřejnění (inflace, sazby, zaměstnanost…)</label>` : ""}
    ${pushOn() && ver >= 3 && ver < 6 ? `<div style="margin-top:8px">🆕 Je tu nový kód pro Worker: ${ver < 5 ? "v oznámení bude, čí akcie to je, server bude hlídat i velikost pozic a" : "server"} po zavření trhu pošle, jak dopadla tvoje portfolia. <button class="xbtn" id="pxCopy">Kopírovat nový kód</button></div>` : ""}
    ${pushOn() ? (ver >= 3 ? `<div class="heatH">Moje akcie (americké)</div>
    <label style="display:block;margin-top:4px"><input type="checkbox" data-mk="moves" ${k.moves ? "checked" : ""}> Velký pohyb o <select data-mk="thr" style="padding:2px 4px;font-size:13px">${[3, 5, 7, 10].map(n => `<option ${n === +k.thr ? "selected" : ""}>${n}</option>`).join("")}</select> % a víc, i s důvodem</label>
    <label style="display:block;margin-top:4px"><input type="checkbox" data-mk="results" ${k.results ? "checked" : ""}> Výsledky firem hned po zveřejnění</label>
    <label style="display:block;margin-top:4px"><input type="checkbox" data-mk="open" ${k.open ? "checked" : ""}> Souhrn půl hodiny před otevřením trhu</label>
    <label style="display:block;margin-top:4px"><input type="checkbox" data-mk="close" ${k.close ? "checked" : ""}> Po zavření trhu: jak dopadla portfolia (v %)</label>
    <label style="display:block;margin-top:4px">Hlídat <select data-mk="scope" style="padding:2px 4px;font-size:13px"><option value="held" ${k.scope === "held" ? "selected" : ""}>jen akcie v portfoliu</option><option value="all" ${k.scope === "all" ? "selected" : ""}>portfolio i všechny seznamy</option></select></label>`
    : `<div style="margin-top:10px">🆕 <b>Velké pohyby a výsledky firem</b> začnou chodit, až do Workeru vložíš nový kód: Cloudflare → charts-news → <b>Edit code</b>, smaž starý, vlož nový, <b>Deploy</b>. <button class="xbtn" id="pxCopy">Kopírovat nový kód</button></div>`) : ""}
    <span id="pxMsg"></span>`);
  copyBtn();
  const msg = t => { const s = box.querySelector("#pxMsg"); if (s) s.innerHTML = "<br>" + esc(t); };
  const help = e => { // a refused key: either the sync does not work here, or the server remembers an old key
    if (e.message !== "key") return;
    const s = box.querySelector("#pxMsg"), noSync = !ghToken || /^Chyba/.test(syncStatus);
    s.innerHTML = `<br><span style="color:${DN}">⚠️ ${esc(pushErrTxt(e))}</span>` + (noSync ? `<br><button class="xbtn" id="pxSync" style="margin-top:6px">Otevřít synchronizaci</button>`
      : `<br>Na počítači otevři Charts, dej F5, v Alertech Zapnout a pak to tu zkus znovu. Když to odmítne i počítač: v Cloudflare otevři <b>Workers KV → charts → KV Pairs</b>, smaž řádek <b>auth</b>, počkej minutu a zapni to nejdřív na počítači a pak na mobilu.`);
    const o = box.querySelector("#pxSync"); if (o) o.onclick = openSync;
  };
  const on = (id, f) => { const x = box.querySelector(id); if (x) x.onclick = async () => { x.disabled = true; try { await f(); } catch (e) { x.disabled = false; msg(/^(old|no-kv|key|\d+)$/.test(e.message) ? pushErrTxt(e) : e.message); help(e); } }; };
  on("#pxOn", async () => { await pushEnable(); await again(); });
  on("#pxOff", async () => { await pushDisable(); await again(); });
  on("#pxTest", async () => { const r = await pushApi("/push/test", {}), bad = r.res.filter(x => x.status >= 300); msg(bad.length ? "Nedoručeno: " + bad.map(x => `${x.name} (${x.status})`).join(", ") : "Odesláno, za chvíli přijde oznámení."); box.querySelector("#pxTest").disabled = false; });
  const sv = () => { store.set("pushMacro", { morning: box.querySelector("#pxM").checked, result: box.querySelector("#pxR").checked }); pushSoon(); };
  box.querySelectorAll("[data-mk]").forEach(x => x.onchange = () => { store.set("pushMkt", { ...mktSet(), [x.dataset.mk]: x.type === "checkbox" ? x.checked : x.dataset.mk === "thr" ? +x.value : x.value }); pushSoon(); });
  ["#pxM", "#pxR"].forEach(i => { const x = box.querySelector(i); if (x) x.onchange = sv; });
}
// The push also shows inside an open app; a tap on it opens that chart
if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", e => {
  const d = e.data || {};
  if (d.push){ toast(`<b>${esc(d.push.title)}</b><br>${esc(d.push.body).replace(/\n/g, "<br>")}`, 20000); beep(); srv.tried = 0; pushPull(); }
  if (d.go && d.go.includes(":")) select(d.go);
  if (d.go === "today") openToday();
});
{
  const go = new URLSearchParams(location.search).get("sym");
  if (go === "today"){ history.replaceState(null, "", location.pathname); setTimeout(openToday, 0); }
  if (go && /^[A-Z0-9_]+:[A-Z0-9._!-]+$/i.test(go)){ history.replaceState(null, "", location.pathname); setTimeout(() => select(go), 0); }
}
mySub().then(async s => { pushUp = !!s && pushOn(); if (pushUp) try { if (syncing) await syncing; await pushApi("/push/sub", { sub: s.toJSON(), name: devName() }); keyWorks(); } catch (e) { if (e.message === "key") keyBack(); } }); // the address can change over time

// ----- Macro calendar (from the worker) in the Calendar window -----
let macroC = { at:0, ev:[] };
async function macroBox(box){
  if (!proxyOf()) return;
  const flag = { US:"🇺🇸", EU:"🇪🇺", CZ:"🇨🇿" }, v = (e, x) => x == null ? "–" : String(x).replace(".", ",") + e.unit;
  try {
    await macroLoad();
    const day = t => new Date(t).toLocaleDateString("cs-CZ", { weekday:"short", day:"numeric", month:"numeric" }), today = day(Date.now());
    const ev = macroC.ev, first = ev.filter(e => e.t > Date.now() - 864e5 && e.t < Date.now() + 7 * 864e5);
    const row = e => `<tr${e.t < Date.now() ? ' style="opacity:.75"' : ""}><td>${day(e.t) === today ? "<b>dnes</b>" : day(e.t)} ${new Date(e.t).toLocaleTimeString("cs-CZ", { hour:"numeric", minute:"2-digit" })}</td><td>${flag[e.cc] || ""} ${esc(e.name)}</td><td><b>${v(e, e.act)}</b></td><td>${v(e, e.fc)}</td><td>${v(e, e.prev)}</td></tr>`;
    box.innerHTML = `<details class="more" open><summary>Makrodata (7 dní)</summary>${first.length ? `<table class="xt calT"><thead><tr><th>Kdy</th><th>Údaj</th><th>Výsledek</th><th>Čeká se</th><th>Minule</th></tr></thead><tbody>${first.map(row).join("")}</tbody></table>` : '<p class="xnote">Žádná důležitá data.</p>'}</details><div class="heatH">Výsledky a dividendy</div>`;
  } catch (e) { macroC.at = 0; box.innerHTML = `<p class="xnote">${e.message === "old" ? "Makrodata tu budou, až do Cloudflare Workeru vložíš nový kód (okno Alerty → Oznámení při zavřené aplikaci)." : "Makrodata se nepodařilo načíst."}</p>`; }
}

// =====================================================================
// 25) PORTFOLIO RISK – what moves together, biggest risks, market drop (Yahoo daily closes, last year)
// =====================================================================
SYMI.risk = '<path d="M10 3l7.5 13h-15z"/><path d="M10 8v4M10 14v.2"/>';
const YH_EX = { XETR:".DE", FWB:".F", LSE:".L", PSECZ:".PR", TSX:".TO", SIX:".SW", GPW:".WA", VIE:".VI", HKEX:".HK", TSE:".T", MIL:".MI", BME:".MC", OMXSTO:".ST", OMXCOP:".CO", OSL:".OL" };
function yhSym(s){
  const [ex, t] = symOf(s); if (US_EX.test(ex)) return t.replace(/\./g, "-");
  if (YH_EX[ex]) return t.replace(/\./g, "-") + YH_EX[ex];
  if (ex === "EURONEXT"){ const c = (quotes[s] || {}).currency === "EUR" ? ({ Netherlands:".AS", France:".PA", Belgium:".BR", Portugal:".LS" })[(fund[s] || {}).country] : null; return c ? t + c : null; }
  const c = /^(BINANCE|BYBIT|COINBASE|KRAKEN|BITSTAMP|OKX|CRYPTO)$/.test(ex) && t.match(/^([A-Z0-9]+?)USD[TC]?(\.P)?$/); return c ? c[1] + "-USD" : null;
}
let riskPx = {}, riskAt = 0; // yahoo symbol → { day: close }
async function loadRisk(ys){
  if (Date.now() - riskAt > 6 * 36e5) riskPx = {};
  const want = ys.filter(y => !riskPx[y]), parts = []; for (let i = 0; i < want.length; i += 15) parts.push(want.slice(i, i + 15));
  await Promise.all(parts.map(async p => {
    const r = await nf(`https://query2.finance.yahoo.com/v8/finance/spark?range=1y&interval=1d&symbols=${encodeURIComponent(p.join(","))}`); if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    p.forEach(y => { const x = j[y], o = {}; if (x && x.timestamp && x.close) x.timestamp.forEach((t, i) => { if (x.close[i] > 0) o[new Date(t * 1000).toISOString().slice(0, 10)] = x.close[i]; }); riskPx[y] = o; });
  }));
  riskAt = Date.now();
}
// rows: [{ sym, w, px:{day:close} }], mkt: {day:close} → all the numbers (w = share of the portfolio, sums to 1)
function riskCalc(rows, mkt){
  const days = Object.keys(mkt).sort(), n = rows.length; // S&P trading days; a missing day keeps the last price
  const ret = px => { let last = null; const c = days.map(d => px[d] != null ? (last = px[d]) : last); return days.slice(1).map((_, i) => c[i] != null && c[i + 1] != null ? c[i + 1] / c[i] - 1 : null); };
  const R = rows.map(r => ret(r.px)), M = ret(mkt);
  const cov = (a, b) => { let k = 0, sa = 0, sb = 0, s = 0; for (let i = 0; i < a.length; i++) if (a[i] != null && b[i] != null){ k++; sa += a[i]; sb += b[i]; s += a[i] * b[i]; } return k > 40 ? (s - sa * sb / k) / (k - 1) : null; };
  const corr = (a, b) => { const A = a.map((x, i) => b[i] == null ? null : x), B = b.map((x, i) => a[i] == null ? null : x), c = cov(A, B), va = cov(A, A), vb = cov(B, B); return c != null && va > 0 && vb > 0 ? c / Math.sqrt(va * vb) : 0; };
  const P = M.map((_, i) => { let s = 0, w = 0; R.forEach((r, k) => { if (r[i] != null){ s += r[i] * rows[k].w; w += rows[k].w; } }); return w > 0.5 ? s / w : null; });
  const vp = cov(P, P), vm = cov(M, M), C = R.map((a, i) => R.map((b, j) => i === j ? 1 : 0));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) C[i][j] = C[j][i] = corr(R[i], R[j]);
  const share = R.map((r, i) => { const c = cov(r, P); return c != null && vp ? rows[i].w * c / vp : null; }), sum = share.reduce((a, x) => a + (x || 0), 0) || 1;
  let q = 0; rows.forEach((a, i) => rows.forEach((b, j) => { q += a.w * b.w * C[i][j]; }));
  // Groups: join the two most similar groups while their average correlation is at least 0.55
  let G = rows.map((_, i) => [i]); const avg = (a, b) => { let s = 0; a.forEach(i => b.forEach(j => { s += C[i][j]; })); return s / (a.length * b.length); };
  for (;;){ let best = 0.55, at = null; for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++){ const c = avg(G[i], G[j]); if (c >= best){ best = c; at = [i, j]; } } if (!at) break; G[at[0]] = G[at[0]].concat(G[at[1]]); G.splice(at[1], 1); }
  const groups = G.filter(g => g.length > 1).map(g => { let s = 0, k = 0; g.forEach((i, x) => g.slice(x + 1).forEach(j => { s += C[i][j]; k++; })); return { syms: g.sort((a, b) => rows[b].w - rows[a].w).map(i => rows[i].sym), w: g.reduce((a, i) => a + rows[i].w, 0), corr: s / k }; }).sort((a, b) => b.w - a.w);
  let v = 1, top = 1, dd = 0, worst = null; P.forEach((x, i) => { if (x == null) return; v *= 1 + x; top = Math.max(top, v); dd = Math.min(dd, v / top - 1); if (!worst || x < worst.x) worst = { x, d: days[i + 1] }; });
  return { vol: vp ? Math.sqrt(vp * 252) : null, volM: vm ? Math.sqrt(vm * 252) : null, beta: vm && vp ? cov(P, M) / vm : null, bets: q > 0 ? 1 / q : null, share: share.map(x => x == null ? null : x / sum), groups, dd, worst };
}
function openRisk(view){
  let busy = false, err = "", drop = 20;
  modal("Rizika portfolia", (b, re) => {
    const names = pfNames(); if (view !== "Vše" && !portfolios[view]) view = "Vše"; const sel = view === "Vše" ? names : [view];
    const all = [...new Set(sel.flatMap(n => Object.keys(portfolios[n])))].map(s => posOf(s, sel)).filter(p => p && p.valueCZK > 0).sort((a, c) => c.valueCZK - a.valueCZK), tot = all.reduce((a, r) => a + r.valueCZK, 0);
    const head = `<div class="xrow">${["Vše", ...names].map(n => `<button class="xbtn" data-v="${esc(n)}" style="${n === view ? "border-color:var(--accent);color:var(--accent)" : ""}">${esc(n)}</button>`).join("")}</div>`;
    const wire = () => { b.querySelectorAll("[data-v]").forEach(x => x.onclick = () => { view = x.dataset.v; re(); }); b.querySelectorAll("[data-dr]").forEach(x => x.onclick = () => { drop = +x.dataset.dr; re(); }); };
    if (!all.length){ b.innerHTML = head + '<p class="xnote">V tomto portfoliu nejsou pozice s cenou.</p>'; return wire(); }
    if (!proxyOf()){ b.innerHTML = head + '<p class="xnote">Historie cen se načítá přes Cloudflare Worker – nastavíš ho v okně Zprávy.</p>'; return wire(); }
    const ys = ["SPY", ...new Set(all.map(p => yhSym(p.sym)).filter(Boolean))];
    if (err || ys.some(y => !riskPx[y]) || Date.now() - riskAt > 6 * 36e5){
      b.innerHTML = head + `<p class="xnote">${err ? "Historii cen se nepodařilo načíst – zkus to za chvíli." : "Načítám historii cen za poslední rok…"}</p>`; wire();
      if (!busy && !err){ busy = true; loadRisk(ys).catch(e => { err = String(e); }).finally(() => { busy = false; if (b.isConnected) re(); }); }
      err = ""; return;
    }
    const enough = p => Object.keys(riskPx[yhSym(p.sym)] || {}).length > 60, use = all.filter(enough), miss = all.filter(p => !enough(p)), ut = use.reduce((a, p) => a + p.valueCZK, 0);
    if (!use.length || !Object.keys(riskPx.SPY).length){ b.innerHTML = head + '<p class="xnote">Pro tyhle pozice není k dispozici historie cen.</p>'; return wire(); }
    const k = riskCalc(use.map(p => ({ sym:p.sym, w:p.valueCZK / ut, px:riskPx[yhSym(p.sym)] })), riskPx.SPY), nm = s => esc(symOf(s)[1]), P = (x, d = 0) => x == null ? "–" : fmt(x * 100, d) + " %";
    const sec = {}; all.forEach(p => { const x = (fund[p.sym] || {}).sector, n = SECT[x] || x; if (n) sec[n] = (sec[n] || 0) + p.valueCZK / tot; }); const s1 = Object.entries(sec).sort((a, c) => c[1] - a[1])[0];
    const g = k.groups[0], top5 = all.slice(0, 5).reduce((a, p) => a + p.valueCZK, 0) / tot, notes = [];
    if (g && g.w >= 0.25) notes.push(`<b>${P(g.w)} portfolia se hýbe společně:</b> ${g.syms.slice(0, 8).map(nm).join(", ")}${g.syms.length > 8 ? " a další" : ""}. Když klesne jedna, většinou klesají i ostatní.`);
    if (all[0].valueCZK / tot >= 0.15) notes.push(`<b>${nm(all[0].sym)} tvoří ${P(all[0].valueCZK / tot)} portfolia.</b> Pokles o 30 % by stál ${czk(all[0].valueCZK * 0.3)}.`);
    if (s1 && s1[1] >= 0.35) notes.push(`<b>${esc(s1[0])}: ${P(s1[1])} portfolia</b> v jednom sektoru.`);
    if (k.beta > 1.25) notes.push(`<b>Kolísá víc než trh:</b> když S&P 500 klesl o 1 %, portfolio klesalo v průměru o ${fmt(k.beta, 1)} %.`);
    const risky = use.map((p, i) => ({ p, w: p.valueCZK / ut, s: k.share[i] })).filter(x => x.s != null).sort((a, c) => c.s - a.s).slice(0, 10), mx = Math.max(...risky.map(x => Math.max(x.s, x.w)), 0.01);
    b.innerHTML = head + `<div class="xsum"><div><small>Chová se jako</small><b>${k.bets ? fmt(k.bets, 1) : "–"} nezávislých pozic</b><small>ve skutečnosti ${use.length}</small></div>
      <div><small>Roční kolísání</small><b>±${P(k.vol)}</b><small>S&P 500 ±${P(k.volM)}</small></div>
      <div><small>Největší propad za rok</small><b class="dn">${P(k.dd)}</b><small>nejhorší den ${k.worst ? P(k.worst.x, 1) + " (" + new Date(k.worst.d).toLocaleDateString("cs-CZ", { day:"numeric", month:"numeric" }) + ")" : "–"}</small></div>
      <div><small>Největších 5 pozic</small><b>${P(top5)}</b></div></div>
      ${notes.length ? `<div class="why">${notes.map(x => `<div style="margin:4px 0">⚠️ ${x}</div>`).join("")}</div>` : '<div class="why">✅ Žádná velká koncentrace: nic nepřekračuje hranice, které tu hlídám.</div>'}
      <div class="heatH">Kdyby trh klesl</div><div class="xrow">${[10, 20, 35].map(d => `<button class="xbtn" data-dr="${d}" style="${d === drop ? "border-color:var(--accent);color:var(--accent)" : ""}">S&P 500 −${d} %</button>`).join("")}</div>
      <p style="margin:4px 0 12px">Portfolio by podle minulého roku kleslo asi o <b class="dn">${P(Math.min(1, k.beta * drop / 100))}</b>, tedy o <b class="dn">${czk(Math.min(1, k.beta * drop / 100) * ut)}</b>.</p>
      <div class="heatH">Co se hýbe společně</div>${k.groups.length ? `<table class="xt"><thead><tr><th>Skupina</th><th>Podíl</th><th>Korelace</th></tr></thead><tbody>${k.groups.slice(0, 8).map(x => `<tr><td style="white-space:normal">${x.syms.map(nm).join(", ")}</td><td><b>${P(x.w)}</b></td><td>${fmt(x.corr, 2)}</td></tr>`).join("")}</tbody></table>` : '<p class="xnote">Žádné akcie se nehýbou výrazně společně.</p>'}
      <div class="heatH">Kdo dělá nejvíc rizika</div><table class="xt"><thead><tr><th>Akcie</th><th>Podíl portfolia</th><th>Podíl na riziku</th></tr></thead><tbody>${risky.map(x => `<tr><td><b>${nm(x.p.sym)}</b></td><td>${P(x.w)}</td><td><div style="display:flex;align-items:center;gap:8px"><i style="display:block;height:8px;border-radius:4px;width:${Math.max(2, x.s / mx * 110)}px;background:${x.s > x.w * 1.3 ? DN : "var(--accent)"}"></i>${P(x.s)}</div></td></tr>`).join("")}</tbody></table>
      <p class="xnote">Počítáno z denních cen za poslední rok a z dnešních vah, v měně akcie (bez vlivu kurzu koruny). Korelace 1 = hýbou se úplně stejně, 0 = nezávisle. Červeně: akcie nese aspoň o třetinu víc rizika, než kolik má v portfoliu místa. Je to popis minulosti, ne předpověď.${miss.length ? `<br>Bez historie cen, ve výpočtu chybí: ${miss.map(p => nm(p.sym)).join(", ")} (${P(1 - ut / tot)} portfolia).` : ""}</p>`;
    wire();
  }, true);
  loadFund();
}
topBtn("risk", "Rizika", "Rizika portfolia – co se hýbe společně", () => openRisk(pfView));
HOOKS.moreSheet.push(g => chip(g, svgI(SYMI.risk) + "<small>Rizika</small>", false, () => { closeSheet(); openRisk(pfView); }));

// =====================================================================
// 27) PORTFOLIOS SIDE BY SIDE – the same stock in every account: weight and profit; what one has and another does not
// =====================================================================
css.textContent += `
  .cmpW { overflow:auto; } .cmpW th:first-child, .cmpW td:first-child { position:sticky; left:0; background:#10141d; z-index:1; }
  .cmpW td small { display:block; font-size:11px; } .cmpW td.hi { background:#e0b84a1f; } .cmpW th[data-sort] { cursor:pointer; }
  .cmpS { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:8px; margin-bottom:12px; }
  .cmpS > div { border:1px solid #ffffff1c; background:#ffffff0a; border-radius:11px; padding:9px 11px; font-size:12.5px; line-height:1.5; font-variant-numeric:tabular-nums; } .cmpS b.v { font-size:16px; }
`;
function openPfCompare(){
  let only = false, sort = null;
  modal("Portfolia vedle sebe", (b, re) => {
    const names = pfNames().filter(n => Object.keys(portfolios[n]).length);
    if (names.length < 2){ b.innerHTML = '<p class="xnote">Na srovnání jsou potřeba aspoň dvě portfolia s pozicemi.</p>'; return; }
    if (!names.includes(sort)) sort = names[0];
    const P = {}; let wait = 0;
    names.forEach(n => { const l = Object.keys(portfolios[n]).map(s => posOf(s, [n])); wait += l.filter(p => !p || p.valueCZK == null).length; const ps = l.filter(p => p && p.valueCZK != null), sum = f => ps.reduce((a, p) => a + (p[f] || 0), 0);
      P[n] = { by: Object.fromEntries(ps.map(p => [p.sym, p])), v: sum("valueCZK"), c: sum("costCZK"), d: sum("dayCZK"), k: ps.length }; });
    const w = (n, s) => P[n].by[s] ? P[n].by[s].valueCZK / P[n].v * 100 : 0, gap = s => { const x = names.map(n => w(n, s)); return Math.max(...x) - Math.min(...x); };
    const all = [...new Set(names.flatMap(n => Object.keys(P[n].by)))], rows = all.filter(s => !only || gap(s) >= 3).sort((a, c) => w(sort, c) - w(sort, a) || gap(c) - gap(a));
    const lone = names.map(n => ({ n, l: all.filter(s => P[n].by[s] && names.every(m => m === n || !P[m].by[s])) })).filter(x => x.l.length), miss = names.map(n => ({ n, l: all.filter(s => !P[n].by[s] && names.every(m => m === n || P[m].by[s])) })).filter(x => x.l.length && names.length > 2);
    const nm = l => l.map(s => esc(symOf(s)[1])).join(", "), pn = n => `<b style="color:${pfColor(n)}">${esc(n)}</b>`;
    b.innerHTML = `<div class="cmpS">${names.map(n => { const x = P[n], pl = x.c ? (x.v / x.c - 1) * 100 : 0, dp = x.v - x.d ? x.d / (x.v - x.d) * 100 : 0; return `<div>${pn(n)}<br><b class="v">${czk(x.v)}</b><br>dnes <b class="${cls(dp)}">${sign(dp)} %</b><br>celkem <b class="${cls(pl)}">${sign(pl)} %</b><br><span style="color:var(--muted)">${x.k} pozic</span></div>`; }).join("")}</div>
      ${lone.length || miss.length ? `<div class="why" style="margin-bottom:10px">${miss.map(x => `<div style="margin:3px 0">Chybí jen v ${pn(x.n)}: ${nm(x.l)}</div>`).join("")}${lone.map(x => `<div style="margin:3px 0">Jen v ${pn(x.n)}: ${nm(x.l)}</div>`).join("")}</div>` : ""}
      <label style="font-size:13px"><input type="checkbox" id="cmpO" ${only ? "checked" : ""}> jen rozdíly od 3 procentních bodů</label>
      <div class="cmpW" style="margin-top:8px"><table class="xt"><thead><tr><th>Akcie</th>${names.map(n => `<th data-sort="${esc(n)}" style="color:${pfColor(n)}" title="Seřadit podle váhy">${esc(n)}${n === sort ? " ↓" : ""}</th>`).join("")}</tr></thead><tbody>
      ${rows.map(s => { const g = gap(s), mx = Math.max(...names.map(n => w(n, s))); return `<tr class="click" data-s="${esc(s)}"><td><b>${esc(symOf(s)[1])}</b></td>${names.map(n => { const p = P[n].by[s]; return p ? `<td class="${g >= 5 && w(n, s) === mx ? "hi" : ""}"><b>${fmt(w(n, s), 1)} %</b><small class="${cls(p.plPct)}">${sign(p.plPct)} %</small></td>` : '<td style="color:var(--muted)">–</td>'; }).join("")}</tr>`; }).join("") || `<tr><td colspan="${names.length + 1}">Žádné větší rozdíly.</td></tr>`}
      </tbody></table></div>${wait ? `<p class="xnote">Ještě se načítá cena ${wait} pozic, váhy se můžou změnit.</p>` : ""}
      <p class="xnote">Velké číslo je podíl akcie na hodnotě akcií v portfoliu (bez volné hotovosti), malé je zisk nebo ztráta v Kč. Žlutě: v tomhle portfoliu je akcie aspoň o 5 procentních bodů větší než tam, kde je nejmenší. Klikni na název portfolia pro seřazení, na akcii pro graf.</p>`;
    b.querySelector("#cmpO").onchange = e => { only = e.target.checked; re(); };
    b.querySelectorAll("[data-sort]").forEach(x => x.onclick = () => { sort = x.dataset.sort; re(); });
    b.querySelectorAll("[data-s]").forEach(x => x.onclick = () => { b.closest("dialog").close(); select(x.dataset.s); });
  }, true);
}
// =====================================================================
// 28) HOW THE TRADES WORKED OUT – every purchase against S&P 500 bought on the same day; price after every sale
// =====================================================================
// Lots are matched first in, first out: a sold part counts up to the day of the sale, the rest up to today
// from = first day that counts: older lots are only used up by later sales, they never enter the result
function evalTrades(tr, px, spy, fx, from = ""){
  const by = {}, sells = []; const today = new Date().toISOString().slice(0, 10), now = spy(today);
  for (const s in tr){
    const q = px[s]; if (!q || !(q.close > 0)) continue; const f = fx(q.currency); if (!f) continue;
    const lots = [], r = { s, n:0, inv:0, val:0, spy:0, open:0 };
    for (const [day, side, qty, p, cur] of tr[s]){
      if (cur && q.currency && cur !== q.currency) continue; const old = day < from, b = spy(day); if (!b && !old) continue;
      if (side === "b") lots.push({ day, left: qty, p, b, old });
      else {
        if (!old) sells.push({ s, day, qty, p, cur: q.currency, amt: qty * p * f, r: (q.close / p - 1) * 100, m: (now / b - 1) * 100 });
        let k = qty; for (const l of lots){ if (k <= 1e-9) break; const x = Math.min(k, l.left); if (!(x > 0)) continue; l.left -= x; k -= x; if (l.old) continue; r.inv += x * l.p * f; r.val += x * p * f; r.spy += x * l.p * f * b / l.b; }
      }
    }
    const mine = lots.filter(l => !l.old); if (!mine.length) continue; r.n = mine.length;
    mine.forEach(l => { if (l.left > 1e-6){ r.open += l.left; r.inv += l.left * l.p * f; r.val += l.left * q.close * f; r.spy += l.left * l.p * f * now / l.b; } });
    r.r = (r.val / r.inv - 1) * 100; r.m = (r.spy / r.inv - 1) * 100; r.d = r.r - r.m; r.czk = r.val - r.spy; by[s] = r;
  }
  return { rows: Object.values(by).sort((a, b) => b.czk - a.czk), sells: sells.sort((a, b) => a.day < b.day ? 1 : -1) };
}
// Since when a portfolio is judged: your date, otherwise the start of 2026, or later after a big withdrawal (an account taken over, forced sales)
let evFrom = store.get("evFrom", {});
const evAuto = n => { const s = pfStart(n); return s && s.d > "2026-01-01" ? s.d : "2026-01-01"; }, evStart = n => evFrom[n] != null ? evFrom[n] : evAuto(n);
let evPx = null, evSpy = null, evAt = 0;
async function loadEval(){
  const syms = [...new Set(Object.values(trades).flatMap(t => Object.keys(t)))];
  const [px, spy] = await Promise.all([scan(syms, ["close", "currency", "description"]), benchPrices("AMEX:SPY", false).catch(async e => { // no Twelve Data key → a year of daily prices through the Worker
    if (!proxyOf()) throw e; await loadRisk(["SPY"]); const o = riskPx.SPY || {}, d = Object.keys(o).sort(); if (!d.length) throw e;
    return x => { let r = null; for (const k of d){ if (k > x) break; r = o[k]; } return r; }; })]);
  evPx = px; evSpy = spy; evAt = Date.now();
}
function openEval(){
  let view = store.get("evView", ""), busy = false, err = "";
  modal("Obchody proti S&P 500", (b, re) => {
    const names = pfNames().filter(n => trades[n] && Object.keys(trades[n]).length); if (!names.includes(view)) view = names[0];
    if (!names.length){ b.innerHTML = '<p class="xnote">Zatím tu nejsou obchody. V Portfoliu naimportuj soubory ze Stocktrackeru nebo zapni automatické načítání.</p>'; return; }
    const head = `<div class="xrow">${names.map(n => `<button class="xbtn" data-v="${esc(n)}" style="${n === view ? "border-color:var(--accent);color:var(--accent)" : ""}">${esc(n)}</button>`).join("")}</div>`;
    const wire = () => { b.querySelectorAll("[data-v]").forEach(x => x.onclick = () => { view = x.dataset.v; store.set("evView", view); re(); }); const a = b.querySelector("#evA"); if (a) a.onclick = () => { err = ""; re(); }; };
    if (err){ b.innerHTML = head + `<p class="xnote">Ceny se nepodařilo načíst. <button class="xbtn" id="evA">Zkusit znovu</button></p>`; return wire(); }
    if (!evPx || Date.now() - evAt > 15 * 60e3 || !usdczk()){
      b.innerHTML = head + '<p class="xnote">Načítám ceny…</p>'; wire();
      if (!busy){ busy = true; Promise.all([loadEval(), usdczk() ? 0 : loadQuotes()]).then(() => { if (!usdczk()) throw 0; }).catch(e => { err = "x"; }).finally(() => { busy = false; if (b.isConnected) re(); }); }
      return;
    }
    const { rows, sells } = evalTrades(trades[view], evPx, evSpy, toCZK, evStart(view)), sum = f => rows.reduce((a, r) => a + r[f], 0), inv = sum("inv"), my = inv ? (sum("val") / inv - 1) * 100 : 0, sp = inv ? (sum("spy") / inv - 1) * 100 : 0, win = rows.filter(r => r.d > 0).length, dif = sum("czk"), good = sells.filter(x => x.r < x.m).length;
    const from = evStart(view), year = new Date().getFullYear() + "-01-01", skip = Object.values(trades[view]).flat().filter(t => t[0] < from).length, noPx = Object.values(trades[view]).flat().filter(t => t[0] >= from && !evSpy(t[0])).length, on = "border-color:var(--accent);color:var(--accent)";
    const nm = s => `<b>${esc(symOf(s)[1])}</b>`, pc = v => `<span class="${cls(v)}">${sign(v)} %</span>`;
    b.innerHTML = head + `<div class="xrow" style="margin-top:8px;font-size:13px">Počítat obchody od <input type="date" id="evD" value="${from}" style="font-size:14px;padding:5px 8px"><button class="xbtn" data-f="${year}" style="${from === year ? on : ""}">Letos</button><button class="xbtn" data-f="" style="${from ? "" : on}">Všechny</button></div>${rows.length || sells.length ? "" : '<p class="xnote">Od tohoto dne tu nejsou žádné obchody.</p>'}<div class="xsum"><div><small>Tvoje nákupy</small><b class="${cls(my)}">${sign(my)} %</b><small>S&P 500 ve stejné dny ${sign(sp)} %</small></div>
      <div><small>Proti S&P 500</small><b class="${cls(dif)}">${dif >= 0 ? "+" : "−"}${czk(Math.abs(dif))}</b><small>rozdíl z nákupů za ${czk(inv)}</small></div>
      <div><small>Lepší než index</small><b>${win} z ${rows.length}</b><small>akcií</small></div>
      ${sells.length ? `<div><small>Prodeje, které se vyplatily</small><b>${good} z ${sells.length}</b><small>akcie pak zaostala za indexem</small></div>` : ""}</div>
      <div class="heatH">Nákupy podle akcií</div><div class="cmpW"><table class="xt"><thead><tr><th>Akcie</th><th>Výsledek</th><th>S&P 500</th><th>Rozdíl</th><th>Rozdíl v Kč</th><th>Investováno</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="click" data-t="${esc(r.s)}"><td>${nm(r.s)}<small style="color:var(--muted)">${r.n}× nákup${r.open > 1e-6 ? "" : " · prodáno"}</small></td><td>${pc(r.r)}</td><td>${pc(r.m)}</td><td><b class="${cls(r.d)}">${(r.d > 0 ? "+" : "") + fmt(r.d, 1)} b.</b></td><td class="${cls(r.czk)}">${r.czk >= 0 ? "+" : "−"}${czk(Math.abs(r.czk))}</td><td>${czk(r.inv)}</td></tr>`).join("")}</tbody></table></div>
      ${sells.length ? `<div class="heatH">Prodeje: co udělala cena potom</div><div class="cmpW"><table class="xt"><thead><tr><th>Akcie</th><th>Prodáno za</th><th>Od prodeje</th><th>S&P 500</th><th>Prodej</th></tr></thead><tbody>${sells.map(x => `<tr class="click" data-t="${esc(x.s)}"><td>${nm(x.s)}<small style="color:var(--muted)">${csDay(x.day)}</small></td><td>${fmt(x.p)} ${esc(x.cur || "")}</td><td>${pc(x.r)}</td><td>${pc(x.m)}</td><td>${x.r < x.m ? '<span class="up">vyplatil se</span>' : '<span class="dn">předčasný</span>'}</td></tr>`).join("")}</tbody></table></div>` : ""}
      ${noPx ? `<p class="xnote">⚠️ Vynechané obchody, pro které není historie S&P 500 (jsou moc staré): ${noPx}.</p>` : ""}
      ${skip ? `<p class="xnote">Nezapočítané obchody před ${csDay(from)}: ${skip}. Když později prodáš akcie z té doby, prodej v seznamu bude, ale do výsledku nákupů se nepočítá.</p>` : ""}
      <p class="xnote">Každý nákup se porovnává s tím, kdybys ve stejný den za stejnou částku koupil S&P 500 (fond SPY). Prodaná část se počítá do dne prodeje, zbytek do dneška. „b.“ jsou procentní body. V měně akcie, částky dnešním kurzem, bez dividend a poplatků. Krátká doba od nákupu nebo prodeje o kvalitě rozhodnutí moc neříká.</p>`;
    const setF = v => { evFrom[view] = v; store.set("evFrom", evFrom); re(); }; b.querySelectorAll("[data-f]").forEach(x => x.onclick = () => setF(x.dataset.f)); b.querySelector("#evD").onchange = e => { if (e.target.value) setF(e.target.value); };
    wire(); b.querySelectorAll("[data-t]").forEach(x => x.onclick = () => openTrades(x.dataset.t));
  }, true);
}
SYMI.two = '<rect x="3" y="4" width="6" height="12" rx="1.5"/><rect x="11" y="4" width="6" height="12" rx="1.5"/><path d="M5 8h2M13 11h2"/>'; SYMI.aim = '<circle cx="10" cy="10" r="7"/><circle cx="10" cy="10" r="3"/>';
HOOKS.moreSheet.push(g => { chip(g, svgI(SYMI.two) + "<small>Vedle sebe</small>", false, () => { closeSheet(); openPfCompare(); }); chip(g, svgI(SYMI.aim) + "<small>Vs. S&P 500</small>", false, () => { closeSheet(); openEval(); }); });

// =====================================================================
// 29) TARGET WEIGHTS – splitting a deposit, limits of position size, who holds a stock
// =====================================================================
let targets = store.get("targets", {}), posLimit = store.get("posLimit", {}); // { portfolio: { symbol: % } }, { portfolio: { max, drift } } (0 = off)
const limOf = n => ({ max:20, drift:5, ...(posLimit[n] || {}) });
HOOKS.extraTickers.push(() => [...new Set(Object.values(targets).flatMap(t => Object.keys(t)))]);
// Weight of every stock in one portfolio (% of the value of its stocks); null until every price is in
function pfWeights(n){
  const syms = Object.keys(portfolios[n] || {}).filter(s => portfolios[n][s].qty > 0), ps = syms.map(s => posOf(s, [n])); if (!ps.length || ps.some(p => !p || p.valueCZK == null)) return null;
  const v = ps.reduce((a, p) => a + p.valueCZK, 0); return { v, w: Object.fromEntries(ps.map(p => [p.sym, p.valueCZK / v * 100])) };
}
const whoHolds = s => pfNames().map(n => { const x = pfWeights(n); return x && x.w[s] ? { n, w: x.w[s] } : null; }).filter(Boolean);
// Stocks over their limit, or far from the target weight
function limitHits(n){
  const x = pfWeights(n), l = limOf(n), t = targets[n] || {}, out = []; if (!x) return out;
  for (const s in x.w){ const w = x.w[s];
    if (l.max > 0 && w >= l.max) out.push({ n, s, w, k:"m", lim:l.max });
    if (l.drift > 0 && t[s] > 0 && Math.abs(w - t[s]) >= l.drift) out.push({ n, s, w, k:"d", lim:l.drift, t:t[s] }); }
  return out.sort((a, b) => b.w - a.w);
}
const hitTxt = h => h.k === "m" ? `tvoří ${fmt(h.w, 1)} % (hranice ${fmt(h.lim, 0)} %)` : `má ${fmt(h.w, 1)} %, cíl je ${fmt(h.t, 1)} %`;
// One line per stock, even when it is over the limit and off its target at once
const hitRows = n => { const m = {}; limitHits(n).forEach(h => { if (m[h.s]) m[h.s].txt += `, cíl je ${fmt(h.t, 1)} %`; else m[h.s] = { ...h, txt: hitTxt(h) }; }); return Object.values(m); };
// Without the server (notifications off, or its older code) the open app reports a crossed limit – once, until it comes back
HOOKS.afterQuotes.push(() => {
  if (!syncReady || (pushOn() && (!srv.tried || srv.lim))) return;
  const told = store.get("limTold", {}), now = {}, news = [];
  for (const n of pfNames()){ const x = pfWeights(n); if (!x){ Object.keys(told).forEach(k => { if (k.startsWith(n + "|")) now[k] = 1; }); continue; }
    limitHits(n).forEach(h => { const k = n + "|" + h.s + h.k; now[k] = 1; if (!told[k]) news.push(h); });
    Object.keys(told).forEach(k => { if (!k.startsWith(n + "|") || now[k]) return; const s = k.slice(n.length + 1, -1), l = limOf(n), w = x.w[s] || 0, t = (targets[n] || {})[s]; // hovering around the limit is one event
      if (k.endsWith("m") ? l.max > 0 && w > l.max - 1 : l.drift > 0 && t > 0 && Math.abs(w - t) > l.drift - 1) now[k] = 1; }); }
  if (JSON.stringify(now) !== JSON.stringify(told)) store.set("limTold", now);
  if (news.length === 1) notify(`⚖️ ${symOf(news[0].s)[1]} · ${news[0].n}`, hitTxt(news[0]));
  else if (news.length) notify(`⚖️ ${news.length} pozic mimo tvoje hranice`, news.slice(0, 6).map(h => `${symOf(h.s)[1]} · ${h.n}: ${hitTxt(h)}`).join("\n"));
});
// What to buy for `dep` CZK so the weights get closer to the targets. rows: [{ s, cur (CZK), px (CZK), t (%) }]
function splitDeposit(rows, dep, whole){
  const V = rows.reduce((a, r) => a + r.cur, 0), T = V + dep, need = rows.map(r => r.t > 0 && r.px > 0 ? Math.max(0, T * r.t / 100 - r.cur) : 0), sum = need.reduce((a, x) => a + x, 0), k = sum > dep ? dep / sum : 1;
  const want = need.map(x => x * k), q = rows.map((r, i) => !want[i] ? 0 : whole ? Math.floor(want[i] / r.px + 1e-9) : Math.floor(want[i] / r.px * 1e4 + 1e-6) / 1e4);
  let left = dep - rows.reduce((a, r, i) => a + q[i] * (r.px || 0), 0);
  if (whole) for (;;){ let best = -1, bv = 0; rows.forEach((r, i) => { if (!want[i] || r.px > left) return; const miss = need[i] - q[i] * r.px; if (miss >= r.px / 2 && miss > bv){ bv = miss; best = i; } }); if (best < 0) break; q[best]++; left -= rows[best].px; }
  const total = V + dep - left; return { q, left: Math.max(0, left), after: rows.map((r, i) => total ? (r.cur + q[i] * (r.px || 0)) / total * 100 : 0), V };
}
let depAmt = "";
function openDeposit(pf){
  let whole = store.get("depWhole", false), n = pf && portfolios[pf] ? pf : pfView !== "Vše" && portfolios[pfView] ? pfView : pfNames()[0];
  modal("Rozdělit vklad", (b, re) => {
    if (!n){ b.innerHTML = '<p class="xnote">Nejdřív přidej portfolio.</p>'; return; }
    const t = targets[n] = targets[n] || {}, l = limOf(n), on = "border-color:var(--accent);color:var(--accent)";
    const syms = [...new Set([...Object.keys(portfolios[n]).filter(s => portfolios[n][s].qty > 0), ...Object.keys(t)])];
    const rows = syms.map(s => { const p = posOf(s, [n]), q = quotes[s], f = q && toCZK(q.currency || "USD"); return { s, cur: p && p.valueCZK || 0, px: q && q.close && f ? q.close * f : 0, wait: !(q && q.close && f) }; }).sort((a, c) => c.cur - a.cur || (t[c.s] || 0) - (t[a.s] || 0));
    const V = rows.reduce((a, r) => a + r.cur, 0), others = pfNames().filter(m => m !== n && targets[m] && Object.values(targets[m]).some(x => x > 0));
    b.innerHTML = `<div class="xrow">${pfNames().map(m => `<button class="xbtn" data-v="${esc(m)}" style="${m === n ? on : ""}">${esc(m)}</button>`).join("")}</div>
      <div class="xrow" style="margin:10px 0">Vkládám <input id="dA" class="amtI" type="number" min="0" step="1000" inputmode="numeric" placeholder="20000" value="${esc(String(depAmt))}" style="width:130px"> Kč
        <label style="font-size:13px"><input type="checkbox" id="dW" ${whole ? "checked" : ""}> jen celé kusy</label></div>
      <div id="dMsg"></div>
      <div class="cmpW"><table class="xt"><thead><tr><th>Akcie</th><th>Teď</th><th>Cíl %</th><th>Koupit</th><th>Za</th><th>Potom</th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr><td><b>${esc(symOf(r.s)[1])}</b></td><td>${V ? fmt(r.cur / V * 100, 1) + " %" : "–"}</td><td><input data-t="${i}" type="number" min="0" max="100" step="0.5" inputmode="decimal" value="${t[r.s] || ""}" placeholder="–" style="width:68px;text-align:right;padding:5px 7px;font-size:14px"></td><td data-q="${i}"></td><td data-c="${i}"></td><td data-a="${i}"></td></tr>`).join("")}</tbody></table></div>
      <div class="xrow" style="margin:10px 0"><button class="xbtn" id="dNow">Cíle podle dnešních vah</button>${others.map(m => `<button class="xbtn" data-from="${esc(m)}">Převzít cíle z ${esc(m)}</button>`).join("")}<button class="xbtn" id="dCopy">Kopírovat nákupy</button></div>
      <div class="xrow"><input id="dS" placeholder="Přidat akcii, např. MSFT" autocapitalize="characters" autocomplete="off" style="flex:1;min-width:0;max-width:260px"><button class="xbtn" id="dAdd">Přidat</button></div>
      <div class="heatH">Hlídat velikost pozic · ${esc(n)}</div>
      <p style="margin:4px 0;font-size:13.5px;line-height:2.3">Upozornit, když akcie dosáhne <input data-l="max" type="number" min="0" max="100" value="${l.max || ""}" placeholder="–" style="width:62px;padding:4px 6px;font-size:14px"> % portfolia<br>nebo se od cíle vzdálí o <input data-l="drift" type="number" min="0" max="100" value="${l.drift || ""}" placeholder="–" style="width:62px;padding:4px 6px;font-size:14px"> procentních bodů. <small style="color:var(--muted)">Prázdné = nehlídat.</small></p>
      <div id="dHit"></div>
      <p class="xnote">Je to jen výpočet podle cílů, které si nastavíš, ne doporučení. Nic se neprodává: vklad se rozdělí mezi akcie pod cílem podle toho, kolik jim chybí. Váhy jsou bez volné hotovosti, ceny ze zpožděných kurzů a bez poplatků.</p>`;
    const msg = b.querySelector("#dMsg"); let last = null;
    const calc = () => {
      const dep = Math.max(0, +b.querySelector("#dA").value || 0), sum = rows.reduce((a, r) => a + (t[r.s] || 0), 0), m = [];
      const bad = rows.filter(r => r.wait && (t[r.s] || (portfolios[n][r.s] || {}).qty > 0)), ok = sum > 0 && sum <= 100.05 && dep > 0 && !bad.length, x = last = ok ? splitDeposit(rows.map(r => ({ ...r, t: t[r.s] || 0 })), dep, whole) : null;
      m.push(`Součet cílů <b style="color:${sum > 100.05 ? DN : sum > 99.9 ? UP : "inherit"}">${fmt(sum, 1)} %</b>${sum > 100.05 ? " – je to přes 100 %, uber." : sum > 0 && sum < 99.9 ? " – zbytek do 100 % zůstane bez nákupu." : ""}`);
      if (bad.length) m.push(`Chybí cena: ${bad.map(r => esc(symOf(r.s)[1])).join(", ")}. Zkus to za chvíli.`); else if (!sum) m.push("Nastav cílové váhy, nebo začni těmi dnešními a uprav je."); else if (!dep) m.push("Zadej, kolik vkládáš.");
      if (x) m.push(`Nakoupíš za <b>${czk(dep - x.left)}</b>${x.left >= 1 ? `, zbude ${czk(x.left)}` : ""}.`);
      msg.innerHTML = `<p style="margin:0 0 8px;font-size:13.5px;line-height:1.6">${m.join("<br>")}</p>`;
      rows.forEach((r, i) => { const q = x ? x.q[i] : 0, c = (k, h) => b.querySelector(`[data-${k}="${i}"]`).innerHTML = h;
        c("q", q ? `<b class="up">${qtyFmt(q)} ks</b>` : "–"); c("c", q ? czk(q * r.px) : "–"); c("a", x ? fmt(x.after[i], 1) + " %" : "–"); });
      const h = hitRows(n); b.querySelector("#dHit").innerHTML = h.length ? `<div class="why">${h.map(o => `<div style="margin:3px 0">⚖️ <b>${esc(symOf(o.s)[1])}</b> ${o.txt}</div>`).join("")}</div>` : "";
    };
    const saveT = () => { store.set("targets", targets); pushSoon(); };
    calc();
    b.querySelectorAll("[data-v]").forEach(x => x.onclick = () => { n = x.dataset.v; re(); });
    b.querySelector("#dA").oninput = e => { depAmt = e.target.value; calc(); };
    b.querySelector("#dW").onchange = e => { whole = e.target.checked; store.set("depWhole", whole); calc(); };
    b.querySelectorAll("[data-t]").forEach(x => { x.oninput = () => { const v = Math.max(0, +x.value || 0), s = rows[+x.dataset.t].s; if (v) t[s] = v; else delete t[s]; calc(); }; x.onchange = saveT; });
    b.querySelectorAll("[data-l]").forEach(x => x.onchange = () => { posLimit[n] = { ...limOf(n), [x.dataset.l]: Math.max(0, +x.value || 0) }; store.set("posLimit", posLimit); pushSoon(); calc(); });
    b.querySelector("#dNow").onclick = () => { if (!V) return; if (Object.keys(t).length && !confirm("Přepsat nastavené cíle dnešními vahami?")) return; const o = {}; let s = 0; rows.filter(r => r.cur).forEach(r => { o[r.s] = Math.round(r.cur / V * 1000) / 10; s += o[r.s]; }); const f = rows[0].s; o[f] = Math.round((o[f] + 100 - s) * 10) / 10; targets[n] = o; saveT(); re(); };
    b.querySelectorAll("[data-from]").forEach(x => x.onclick = () => { if (Object.keys(t).length && !confirm(`Přepsat cíle v ${n}?`)) return; targets[n] = { ...targets[x.dataset.from] }; saveT(); re(); });
    b.querySelector("#dCopy").onclick = async e => { if (!last || !last.q.some(q => q > 0)) return toast("Zatím není co kopírovat."); try { await navigator.clipboard.writeText(`${n} – vklad ${czk(+depAmt)}\n` + rows.map((r, i) => last.q[i] ? `${symOf(r.s)[1]}: ${qtyFmt(last.q[i])} ks (${czk(last.q[i] * r.px)})` : "").filter(Boolean).join("\n")); e.target.textContent = "✓ Zkopírováno"; } catch { toast("Kopírování se nepovedlo."); } };
    const add = async () => { const v = b.querySelector("#dS").value.trim().toUpperCase(); if (!v) return; let s = null; try { s = (await resolveTickers([{ ticker: v, cur: "" }]))[v]; if (s && !quotes[s] && !(await scan([s], ["close"]))[s]) s = null; } catch {}
      if (!s) return toast(`${v} jsem nenašel. Zkus to i s burzou, např. NASDAQ:MSFT.`, 4000); if (!t[s]) t[s] = 1; saveT(); if (!quotes[s]) await loadQuotes(); if (b.isConnected) re(); };
    b.querySelector("#dAdd").onclick = add; b.querySelector("#dS").onkeydown = e => { if (e.key === "Enter"){ e.preventDefault(); add(); } };
  }, true);
}
SYMI.dep = '<path d="M10 3v14M6.5 6.5h5a2 2 0 010 4h-3a2 2 0 000 4h5"/>';
HOOKS.moreSheet.push(g => chip(g, svgI(SYMI.dep) + "<small>Rozdělit vklad</small>", false, () => { closeSheet(); openDeposit(); }));

// ---- Desktop bar: the main windows with a name, everything else in one menu ----
css.textContent += `
  @media (min-width:761px){ .btn.inMenu { display:none !important; } .btn.main .xlbl { display:inline !important; } }
  @media (min-width:761px) and (max-width:1180px){ .btn.main .xlbl { display:none !important; } }
  @media (max-width:760px){ #toolsBtn { display:none; } }
  .pop.tools { display:grid; grid-template-columns:repeat(3, minmax(170px, auto)); gap:0 8px; padding:10px; }
  .pop.tools button { display:flex; align-items:center; gap:9px; } .pop.tools svg { width:17px; height:17px; flex:none; opacity:.85; }
`;
(() => {
  const byTitle = t => [...document.querySelectorAll("header.top .btn")].find(x => x.title.startsWith(t)), bar = $("shotBtn").parentNode, hide = [];
  const main = ["Dnes", "Portfolio – zisk", "Cenové alerty", "Zprávy z trhů"].map(byTitle).filter(Boolean);
  const go = t => { const x = byTitle(t); if (x) hide.push(x); return () => x && x.click(); };
  const M = [["Portfolia", [["two", "Vedle sebe", () => openPfCompare()], ["dep", "Rozdělit vklad", () => openDeposit()], ["aim", "Obchody vs. S&P 500", () => openEval()], ["compare", "Výkonnost vs. SPY", go("Výkonnost")], ["alloc", "Složení", () => openAlloc(pfView)], ["risk", "Rizika", go("Rizika")]]],
    ["Trh", [["cal", "Kalendář", go("Kalendář")], ["heat", "Heatmapa", go("Heatmapa")], ["scr", "Screener", go("Screener")]]],
    ["Graf", [["compare", "Porovnat", go("Porovnat")], ["replay", "Replay", go("Přehrát")], ["layout", "Více grafů", () => popup($("toolsBtn"), p => [[1, "1 graf"], [2, "2 grafy"], [4, "4 grafy"]].forEach(([k, l]) => popBtn(p, (layout === k ? "✓ " : "") + l, () => { layout = k; store.set("layout", k); applyLayout(); })))], ["shot", "Uložit obrázek", go("Uložit obrázek")], ["full", "Celá obrazovka", go("Celá obrazovka")], ["keys", "Klávesové zkratky", go("Klávesové")]]]];
  hide.push(layBtn); SYMI.shot = $("shotBtn").querySelector("svg").innerHTML; SYMI.full = $("fullBtn").querySelector("svg").innerHTML;
  const tb = el("button", { className:"btn main", id:"toolsBtn", title:"Další nástroje" }, svgI(SYMI.heat) + '<span class="hide-m xlbl">Nástroje ▾</span>');
  main.forEach(x => { x.classList.add("main"); bar.insertBefore(x, null); }); bar.appendChild(tb); bar.appendChild(syncBtn); hide.forEach(x => x.classList.add("inMenu"));
  tb.onclick = () => { if ($("pop")) return closePop(); popup(tb, p => { p.classList.add("tools"); M.forEach(([h, items]) => { const c = el("div"); popLbl(c, h); items.forEach(([ic, l, f]) => { popBtn(c, l, f); c.lastChild.insertAdjacentHTML("afterbegin", svgI(SYMI[ic])); }); p.appendChild(c); }); }); };
})();

// ---- Glass look, last so nothing above overrides it ----
css.textContent += `
  .xbtn, .avail button { background:linear-gradient(180deg, #ffffff17, #ffffff08); border:1px solid #ffffff21; border-radius:11px; box-shadow:inset 0 1px 0 #ffffff1f, 0 2px 8px #0003; transition:background .15s, border-color .15s, box-shadow .15s, transform .1s; }
  .xbtn:hover, .avail button:hover { background:linear-gradient(180deg, #ffffff24, #ffffff0f); border-color:#5cc8ff8c; box-shadow:inset 0 1px 0 #ffffff33, 0 0 16px #3d7bfd4d; }
  .xbtn:active { transform:scale(.97); }
  .xbtn[style*="--accent"] { color:#fff !important; border-color:#6cb6ff99 !important; background:linear-gradient(180deg, #4a8cff70, #6a5cff40); box-shadow:inset 0 1px 0 #ffffff47, 0 0 16px #3d7bfd59; }
  .xbtn.danger:hover { border-color:#ef535099; box-shadow:inset 0 1px 0 #ffffff26, 0 0 14px #ef535040; }
  .primary { transition:filter .15s, box-shadow .15s; } .primary:hover { filter:brightness(1.12); box-shadow:0 4px 22px #3d7bfd80; }
  .why, .xpos { background:linear-gradient(180deg, #ffffff0f, #ffffff06); border-color:#ffffff1c; border-radius:12px; box-shadow:inset 0 1px 0 #ffffff14; }
  .xsum > div { background:linear-gradient(180deg, #ffffff14, #ffffff06); border-color:#ffffff1f; border-radius:13px; box-shadow:inset 0 1px 0 #ffffff21, 0 4px 14px #0003; }
  .toast { background:linear-gradient(180deg, #ffffff14, #ffffff05), #141a2bbf; border:1px solid #ffffff2b; border-radius:16px; box-shadow:0 14px 36px #000a, inset 0 1px 0 #ffffff33, inset 3px 0 0 #5cc8ff; -webkit-backdrop-filter:blur(20px) saturate(180%); backdrop-filter:blur(20px) saturate(180%); }
  .toast b { color:#fff; }
  input[type=checkbox] { appearance:none; -webkit-appearance:none; width:18px; height:18px; margin:0 5px 0 0; padding:0; flex:none; vertical-align:middle; position:relative; top:-1px; border:1px solid #ffffff3d; border-radius:6px; background:linear-gradient(180deg, #ffffff17, #ffffff08); box-shadow:inset 0 1px 0 #ffffff1f; cursor:pointer; }
  input[type=checkbox]:checked { background:var(--neon); border-color:#8fd0ff99; box-shadow:0 0 12px #3d7bfd66, inset 0 1px 0 #ffffff59; }
  input[type=checkbox]:checked::after { content:""; position:absolute; left:5px; top:1px; width:6px; height:10px; border:solid #fff; border-width:0 2px 2px 0; transform:rotate(45deg); }
  input[type=checkbox]:focus-visible, .xbtn:focus-visible, .btn:focus-visible { outline:2px solid #6cc8ff; outline-offset:2px; }
  input[type=date], input[type=time] { color-scheme:dark; }
  .cmpW .xt th:first-child, .cmpW .xt td:first-child { background:linear-gradient(90deg, #0f1527 82%, #0f152700); }
  @media (max-width:760px){
    .xt th:first-child, .xt td:first-child, .cmpW .xt th:first-child, .cmpW .xt td:first-child { background:linear-gradient(90deg, #0a0d16 82%, #0a0d1600); }
    aside, dialog[open] { background:radial-gradient(130% 42% at 0% 0%, #2456c766, transparent 70%), radial-gradient(100% 38% at 100% 6%, #6a35c452, transparent 70%), radial-gradient(120% 40% at 50% 100%, #0c5f8a2e, transparent 70%), #080a10; }
  }
  @media (min-width:761px){
    dialog { background:linear-gradient(160deg, #ffffff12, transparent 30%), radial-gradient(70% 55% at 0% 0%, #2f6bff40, transparent 70%), radial-gradient(60% 50% at 100% 0%, #7a3fe03d, transparent 70%), #0d1220c9; border-color:transparent; -webkit-backdrop-filter:blur(34px) saturate(180%); backdrop-filter:blur(34px) saturate(180%); }
    dialog[open]::before { content:""; position:absolute; inset:0; border-radius:inherit; padding:1px; background:linear-gradient(135deg, #6cd6ffb3, #ffffff2b 28%, #ffffff17 65%, #a67bffa6); -webkit-mask:linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); mask:linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); pointer-events:none; z-index:3; }
    dialog::backdrop { background:#04060b73; }
  }
  @media (prefers-reduced-transparency: reduce){ .toast, dialog { background:#121724; } }
`;

// =====================================================================
// 30) PRIVACY MODE – hides amounts and share counts (percentages stay). Only on this device, not synced.
// =====================================================================
// The real number is not drawn at all; a blurred dummy of one fixed length stands in, so not even its size can be guessed.
const AMT_RE = /[+\-−]?\d[\d\s.,]*(?:Kč|ks)(?![\p{L}\d])/u, AMT_ALL = new RegExp(AMT_RE.source, "gu");
const privObs = new MutationObserver(l => l.forEach(m => { if (m.type === "characterData") privScan(m.target); else m.addedNodes.forEach(privScan); }));
function privScan(root){
  if (root.nodeType === 3) return privText(root);
  if (root.nodeType !== 1 || root.closest(".amt, script, style, textarea, option, svg")) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(privText);
}
function privText(t){
  const p = t.parentElement; if (!p || !AMT_RE.test(t.data) || p.closest(".amt, script, style, textarea, option, svg")) return;
  const f = document.createDocumentFragment(); let at = 0;
  for (const m of t.data.matchAll(AMT_ALL)){ f.append(t.data.slice(at, m.index)); const s = el("span", { className:"amt" }); s.appendChild(el("i")).textContent = m[0]; f.append(s); at = m.index + m[0].length; }
  f.append(t.data.slice(at)); t.replaceWith(f);
}
const eyeSvg = () => svgI(priv ? '<path d="M3 3l14 14M8 5.2A8 8 0 0110 5c4.5 0 7.5 5 7.5 5a13 13 0 01-2.3 2.8M5.2 6.6A13 13 0 002.5 10S5.500 15 10 15a7.500 7.500 0 003.200-.7M8.300 8.300a2.400 2.400 0 003.400 3.400"/>' : '<path d="M2.500 10S5.500 5 10 5s7.500 5 7.500 5-3 5-7.500 5-7.500-5-7.500-5z"/><circle cx="10" cy="10" r="2.400"/>');
const privTip = () => priv ? "Soukromí zapnuté – ukázat částky (P)" : "Soukromí – skrýt částky (P)";
function privApply(){
  document.documentElement.classList.toggle("priv", priv);
  if (priv){ privScan(document.body); privObs.observe(document.body, { childList:true, subtree:true, characterData:true }); } else privObs.disconnect();
  document.querySelectorAll(".privBtn").forEach(b => { b.innerHTML = eyeSvg() + (b.dataset.l ? ` ${priv ? "Ukázat částky" : "Skrýt částky"}` : ""); b.title = privTip(); b.classList.toggle("on", priv); });
}
function privToggle(){ priv = !priv; store.set("priv", priv); privApply(); toast(priv ? "Částky a počty kusů jsou skryté." : "Částky jsou zase vidět.", 2500); }
css.textContent += `
  .amt i { font-style:normal; }
  .priv .amt { white-space:nowrap; user-select:none; -webkit-user-select:none; } .priv .amt i { display:none; }
  .priv .amt::after { content:"88 888"; filter:blur(6px); opacity:.85; }
  .priv .amtI:not(:focus) { color:transparent !important; text-shadow:0 0 9px #d6d9e0; } .priv .amtI:not(:focus)::placeholder { text-shadow:none; }
  .privBtn svg { width:17px; height:17px; vertical-align:-4px; } .btn.privBtn svg { width:18px; height:18px; vertical-align:middle; }
`;
(() => { const b = el("button", { className:"btn privBtn" }); b.onclick = privToggle; syncBtn.parentNode.insertBefore(b, syncBtn); })();
document.addEventListener("click", e => { const b = e.target.closest(".xbtn.privBtn"); if (b) privToggle(); });
HOOKS.moreSheet.push(g => chip(g, eyeSvg() + `<small>${priv ? "Ukázat částky" : "Skrýt částky"}</small>`, priv, () => { closeSheet(); privToggle(); }));
addEventListener("keydown", e => { if (e.code !== "KeyP" || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat || e.target.matches("input, select, textarea")) return; e.preventDefault(); privToggle(); });
privApply();

// First refresh so portfolio FX and alert symbols are fetched
loadQuotes();
})();
