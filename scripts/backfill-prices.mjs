// One-off: turn a TCGCSV daily price archive into a dated MaslinDex snapshot (prices/DATE.json).
// Usage: node scripts/backfill-prices.mjs 2026-12-04 path/to/extracted/prices
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
const [date, pricesPath] = process.argv.slice(2);
const GROUP = 24831;
const products = (await (await fetch(`https://tcgcsv.com/tcgplayer/3/${GROUP}/products`, { headers: { "User-Agent": "MaslinDex/1.0" } })).json()).results;
const numOf = {};
for (const p of products) {
  const num = (p.extendedData || []).find(e => e.name === "Number");
  const m = num && String(num.value).match(/^0*(\d+)\s*\//);
  if (m) numOf[p.productId] = +m[1];
}
const rows = JSON.parse(readFileSync(pricesPath, "utf8")).results;
const prices = {};
for (const row of rows) {
  const n = numOf[row.productId]; if (!n || n > 141) continue;
  const v = row.marketPrice ?? row.midPrice; if (v == null) continue;
  prices[row.subTypeName === "Reverse Holofoil" ? n + "r" : String(n)] = Math.round(v * 100) / 100;
}
if (Object.keys(prices).length < 100) throw new Error("Only " + Object.keys(prices).length + " prices found; not saving.");
mkdirSync("prices", { recursive: true });
writeFileSync(`prices/${date}.json`, JSON.stringify({ date, prices, source: "TCGCSV daily archive" }));
const idx = existsSync("prices/index.json") ? JSON.parse(readFileSync("prices/index.json", "utf8")) : [];
if (!idx.includes(date)) idx.push(date);
idx.sort(); writeFileSync("prices/index.json", JSON.stringify(idx));
console.log(`Saved ${Object.keys(prices).length} prices for ${date}`);
