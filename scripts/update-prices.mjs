// Price update for MaslinDex, for every set in the app (runs Mondays and Thursdays).
// Pulls TCGplayer market prices (Near Mint) from TCGCSV, reads the family collection for each set from the
// Google Sheet backend, then writes that set's price file, cost-to-finish history and a dated snapshot.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const API_URL = (html.match(/const API_URL = "([^"]*)"/) || [])[1];
// The app's set list lives in index.html between the SETS-BEGIN / SETS-END markers.
const setsSrc = html.match(/\/\/ SETS-BEGIN\n([\s\S]*?)\/\/ SETS-END/)[1];
const SETS = new Function(setsSrc + "; return SETS;")();

const get = async url => { const r = await fetch(url, { headers: { "User-Agent": "MaslinDex/1.0" } }); if (!r.ok) throw new Error(url + " " + r.status); return r.json(); };
let groups = null; // TCGCSV's list of Pokémon sets, only fetched if a set gives a name instead of a group number
async function groupOf(set) {
  if (set.tcg.group) return set.tcg.group;
  groups = groups || (await get("https://tcgcsv.com/tcgplayer/3/groups")).results; // name lookup is for Pokémon sets
  const g = groups.find(g => g.abbreviation === set.code) || groups.find(g => g.name.toLowerCase().includes(set.tcg.name.toLowerCase()));
  if (!g) throw new Error("No TCGplayer group found for " + set.name);
  console.log(`${set.name}: TCGplayer group ${g.groupId} "${g.name}"`);
  return g.groupId;
}

const today = new Date().toISOString().slice(0, 10);
const sum = a => Math.round(a.reduce((t, x) => t + (isFinite(x) ? x : 0), 0) * 100) / 100;
let failures = 0;

