/**
 * Charts – automatické načítání ze Stocktrackeru.
 * Vlož do tabulky: Rozšíření → Apps Script. Skript tabulku jen čte a data vydá jen tomu, kdo zná klíč.
 * @OnlyCurrentDoc
 */
const KEY = "__KEY__";
const SHEETS = { "Portfolio": 60, "Portfolio History": 30, "Transakce": 12, "Teze": 60 }; // list: nejvíc sloupců

function doGet() { return ContentService.createTextOutput("Charts: skript běží. Tuhle adresu vlož do aplikace."); }

function doPost(e) {
  const out = x => ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  let q = {};
  try { q = JSON.parse(e.postData.contents); } catch (err) {}
  if (KEY.length < 32 || q.key !== KEY) return out({ error: "key" });
  const ss = SpreadsheetApp.getActiveSpreadsheet(), tz = ss.getSpreadsheetTimeZone(), sheets = {};
  const cell = v => {
    if (v === "") return null;
    if (!(v instanceof Date)) return v;
    const p = Utilities.formatDate(v, tz, "yyyy-MM-dd").split("-"); // datum → pořadové číslo dne jako v Excelu
    return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5 + 25569;
  };
  Object.keys(SHEETS).forEach(n => {
    const s = ss.getSheetByName(n); if (!s || !s.getLastRow()) return;
    const rows = s.getRange(1, 1, s.getLastRow(), Math.min(SHEETS[n], s.getLastColumn())).getValues().map(r => r.map(cell));
    // Předpřipravené řádky bez tickeru a data se neposílají
    sheets[n] = n === "Transakce" ? rows.filter((r, i) => i < 12 || r.slice(0, 5).some(c => c !== null)) : rows.filter(r => r.some(c => c !== null));
  });
  return out({ v: 1, name: ss.getName(), sheets: sheets });
}
