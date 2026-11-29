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
  #toasts { position:fixed; right:14px; bottom:14px; z-index:80; display:flex; flex-direction:column; gap:8px; pointer-events:none; }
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
const toasts = document.createElement("div"); toasts.id = "toasts"; document.body.appendChild(toasts);
function toast(html, ms = 8000){ const t = document.createElement("div"); t.className = "toast"; t.innerHTML = html; toasts.appendChild(t); t.onclick = () => t.remove(); setTimeout(() => t.remove(), ms); }

function modal(title, build, wide){
  const d = document.createElement("dialog");
  d.innerHTML = `<header><h3></h3><button class="x" data-close>×</button></header><div class="body"></div>`;
  d.querySelector("h3").textContent = title;
  if (wide) d.style.width = "min(920px, 96vw)";
  document.body.appendChild(d);
  d.querySelector("[data-close]").onclick = () => d.close();
  d.addEventListener("click", e => { if (e.target === d) d.close(); });
  d.addEventListener("close", () => d.remove());
  const body = d.querySelector(".body");
  const rebuild = () => { body.innerHTML = ""; build(body, rebuild, d); };
  rebuild(); d.showModal();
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
  sync: '<path d="M4 9a6 6 0 0110.5-3.5L16 7M16 3v4h-4M16 11a6 6 0 01-10.5 3.5L4 13M4 17v-4h4"/>',
};
// Toolbar buttons (desktop) after the "Indikátory" button
const anchorBtn = $("indBtn");
function topBtn(icon, label, title, fn){
  const b = el("button", { className:"btn", title }, svgI(SYMI[icon]) + `<span class="hide-m">${label}</span>`);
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

// =====================================================================
// 1) PORTFOLIOS – several portfolios (e.g. Family, Markétka, Dávos), import from Stocktracker .xlsx,
//    P/L in CZK and USD. Costs can be kept in CZK (as Stocktracker does with base currency CZK).
// =====================================================================
let portfolios = store.get("portfolios", null);
if (!portfolios){ const old = store.get("holdings", {}); portfolios = Object.keys(old).length ? { "Moje": old } : {}; store.set("portfolios", portfolios); }
let pfView = store.get("pfView", "Vše");
const savePf = () => { store.set("portfolios", portfolios); renderInfo(); };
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
      <label>Počet kusů</label><input id="hq" type="number" step="any" min="0" value="${h.qty}">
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
HOOKS.infoExtra.push(q => {
  const ps = posOf(current); if (!ps) return "";
  const per = pfNames().filter(n => (portfolios[n][current] || {}).qty > 0);
  return `<div class="xpos">💼 <b>${fmt(ps.qty, ps.qty % 1 ? 4 : 0)} ks</b>${per.length > 1 || (per[0] && pfNames().length > 1) ? ` <span style="color:var(--muted)">(${per.map(n => esc(n) + " " + fmt(portfolios[n][current].qty, portfolios[n][current].qty % 1 ? 2 : 0)).join(", ")})</span>` : ""}<br>
    Hodnota ${czk(ps.valueCZK)} · P/L <b class="${cls(ps.plCZK)}">${ps.plCZK != null ? (ps.plCZK > 0 ? "+" : "") + czk(ps.plCZK) : "–"} (${sign(ps.plPct)} %)</b></div>`;
});

// ---- Import from Stocktracker (.xlsx, sheet "Portfolio") – parsed in the browser, nothing is uploaded ----
let xlsxLib = null;
const loadXlsx = () => xlsxLib || (xlsxLib = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js"; s.onload = () => res(window.XLSX); s.onerror = () => { xlsxLib = null; rej(new Error("knihovnu pro Excel se nepodařilo načíst")); }; document.head.appendChild(s); }));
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
async function importFiles(files){
  const XLSX = await loadXlsx();
  const report = [];
  for (const f of files){
    const wb = XLSX.read(await f.arrayBuffer(), { type:"array", sheets:["Portfolio"] });
    const ws = wb.Sheets["Portfolio"]; if (!ws){ report.push(`${f.name}: chybí list „Portfolio“`); continue; }
    const rows = XLSX.utils.sheet_to_json(ws, { header:1, raw:true, defval:null });
    const hi = rows.findIndex(r => r && r.some(c => String(c).trim().toUpperCase() === "TICKER") && r.some(c => String(c).trim().toUpperCase() === "SHARES"));
    if (hi < 0){ report.push(`${f.name}: nenašel jsem tabulku s pozicemi`); continue; }
    const H = rows[hi].map(c => String(c || "").trim().toUpperCase()), col = n => H.indexOf(n);
    const cT = col("TICKER"), cS = col("SHARES"), cA = col("AVE COST"), cL = col("LAST PRICE"), cC = col("TRANSACTING CURRENCY"), cSt = col("STATUS");
    const pos = [];
    for (let i = hi + 1; i < rows.length; i++){ const r = rows[i]; if (!r || !r[cT]) continue;
      const qty = +r[cS], cost = +r[cA]; if (!(qty > 0) || !(cost > 0)) continue;
      if (cSt >= 0 && r[cSt] && !/active/i.test(String(r[cSt]))) continue;
      pos.push({ ticker: String(r[cT]), qty, cost, last: +r[cL], cur: cC >= 0 && r[cC] ? String(r[cC]).trim().toUpperCase() : "" }); }
    const map = await resolveTickers(pos);
    const syms = [...new Set(Object.values(map).filter(Boolean))];
    const qs = syms.length ? await scan(syms, ["close","currency"]) : {};
    // Stocktracker shows values either in the stock's currency or in the base currency (CZK): compare its last price with the market price
    const name = f.name.replace(/\.xlsx?$/i, "").split(" - ").pop().trim() || f.name;
    const pf = {}, missing = [];
    for (const p of pos){ const s = map[p.ticker]; if (!s){ missing.push(p.ticker); continue; }
      const mq = qs[s]; const ratio = mq && mq.close ? p.last / mq.close : 1;
      const costCur = ratio > 3 ? "CZK" : "";
      const prev = pf[s]; if (prev){ const tq = prev.qty + p.qty; prev.cost = (prev.cost * prev.qty + p.cost * p.qty) / tq; prev.qty = tq; } else pf[s] = { qty: p.qty, cost: p.cost, costCur }; }
    portfolios[name] = pf;
    // make sure every held stock is in the lists
    const port = sections.find(s => /portfolio/i.test(s.name)) || sections[0];
    Object.keys(pf).forEach(s => { if (!allItems().includes(s)) port.items.push(s); });
    report.push(`<b>${esc(name)}</b>: ${Object.keys(pf).length} pozic${missing.length ? ` · nenalezeno: ${esc(missing.join(", "))}` : ""}`);
  }
  save(); savePf(); renderList(); loadQuotes();
  return report;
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
        <button class="xbtn" id="pfNew">+ Portfolio</button>${pfView !== "Vše" ? '<button class="xbtn danger" id="pfDel">Smazat portfolio</button>' : ""}</div>
      <div id="pfMsg"></div>` +
      (rows.length ? `<div class="xsum">
        <div><small>Hodnota</small><b>${czk(tot.v)}</b><small>${u ? money(tot.v / u) : ""}</small></div>
        <div><small>Nerealizovaný zisk / ztráta</small><b class="${cls(pl)}">${pl > 0 ? "+" : ""}${czk(pl)}</b><small class="${cls(pl)}">${tot.c ? sign(pl / tot.c * 100) + " %" : ""}${u ? " · " + sign(pl / u) + " USD" : ""}</small></div>
        <div><small>Dnes</small><b class="${cls(tot.d)}">${tot.d > 0 ? "+" : ""}${czk(tot.d)}</b><small class="${cls(tot.d)}">${tot.v ? sign(tot.d / (tot.v - tot.d) * 100) + " %" : ""}</small></div>
        <div><small>Kurz USD/CZK</small><b>${u ? fmt(u, 3) : "–"}</b><small>${rows.length} pozic</small></div>
      </div>
      <div style="overflow:auto"><table class="xt"><thead><tr><th>Akcie</th><th>Kusů</th><th>Prům. cena</th><th>Cena</th><th>Hodnota</th><th>P/L</th><th>P/L %</th><th>Dnes</th><th>Váha</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="click" data-s="${esc(r.sym)}"><td><b>${esc(symOf(r.sym)[1])}</b></td>
        <td>${fmt(r.qty, r.qty % 1 ? 4 : 0)}</td><td>${fmt(r.avg)} ${esc(r.cur)}</td><td>${fmt(r.q.close)}</td><td>${czk(r.valueCZK)}</td>
        <td class="${cls(r.plCZK)}">${r.plCZK > 0 ? "+" : ""}${czk(r.plCZK)}</td><td class="${cls(r.plCZK)}">${sign(r.plPct)} %</td><td class="${cls(r.dayCZK)}">${r.dayCZK != null ? (r.dayCZK > 0 ? "+" : "") + czk(r.dayCZK) : "–"}</td>
        <td>${tot.v && r.valueCZK ? fmt(r.valueCZK / tot.v * 100, 1) + " %" : "–"}</td></tr>`).join("")}
      </tbody></table></div>` : `<p class="xnote">${names.length ? "V tomto portfoliu zatím nic není." : "Zatím žádné portfolio."} Importuj své soubory ze Stocktrackeru (list „Portfolio“), nebo u akcie v seznamu klikni na <b>⋯ → Zadat pozici</b>.</p>`) +
      (pending > 0 ? `<p class="xnote">Načítám ceny pro ${pending} pozic…</p>` : "") +
      `<p class="xnote">P/L se počítá v Kč: aktuální hodnota (kurz dnes) minus nákupní cena. U portfolií vedených v Kč (Stocktracker se základní měnou CZK) tak zahrnuje i vliv kurzu, stejně jako ve Stocktrackeru. Import čte soubor jen v tomto zařízení, nic se nikam neposílá.</p>`;
    b.querySelectorAll("[data-pf]").forEach(x => x.onclick = () => { pfView = x.dataset.pf; store.set("pfView", pfView); re(); });
    b.querySelectorAll("tr.click").forEach(tr => tr.onclick = () => editHolding(tr.dataset.s, pfView !== "Vše" ? pfView : null));
    b.querySelector("#pfNew").onclick = () => { const n = prompt("Název nového portfolia:"); if (n && n.trim()){ portfolios[n.trim()] = portfolios[n.trim()] || {}; pfView = n.trim(); savePf(); re(); } };
    const del = b.querySelector("#pfDel"); if (del) del.onclick = () => { if (confirm(`Smazat portfolio „${pfView}“?`)){ delete portfolios[pfView]; pfView = "Vše"; savePf(); re(); } };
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
// =====================================================================
// 2) EARNINGS – next/last results in the card, markers in the chart
// =====================================================================
const dfmt = ts => new Date(ts * 1000).toLocaleDateString("cs-CZ", { day:"numeric", month:"numeric", year:"numeric" });
HOOKS.infoExtra.push(q => {
  if (!q || !q.earnings_release_next_date) return "";
  const days = Math.ceil((q.earnings_release_next_date * 1000 - Date.now()) / 864e5);
  const soon = days >= 0 && days <= 7;
  return `<div class="xpos" style="${soon ? "border-color:#e0b84a" : ""}">📅 Výsledky: <b>${dfmt(q.earnings_release_next_date)}</b> (${days >= 0 ? "za " + days + " " + (days === 1 ? "den" : days < 5 ? "dny" : "dní") : "proběhly"})${q.earnings_release_date ? `<br><span style="color:var(--muted)">Minule: ${dfmt(q.earnings_release_date)}</span>` : ""}</div>`;
});
let earnMarkers = null, earnSeries = null;
function earnMark(){
  if (earnSeries !== mainSeries){ earnMarkers = null; earnSeries = mainSeries; }
  const q = quotes[current]; if (!q || !q.earnings_release_date || !mainSeries || !LC.createSeriesMarkers || !bars.length) return;
  const i = bars.findIndex(b => b.t >= q.earnings_release_date - 86400 * 0.5);
  if (i < 0) return;
  const m = [{ time: bars[i].time, position:"belowBar", shape:"circle", color:"#e0b84a", text:"E", size:1 }];
  if (earnMarkers) earnMarkers.setMarkers(m); else earnMarkers = LC.createSeriesMarkers(mainSeries, m);
}
HOOKS.afterDraw.push(earnMark);
HOOKS.overlay.push((W, H) => {
  const q = quotes[current]; if (!q || !q.earnings_release_next_date || !chart || !bars.length) return "";
  const x = X(tToIdx(q.earnings_release_next_date)); if (x == null || x < 0 || x > W) return "";
  return `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#e0b84a" stroke-opacity=".6" stroke-dasharray="3 4"/>
    <circle cx="${x}" cy="${H - 14}" r="9" fill="#e0b84a"/><text x="${x}" y="${H - 10}" fill="#0f1117" font-size="11" font-weight="700" text-anchor="middle" font-family="system-ui,sans-serif">E</text>`;
});
let quotesSeenFor = "";
HOOKS.afterQuotes.push(() => { const k = current + ((quotes[current] || {}).earnings_release_date || ""); if (k !== quotesSeenFor){ quotesSeenFor = k; if (chart) earnMark(); drawVer++; } });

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
    const add = v => { v = (v || "").trim().toUpperCase(); if (!v) return; if (!v.includes(":")) v = list.find(x => x.endsWith(":" + v)) || ("NASDAQ:" + v); if (!compares.includes(v)){ compares.push(v); store.set("compares", compares); drawChart(); } re(); };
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
const saveAlerts = () => { store.set("alerts", alerts); drawVer++; };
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
  toast(`🔔 <b>${esc(title)}</b><br>${esc(body)}`, 20000); beep();
  if ("Notification" in window && Notification.permission === "granted"){
    try { const reg = await navigator.serviceWorker.getRegistration(); if (reg && reg.showNotification) await reg.showNotification(title, { body, icon:"icons/icon-192.png", tag:title + body }); else new Notification(title, { body, icon:"icons/icon-192.png" }); } catch {}
  }
}
function addAlert(a){
  const q = quotes[a.sym], lvl = a.kind === "line" ? lineLevel(a) : a.price;
  if (lvl == null){ alert("Pro tuhle čáru teď nejde určit cenu."); return; }
  a.dir = q && q.close != null ? (lvl >= q.close ? "above" : "below") : "above";
  a.id = Date.now(); a.active = true; alerts.push(a); saveAlerts(); askNotify();
  toast(`🔔 Alert nastaven: <b>${esc(symOf(a.sym)[1])}</b> ${a.dir === "above" ? "≥" : "≤"} ${fmt(lvl)}`, 5000);
}
function checkAlerts(){
  let changed = false;
  for (const a of alerts){
    if (!a.active) continue;
    const q = quotes[a.sym]; if (!q || q.close == null) continue;
    const lvl = lineLevel(a); if (lvl == null) continue;
    if ((a.dir === "above" && q.close >= lvl) || (a.dir === "below" && q.close <= lvl)){
      a.active = false; a.hit = Date.now(); a.hitPrice = q.close; changed = true;
      notify(`${symOf(a.sym)[1]} ${a.dir === "above" ? "nad" : "pod"} ${fmt(lvl)}`, `Cena ${fmt(q.close)}${a.note ? " · " + a.note : ""}${a.kind === "line" ? " (čára v grafu)" : ""}`);
    }
  }
  if (changed) saveAlerts();
}
HOOKS.afterQuotes.push(checkAlerts);
HOOKS.extraTickers.push(() => alerts.filter(a => a.active).map(a => a.sym));
HOOKS.itemMenu.push((p, full) => popBtn(p, "🔔 Alert na cenu…", () => {
  const q = quotes[full], v = prompt(`Alert pro ${symOf(full)[1]} – při jaké ceně?`, q && q.close != null ? fmtP(q, q.close) : "");
  const price = parseFloat(String(v || "").replace(",", ".").replace(/\s/g, "")); if (price > 0) addAlert({ sym: full, kind:"price", price });
}));
// Bell button in the selected-drawing bar for line drawings
const bell = el("button", { className:"btn", title:"Alert, když cena protne tuto čáru" }, "🔔");
$("selBar").insertBefore(bell, $("selDel"));
bell.onclick = () => { const d = drawings.find(x => x.id === selected); if (d) addAlert({ sym: current, kind:"line", drawingId: d.id }); };
const origUpd = updateSelBar;
updateSelBar = function(){ origUpd(); const d = drawings.find(x => x.id === selected); bell.style.display = d && LINE_TYPES.includes(d.type) ? "" : "none"; };
// Show active price alerts on the chart
HOOKS.overlay.push((W, H) => {
  let s = "";
  for (const a of alerts){ if (!a.active || a.sym !== current || a.kind !== "price") continue;
    const y = Y(a.price); if (y == null || y < 0 || y > H) continue;
    s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#ff9800" stroke-opacity=".8" stroke-dasharray="6 4"/><text x="${W - 70}" y="${y - 4}" fill="#ff9800" font-size="11" text-anchor="end" font-family="system-ui,sans-serif">🔔 ${fmt(a.price)}</text>`; }
  return s;
});
function openAlerts(){
  modal("Alerty", (b, re) => {
    const perm = "Notification" in window ? Notification.permission : "unsupported";
    b.innerHTML = `<div class="xrow"><input id="as" placeholder="Symbol" value="${esc(current)}" style="width:150px;text-transform:uppercase"><input id="ap" type="number" step="any" placeholder="Cena" style="width:120px"><input id="an" placeholder="Poznámka (nepovinné)" style="flex:1;min-width:120px"><button class="primary" id="aa">Přidat</button></div>
      <p class="xnote">Alert na čáru: vyber v grafu horizontální nebo trendovou čáru a klikni na 🔔. Upozornění přijde, když cena protne úroveň (kontrola každou minutu, ceny zpožděné ~15 min).<br>
      ⚠️ Funguje jen při otevřené aplikaci (může být na pozadí). Při úplně zavřené aplikaci by bylo potřeba vlastní server.</p>
      <div class="xrow">${perm === "granted" ? "✅ Oznámení povolena" : perm === "denied" ? "🚫 Oznámení jsou v prohlížeči zakázaná – povol je v nastavení webu." : perm === "unsupported" ? "Tento prohlížeč oznámení nepodporuje (na iPhonu fungují jen v aplikaci přidané na plochu, iOS 16.4+)." : '<button class="xbtn" id="aperm">Povolit oznámení</button>'}</div>
      <table class="xt"><thead><tr><th>Symbol</th><th>Podmínka</th><th>Stav</th><th></th></tr></thead><tbody>
      ${alerts.slice().reverse().map(a => { const lvl = lineLevel(a); return `<tr><td><b>${esc(symOf(a.sym)[1])}</b>${a.note ? `<br><small style="color:var(--muted)">${esc(a.note)}</small>` : ""}</td>
        <td>${a.kind === "line" ? "čára " : ""}${a.dir === "above" ? "≥" : "≤"} ${lvl != null ? fmt(lvl) : "–"}</td>
        <td>${a.active ? "čeká" : `<span class="up">spuštěn ${new Date(a.hit).toLocaleString("cs-CZ")}</span>`}</td>
        <td>${!a.active ? `<button class="xbtn" data-re="${a.id}">Znovu</button> ` : ""}<button class="xbtn danger" data-del="${a.id}">×</button></td></tr>`; }).join("") || '<tr><td colspan="4" class="xnote">Žádné alerty.</td></tr>'}
      </tbody></table>`;
    b.querySelector("#aa").onclick = () => { let s = b.querySelector("#as").value.trim().toUpperCase(); if (!s.includes(":")) s = list.find(x => x.endsWith(":" + s)) || s;
      const price = parseFloat(b.querySelector("#ap").value); if (!(price > 0)) return alert("Zadej cenu.");
      addAlert({ sym:s, kind:"price", price, note: b.querySelector("#an").value.trim() }); loadQuotes(); re(); };
    const pb = b.querySelector("#aperm"); if (pb) pb.onclick = async () => { await askNotify(); re(); };
    b.querySelectorAll("[data-del]").forEach(x => x.onclick = () => { alerts = alerts.filter(a => String(a.id) !== x.dataset.del); saveAlerts(); re(); });
    b.querySelectorAll("[data-re]").forEach(x => x.onclick = () => { const a = alerts.find(a => String(a.id) === x.dataset.re); const q = quotes[a.sym], lvl = lineLevel(a); if (q && lvl != null) a.dir = lvl >= q.close ? "above" : "below"; a.active = true; saveAlerts(); re(); });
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
  inp.onchange = () => { let v = inp.value.trim().toUpperCase(); if (!v || v.startsWith("=")) v = "="; else if (!v.includes(":")) v = list.find(x => x.endsWith(":" + v)) || ("NASDAQ:" + v); minis[k].sym = v; store.set("minis", minis); applyLayout(); };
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
  m.chart = LC.createChart(m.cbox, { autoSize:true, layout:{ background:{ type:"solid", color:"#0f1117" }, textColor:"#9aa1b2", fontSize:10 },
    grid:{ vertLines:{ color:"#161a23" }, horzLines:{ color:"#161a23" } }, rightPriceScale:{ borderColor:"#262b38" },
    timeScale:{ borderColor:"#262b38", timeVisible: INTRADAY(m.cfg.tf), rightOffset:4 }, crosshair:{ mode:0 }, localization:{ locale:"cs-CZ" } });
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
const SYNC_KEYS = ["sections","inds","portfolios","pfView","alerts","compares","templates","layout","minis","magnet","ctype","scale"];
const isSynced = k => SYNC_KEYS.includes(k) || k.startsWith("draw:");
let ghToken = store.get("ghtoken", ""), gistId = store.get("gistid", ""), localStamp = store.get("syncStamp", 0), pushTimer = null, applying = false, lastPull = 0, syncStatus = "";
const origSet = store.set;
store.set = (k, v) => { origSet(k, v); if (!applying && ghToken && isSynced(k)){ localStamp = Date.now(); origSet("syncStamp", localStamp); clearTimeout(pushTimer); pushTimer = setTimeout(push, 4000); } };
const gh = (path, opt = {}) => fetch("https://api.github.com" + path, { ...opt, headers:{ Authorization:"Bearer " + ghToken, Accept:"application/vnd.github+json", "Content-Type":"application/json" } });
function snapshot(){
  const data = {};
  for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (isSynced(k)) data[k] = store.get(k, null); }
  return { app:"muj-graf", v:1, updatedAt: localStamp || Date.now(), data };
}
async function push(){
  if (!ghToken) return;
  try {
    const body = JSON.stringify({ description:"Můj graf – synchronizace", files:{ "muj-graf.json":{ content: JSON.stringify(snapshot()) } } });
    const r = gistId ? await gh("/gists/" + gistId, { method:"PATCH", body }) : await gh("/gists", { method:"POST", body: JSON.stringify({ ...JSON.parse(body), public:false }) });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json(); if (!gistId){ gistId = j.id; origSet("gistid", gistId); }
    syncStatus = "Uloženo " + new Date().toLocaleTimeString("cs-CZ");
  } catch (e) { syncStatus = "Chyba ukládání (" + e.message + ")"; }
}
async function findGist(){
  const r = await gh("/gists?per_page=100"); if (!r.ok) throw new Error(r.status);
  const g = (await r.json()).find(x => x.files && x.files["muj-graf.json"]); return g ? g.id : "";
}
async function pull(manual){
  if (!ghToken || (!manual && Date.now() - lastPull < 30000)) return;
  lastPull = Date.now();
  try {
    if (!gistId){ gistId = await findGist(); if (gistId) origSet("gistid", gistId); else { await push(); return; } }
    const r = await gh("/gists/" + gistId); if (!r.ok) throw new Error(r.status);
    const f = (await r.json()).files["muj-graf.json"]; if (!f) return;
    const content = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
    const remote = JSON.parse(content);
    if (remote.updatedAt > localStamp){
      applying = true;
      for (let i = localStorage.length - 1; i >= 0; i--){ const k = localStorage.key(i); if (k.startsWith("draw:") && !(k in remote.data)) localStorage.removeItem(k); }
      Object.entries(remote.data).forEach(([k, v]) => origSet(k, v));
      localStamp = remote.updatedAt; origSet("syncStamp", localStamp); applying = false;
      syncStatus = "Načteno z jiného zařízení"; location.reload();
    } else if (remote.updatedAt < localStamp) await push();
    else syncStatus = "Aktuální " + new Date().toLocaleTimeString("cs-CZ");
  } catch (e) { applying = false; syncStatus = "Chyba synchronizace (" + e.message + ")"; }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) pull(); });
if (ghToken) pull(true);
function openSync(){
  modal("Synchronizace mezi zařízeními", (b, re) => {
    b.innerHTML = `<p class="xnote">Seznamy, kresby, indikátory, portfolio, alerty a šablony se ukládají do <b>soukromého Gistu na tvém GitHubu</b>, takže je uvidíš na počítači i na mobilu. Klíč Twelve Data ani GitHub token se nesynchronizují.</p>
      <ol class="xnote" style="padding-left:18px">
        <li>Otevři <a href="https://github.com/settings/tokens/new?scopes=gist&description=Muj%20graf" target="_blank" rel="noopener">github.com → nový token</a> (už bude zaškrtnuté jen <b>gist</b>), nastav expiraci a klikni <b>Generate token</b>.</li>
        <li>Token zkopíruj a vlož sem. Totéž udělej na druhém zařízení (stejný token).</li>
      </ol>
      <div class="xrow"><input id="gt" type="password" placeholder="ghp_…" value="${esc(ghToken)}" style="flex:1;min-width:0" autocomplete="off"><button class="primary" id="gs">Uložit a synchronizovat</button></div>
      ${ghToken ? `<div class="xrow"><button class="xbtn" id="gn">Synchronizovat teď</button><button class="xbtn danger" id="go">Odpojit</button><span class="xnote">${esc(syncStatus || (gistId ? "Připojeno" : ""))}</span></div>` : ""}
      <p class="xnote">Při změně na obou zařízeních zároveň vyhraje ta novější. Token je uložený jen v tomto zařízení.</p>`;
    b.querySelector("#gs").onclick = async () => { ghToken = b.querySelector("#gt").value.trim(); origSet("ghtoken", ghToken); if (!ghToken) return re();
      syncStatus = "Připojuji…"; re();
      try { const r = await gh("/user"); if (!r.ok) throw new Error(r.status === 401 ? "neplatný token" : r.status); await pull(true); if (!syncStatus.startsWith("Chyba")) syncStatus = syncStatus || "Připojeno"; }
      catch (e) { syncStatus = "Chyba: " + e.message; } re(); };
    const n = b.querySelector("#gn"); if (n) n.onclick = async () => { syncStatus = "Synchronizuji…"; re(); await pull(true); if (syncStatus.startsWith("Aktuální")) await push(); re(); };
    const o = b.querySelector("#go"); if (o) o.onclick = () => { ghToken = ""; gistId = ""; origSet("ghtoken", ""); origSet("gistid", ""); syncStatus = ""; re(); };
  });
}
topBtn("sync", "", "Synchronizace mezi zařízeními", openSync);
// Also from the settings dialog
$("setDlg").querySelector(".body").insertAdjacentHTML("beforeend", `<h4 style="margin-top:16px">Synchronizace</h4><p style="margin:0"><button class="xbtn" id="openSync">Nastavit synchronizaci mezi zařízeními</button></p>`);
$("openSync").onclick = () => { $("setDlg").close(); openSync(); };

// First refresh so portfolio FX and alert symbols are fetched
loadQuotes();
})();
