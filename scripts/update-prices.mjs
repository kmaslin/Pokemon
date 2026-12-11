// Weekly price update for MaslinDex (Delta Reign).
// Pulls TCGplayer market prices (Near Mint) from TCGCSV, reads the family collection from the
// Google Sheet backend, then writes prices.json and appends a point to price-history.json.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const GROUP = 24831; // TCGplayer group "ME06: Delta Reign"
const BASE = `https://tcgcsv.com/tcgplayer/3/${GROUP}`;
const html = readFileSync("index.html", "utf8");
const API_URL = (html.match(/const API_URL = "([^"]*)"/) || [])[1];
const RAW = html.match(/const RAW = `([\s\S]*?)`/)[1];
const NO_REV = new Set(JSON.parse("[" + html.match(/const NO_REV = new Set\(\[([^\]]*)\]\)/)[1] + "]"));
const CARDS = RAW.split(";").map((s, i) => { const [name, r] = s.split("|"); return { n: i + 1, name, r }; });

const get = async url => { const r = await fetch(url, { headers: { "User-Agent": "MaslinDex/1.0" } }); if (!r.ok) throw new Error(url + " " + r.status); return r.json(); };
const products = (await get(`${BASE}/products`)).results;
const priceRows = (await get(`${BASE}/prices`)).results;

const numOf = {}, names = {};
for (const p of products) {
  const num = (p.extendedData || []).find(e => e.name === "Number");
  const m = num && String(num.value).match(/^0*(\d+)\s*\//);
  if (m) { numOf[p.productId] = +m[1]; names[+m[1]] = p.name; } // TCGplayer's product name, used for Mass Entry lists
}
const prices = {}, printings = {};
for (const row of priceRows) {
  const n = numOf[row.productId]; if (!n || n > CARDS.length) continue;
  const k = row.subTypeName === "Reverse Holofoil" ? n + "r" : String(n);
  printings[k] = row.subTypeName; // TCGplayer's printing name: Normal, Holofoil or Reverse Holofoil
  const v = row.marketPrice ?? row.midPrice; if (v == null) continue;
  prices[k] = Math.round(v * 100) / 100;
}

// A bad or empty reply from TCGCSV shouldn't wipe out good prices: stop before writing anything.
if (Object.keys(prices).length < 100) throw new Error(`Only ${Object.keys(prices).length} prices found; keeping the last good prices.json.`);

// What the family still needs, from the backend sheet (public read).
let have = null;
try { if (API_URL) { const s = await get(API_URL); if (s.ok) have = s.have || {}; } } catch (e) { console.log("Could not read the sheet:", e.message); }

const keysOf = n => [String(n), ...(n <= 103 && !NO_REV.has(n) ? [n + "r"] : [])];
const cheapest = n => Math.min(...keysOf(n).map(k => prices[k] ?? Infinity));
const sum = a => Math.round(a.reduce((t, x) => t + (isFinite(x) ? x : 0), 0) * 100) / 100;
const today = new Date().toISOString().slice(0, 10);
const out = { updated: today, source: "TCGplayer market price (Near Mint) via tcgcsv.com", prices, printings, names };
writeFileSync("prices.json", JSON.stringify(out));

// Dated snapshot of every price, kept forever, so the app can show whether prices are rising or falling.
mkdirSync("prices", { recursive: true });
writeFileSync(`prices/${today}.json`, JSON.stringify({ date: today, prices }));
const idxFile = "prices/index.json";
const dates = existsSync(idxFile) ? JSON.parse(readFileSync(idxFile, "utf8")) : [];
if (!dates.includes(today)) dates.push(today);
dates.sort();
writeFileSync(idxFile, JSON.stringify(dates));

const histFile = "price-history.json";
const hist = existsSync(histFile) ? JSON.parse(readFileSync(histFile, "utf8")) : [];
const point = { date: today };
if (have) {
  const anyHave = n => keysOf(n).some(k => have[k]) || have[n + "s"];
  point.base = sum(CARDS.filter(c => c.n <= 103 && !anyHave(c.n)).map(c => cheapest(c.n)));
  point.full = sum(CARDS.filter(c => !anyHave(c.n)).map(c => cheapest(c.n)));
  point.master = sum(CARDS.flatMap(c => keysOf(c.n)).filter(k => !have[k]).map(k => prices[k]));
  point.owned = sum(Object.keys(have).filter(k => have[k]).map(k => prices[k]));
}
point.allCards = sum(CARDS.flatMap(c => keysOf(c.n)).map(k => prices[k]));
const i = hist.findIndex(h => h.date === today);
if (i >= 0) hist[i] = point; else hist.push(point);
writeFileSync(histFile, JSON.stringify(hist, null, 0));
console.log(`Prices for ${Object.keys(prices).length} versions.`, point);