for (const [id, set] of Object.entries(SETS)) {
  try {
    const CARDS = set.raw.split(";").map((s, i) => { const [name, r] = s.split("|"); return { n: i + 1, name, r }; });
    const NO_REV = new Set(set.noRev);
    const keysOf = n => [String(n), ...(set.reverse !== false && n <= set.main && !NO_REV.has(n) ? [n + "r"] : [])];
    // Cards whose printed number isn't the usual NNN/main (e.g. RGB Mew "R/RGB", Classic Collection "4/102").
    const byNum = Object.fromEntries(Object.entries(set.nums || {}).map(([n, label]) => [label, +n]));
    const versions = CARDS.flatMap(c => keysOf(c.n));

    // The set's TCGplayer group, plus any extra groups (30th Celebration's Classic Collection is its own group).
    const groupIds = [await groupOf(set), ...((set.tcg.extra || []).map(x => x.group))];
    const products = [], priceRows = [];
    for (const [i, g] of groupIds.entries()) {
      const BASE = `https://tcgcsv.com/tcgplayer/${set.tcg.category || 3}/${g}`; // TCGplayer category: 3 = Pokémon, 1 = Magic
      (await get(`${BASE}/products`)).results.forEach(p => products.push(Object.assign(p, { extraGroup: i > 0 })));
      priceRows.push(...(await get(`${BASE}/prices`)).results);
    }

    const numOf = {}, names = {}, pids = {};
    for (const p of products) {
      const num = (p.extendedData || []).find(e => e.name === "Number");
      if (!num) continue;
      // Magic sets list tokens under the same collector numbers as real cards (HOB token 239 vs Gleaming Splendor 239): skip them.
      if (/\btoken\b/i.test(p.name)) continue;
      const label = String(num.value).trim();
      const m = !p.extraGroup && label.match(/^0*(\d+)\s*\//);
      const n = byNum[label] || (m ? +m[1] : 0);
      // Magic: also require the product name to start with our card's name, so a stray product can't take a card's number.
      const simple = x => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (n && set.tcg.category === 1 && CARDS[n - 1] && !simple(p.name).startsWith(simple(CARDS[n - 1].name))) continue;
      if (n) { numOf[p.productId] = n; names[n] = p.name; pids[n] = p.productId; } // name for Mass Entry, ID for card pictures
    }
    const prices = {}, printings = {};
    for (const row of priceRows) {
      const n = numOf[row.productId]; if (!n || n > CARDS.length) continue;
      // Pokémon: "Reverse Holofoil" is the reverse version. Magic sets with foilIsRev: "Foil" of a main card is its foil version.
      const isRev = row.subTypeName === "Reverse Holofoil" || (set.foilIsRev && row.subTypeName === "Foil" && n <= set.main);
      const k = isRev ? n + "r" : String(n);
      printings[k] = row.subTypeName; // TCGplayer's printing name: Normal, Holofoil or Reverse Holofoil
      const v = row.marketPrice ?? row.midPrice; if (v == null) continue;
      prices[k] = Math.round(v * 100) / 100;
    }
    // A bad or empty reply from TCGCSV shouldn't wipe out good prices: skip this set and keep its last good file.
    if (Object.keys(prices).length < versions.length * 0.5) throw new Error(`only ${Object.keys(prices).length} of ${versions.length} prices found; keeping the last good file`);

    // What the family still needs for this set, from the backend sheet (public read). An older backend
    // script only knows Delta Reign, so other sets are left out of the history until it's updated.
    let have = null;
    try {
      if (API_URL) {
        const s = await get(API_URL + "?set=" + id);
        if (s.ok && (s.set || "dr") === id) have = s.have || {};
      }
    } catch (e) { console.log(`${set.name}: could not read the sheet:`, e.message); }

    // Black Star Promos from this set's products (Delta Reign's MEP 111–117). Priced on their own, never in the set totals.
    if (set.promos && set.promos.list.length) {
      try {
        const simple = x => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "");
        const BASE = `https://tcgcsv.com/tcgplayer/3/${set.promos.tcg.group}`;
        const pp = (await get(`${BASE}/products`)).results, pr = (await get(`${BASE}/prices`)).results;
        let found = 0;
        for (const promo of set.promos.list) {
          const want = String(promo.num || promo.id);
          const cand = pp.filter(x => { const num = (x.extendedData || []).find(e => e.name === "Number"); return num && String(num.value).trim().replace(/^0+/, "") === want; })
            .filter(x => simple(x.name).startsWith(simple(promo.name)))
            .filter(x => promo.pc ? /pokemon center/i.test(x.name) : !/pokemon center|\[staff\]|prerelease/i.test(x.name));
          if (cand.length !== 1) { console.log(`${set.name} promo ${promo.id}: ${cand.length} matches`, cand.map(x => x.name)); continue; }
          const prod = cand[0], k = "p" + promo.id;
          names[k] = prod.name; pids[k] = prod.productId;
          const rows = pr.filter(r => r.productId === prod.productId);
          const row = rows.find(r => r.subTypeName === "Holofoil") || rows.find(r => r.subTypeName === "Normal") || rows[0];
          if (row) { printings[k] = row.subTypeName; const v = row.marketPrice ?? row.midPrice; if (v != null) { prices[k] = Math.round(v * 100) / 100; found++; } }
        }
        console.log(`${set.name}: prices for ${found} of ${set.promos.list.length} promos.`);
      } catch (e) { console.log(`${set.name} promos: ${e.message}`); }
    }

    const cheapest = n => Math.min(...keysOf(n).map(k => prices[k] ?? Infinity));
    writeFileSync(set.files.prices, JSON.stringify({ updated: today, source: "TCGplayer market price (Near Mint) via tcgcsv.com", prices, printings, names, pids }));

    // Dated snapshot of every price, kept forever, so the app can show whether prices are rising or falling.
    mkdirSync(set.files.snaps, { recursive: true });
    writeFileSync(`${set.files.snaps}/${today}.json`, JSON.stringify({ date: today, prices }));
    const idxFile = `${set.files.snaps}/index.json`;
    const dates = existsSync(idxFile) ? JSON.parse(readFileSync(idxFile, "utf8")) : [];
    if (!dates.includes(today)) dates.push(today);
    dates.sort();
    writeFileSync(idxFile, JSON.stringify(dates));

    const hist = existsSync(set.files.hist) ? JSON.parse(readFileSync(set.files.hist, "utf8")) : [];
    const point = { date: today };
    if (have) {
      const anyHave = n => keysOf(n).some(k => have[k]) || have[n + "s"];
      point.base = sum(CARDS.filter(c => c.n <= set.main && !anyHave(c.n)).map(c => cheapest(c.n)));
      // Cards the app prices on their own (30th Celebration's RGB Mews) stay out of the full and master totals.
      const apart = n => !!set.apart && set.apart.rar.includes(CARDS[n - 1].r);
      point.full = sum(CARDS.filter(c => !anyHave(c.n) && !apart(c.n)).map(c => cheapest(c.n)));
      point.master = sum(versions.filter(k => !have[k] && !apart(parseInt(k))).map(k => prices[k]));
      if (set.apart) point.apart = sum(versions.filter(k => !have[k] && apart(parseInt(k))).map(k => prices[k]));
      point.owned = sum(Object.keys(have).filter(k => have[k]).map(k => prices[k]));
    }
    point.allCards = sum(versions.map(k => prices[k]));
    const i = hist.findIndex(h => h.date === today);
    if (i >= 0) hist[i] = point; else hist.push(point);
    writeFileSync(set.files.hist, JSON.stringify(hist, null, 0));
    console.log(`${set.name}: prices for ${Object.keys(prices).length} versions.`, point);
  } catch (e) {
    failures++;
    console.log(`${set.name}: ${e.message}`);
  }
}
if (failures === Object.keys(SETS).length) throw new Error("No set could be updated.");
