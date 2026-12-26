// ============================================================
// MASLINDEX BACKEND · v2.0 · 2026-12-25 22:45 CT
// Adds Delta Reign's MEP Black Star Promos (111–117 + Pokémon Center Kyogre) and reports its version to the app.
// ============================================================
var SCRIPT_VERSION = 'v2.0 · 2026-12-25 22:45';

/**
 * MaslinDex backend for the "Delta Reign Backend" Google Sheet. One sheet holds every set:
 *   Delta Reign  → the "Delta Reign" tab (called "Cards" before; setup renames it)
 *   Pitch Black  → the "Pitch Black" tab
 * Each tab has one row per collectible version: regular cards, reverse holos and special prints.
 *
 * Setup (one time, and again whenever a new set is added to this file):
 *  1. Open the sheet → Extensions → Apps Script.
 *  2. Replace everything in Code.gs with this file and click Save.
 *  3. Run the "setup" function (choose it in the toolbar, click Run). It adds a tab for any set that
 *     doesn't have one yet (tabs with your cards in them are never rebuilt), then tidies the tabs:
 *     names, order and colours, with the script-only tabs (Meta, Images) hidden.
 *  4. Deploy → Manage deployments → edit (pencil) → Version: "New version" → Deploy.
 *     That keeps the same /exec URL, so the app doesn't change.
 *
 * Family password (stops anyone without it from changing the checklist):
 *   Project Settings (gear icon) → Script Properties → FAMILY_PASSWORD. Reading still works without it.
 *
 * Card images: run "importImages" to copy every set's card pictures into Drive (one folder per set),
 * so the app keeps working even if the picture sites go away. Run it again if it says some are left.
 *
 * Promos: a set can list Black Star Promos from its products (Delta Reign: MEP 111–117). They get their own rows at the
 * bottom of the set's tab (Key "p111" …, # "MEP 111"), and setup adds those rows to a tab that already exists.
 */

const SETS = {
  dr: {
    name: 'Delta Reign', slug: 'delta-reign', tab: 'Delta Reign', oldTab: 'Cards', main: 103, packsKey: 'packs',
    images: 'Delta Reign Images', oldImages: 'Images', imageFolder: 'Delta Reign Card Images', color: '#10b981',
    imgSource: n => 'https://pokecottagecdn.com/mastersets/images/cards/me6-delta-reign-' + ('00' + n).slice(-3) + '-official-en-20261030__large.webp',
    raw: "Heracross|C;Surskit|C;Masquerain|C;Cacnea|C;Cacturne|R;Combee|C;Vespiquen|C;Shaymin|U;Virizion|U;Wimpod|C;Mega Golisopod ex|DR;Sprigatito|C;Floragato|U;Meowscarada ex|DR;Smoliv|C;Dolliv|C;Arboliva|U;Growlithe|C;Arcanine|R;Magmar|U;Magmortar|R;Torkoal|C;Heat Rotom ex|DR;Heatmor|C;Mantine|C;Kyogre|R;Frillish|C;Jellicent|U;Wishiwashi ex|DR;Electabuzz|C;Electivire|U;Jolteon|U;Raikou ex|DR;Rotom|C;Thundurus|U;Pincurchin|C;Pawmi|C;Pawmo|C;Pawmot|U;Wattrel|C;Kilowattrel|U;Miraidon|U;Drowzee|C;Hypno|C;Giratina|R;Golett|C;Mega Golurk ex|DR;Enamorus|U;Sandshrew|C;Sandslash|C;Onix|C;Steelix|R;Groudon|R;Landorus|U;Nidoran F|C;Nidorina|C;Nidoqueen|R;Spinarak|C;Ariados|C;Sableye|C;Carvanha|C;Sharpedo|C;Darkrai|U;Purrloin|C;Liepard|C;Zorua|C;Zoroark ex|DR;Inkay|C;Mega Malamar ex|DR;Morpeko|U;Zarude|U;Druddigon|U;Jangmo-o|C;Hakamo-o|C;Kommo-o|R;Cyclizar|C;Tauros|C;Eevee|C;Delibird|U;Azurill|C;Swablu|C;Altaria|R;Kecleon|C;Mega Rayquaza ex|DR;Tornadus|U;Fletchling|C;Fletchinder|C;Talonflame ex|DR;Aarune|U;Adventure Lantern|U;Custom Vest|U;Emcee's Hype|C;Grisham|U;Legendary Pyroduct (Left)|U;Legendary Pyroduct (Right)|U;Legendary Summit (Left)|U;Legendary Summit (Right)|U;Legendary Trench (Left)|U;Legendary Trench (Right)|U;Mega Rayquaza Cap|U;Tasty Rice Ball|C;Tate & Liza's Training|U;Zinnia's Trust|U;Masquerain|IR;Sprigatito|IR;Growlithe|IR;Magmortar|IR;Electivire|IR;Pincurchin|IR;Enamorus|IR;Groudon|IR;Zorua|IR;Inkay|IR;Eevee|IR;Azurill|IR;Altaria|IR;Kecleon|IR;Mega Golisopod ex|UR;Heat Rotom ex|UR;Wishiwashi ex|UR;Raikou ex|UR;Mega Golurk ex|UR;Mega Malamar ex|UR;Talonflame ex|UR;Aarune|UR;Adventure Lantern|UR;Custom Vest|UR;Emcee's Hype|UR;Pokémon Catcher|UR;Tate & Liza's Training|UR;Zinnia's Trust|UR;Bubbly W Energy|UR;Growing G Energy|UR;Nitro R Energy|UR;Mega Golisopod ex|SIR;Raikou ex|SIR;Mega Golurk ex|SIR;Mega Rayquaza ex|SIR;Aarune|SIR;Zinnia's Trust|SIR;Mega Rayquaza ex|MHR",
    noRev: [11, 14, 23, 29, 33, 47, 67, 69, 84, 88, 94, 95, 96, 97, 98, 99],
    special: {
      21: 'Non-holo (Build & Battle Box)',
      26: 'Stamped holo (What\'s Your Favorite? — Hot Topic, B&N, Five Below, Macy\'s)',
      45: 'Stamped holo (What\'s Your Favorite? — Best Buy)',
      53: 'Stamped holo (What\'s Your Favorite? — EB Games CA/AU)',
      75: 'Non-holo (Build & Battle Box)'
    },
    // Black Star Promos from Delta Reign products. pid = TCGplayer product, used for the picture.
    promos: { code: 'MEP', list: [
      { id: '111', name: 'Masquerain', src: 'Build & Battle Box', pid: 730455 },
      { id: '112', name: 'Magmortar', src: 'Build & Battle Box', pid: 730453 },
      { id: '113', name: 'Enamorus', src: 'Build & Battle Box', pid: 730451 },
      { id: '114', name: 'Kommo-o', src: 'Build & Battle Box', pid: 730130 },
      { id: '115', name: 'Spritzee', label: 'Cosmos holo', src: 'single-pack blister', pid: 732591 },
      { id: '116', name: 'Seel', label: 'Cosmos holo', src: '3-pack blister', pid: 731807 },
      { id: '117', name: 'Kyogre', src: 'Elite Trainer Box', pid: 731799 },
      { id: '117pc', num: '117', name: 'Kyogre', label: 'Pokémon Center', src: 'Pokémon Center Elite Trainer Box', pid: 732872 }
    ] }
  },
  pb: {
    name: 'Pitch Black', slug: 'pitch-black', tab: 'Pitch Black', main: 84, packsKey: 'packs pb',
    images: 'Pitch Black Images', imageFolder: 'Pitch Black Card Images', color: '#7c3aed',
    // Pokécottage picture names: number, name with underscores, Standard (common/uncommon) or Holo.
    imgSource: n => {
      const c = SETS.pb.raw.split(';')[n - 1].split('|');
      const name = n === 83 ? 'Shadowy_Basic_Darkness_Energy' : c[0].replace(/[^A-Za-z0-9-]+/g, '_');
      return 'https://pokecottagecdn.com/mastersets/images/cards/pitch-black-master-set__2026-07-17__me5__' + n + '__' + name + '__' + (c[1] === 'C' || c[1] === 'U' ? 'Standard' : 'Holo') + '__large.webp';
    },
    raw: "Tropius|C;Grubbin|C;Fomantis|C;Lurantis ex|DR;Poltchageist|C;Sinistcha|U;Heatran|U;Mega Delphox ex|DR;Sizzlipede|C;Centiskorch|C;Charcadet|C;Armarouge|R;Goldeen|C;Seaking|U;Wailmer|C;Wailord ex|DR;Relicanth|U;Popplio|C;Brionne|C;Primarina|R;Finizen|C;Palafin|U;Electrike|C;Manectric|U;Charjabug|C;Vikavolt|U;Mega Zeraora ex|DR;Miraidon|R;Slowpoke|C;Slowbro|U;Mega Slowbro ex|DR;Jynx|C;Shuppet|C;Banette|U;Spiritomb|R;Litwick|C;Lampent|U;Mega Chandelure ex|DR;Dhelmise|U;Marshadow|U;Annihilape|U;Mankey|C;Primeape|C;Cranidos|C;Rampardos ex|DR;Drilbur|C;Koraidon|R;Mega Darkrai ex|DR;Vullaby|C;Mandibuzz|C;Inkay|C;Malamar|U;Nickit|C;Thievul|U;Morpeko ex|DR;Zarude|R;Maschiff|C;Mabosstiff|C;Chi-Yu|R;Skarmory|C;Shieldon|C;Bastiodon|R;Bronzor|C;Bronzong|U;Mega Excadrill ex|DR;Pikipek|C;Trumbeak|C;Toucannon|U;Type: Null|C;Silvally|R;Bombirdier|C;Antique Armor Fossil|C;Antique Skull Fossil|C;Backtrack Badge|U;Dark Bell|U;Fossil Quarry|U;Gladion's Final Battle|U;Gwynn|U;Jett|U;Misty's Vitality|U;Rust Syndicate Grunt|U;Tremendous Bomb|U;Shadowy D Energy|R;Voltaic L Energy|R;Fomantis|IR;Armarouge|IR;Goldeen|IR;Primarina|IR;Manectric|IR;Slowbro|IR;Dhelmise|IR;Thievul|IR;Bastiodon|IR;Toucannon|IR;Silvally|IR;Lurantis ex|UR;Wailord ex|UR;Mega Zeraora ex|UR;Mega Chandelure ex|UR;Rampardos ex|UR;Mega Darkrai ex|UR;Morpeko ex|UR;Mega Excadrill ex|UR;Brave Bangle|UR;Crushing Hammer|UR;Dark Bell|UR;Energy Switch|UR;Gladion's Final Battle|UR;Gwynn|UR;Iron Defender|UR;Misty's Vitality|UR;Rust Syndicate Grunt|UR;Tremendous Bomb|UR;Mega Zeraora ex|SIR;Mega Chandelure ex|SIR;Mega Darkrai ex|SIR;Morpeko ex|SIR;Gladion's Final Battle|SIR;Gwynn|SIR;Mega Darkrai ex|MHR",
    noRev: [4, 8, 16, 27, 31, 38, 45, 48, 55, 65],
    special: {
      12: 'Stamped holo (What\'s Your Favorite? — Best Buy)',
      20: 'Stamped holo (What\'s Your Favorite? — Barnes & Noble, BoxLunch, Hot Topic)',
      28: 'Non-holo (Build & Battle Box)',
      35: 'Non-holo (Build & Battle Box)',
      56: 'Stamped holo (What\'s Your Favorite? — GameStop, EB Games)',
      62: 'Non-holo (Build & Battle Box)',
      70: 'Non-holo (Build & Battle Box)',
      84: 'Non-holo (Build & Battle Box)'
    }
  },
  c30: {
    name: '30th Celebration', slug: '30th-celebration', tab: '30th Celebration', main: 128, packsKey: 'packs 30c',
    reverse: false, allHolo: true,   // every card is foil; no reverse holos in packs
    images: '30th Celebration Images', imageFolder: '30th Celebration Card Images', color: '#eab308',
    // Sharpest picture for each card: t = TCGplayer product, p = Pokécottage file, s = Pokécottage image host.
    imgFiles: ["p001-128-holo.webp.webp", "p002-128-holo.webp.webp", "p003-128-holo.webp.webp", "p004-128-holo.webp.webp", "p005-128-holo.webp.webp", "p006-128-holo.webp.webp", "p007-128-holo.webp.webp", "p008-128-holo.webp.webp", "p009-128-holo.webp.webp", "p010-128-holo.webp.webp", "p011-128-holo.webp.webp", "p012-128-holo.webp.webp", "p013-128-holo.jpg.webp", "p014-128-holo.webp.webp", "p015-128-holo.webp.webp", "p016-128-holo.webp.webp", "p017-128-holo.webp.webp", "p018-128-holo.webp.webp", "p019-128-holo.webp.webp", "p020-128-holo.webp.webp", "t696676", "p022-128-holo.webp.webp", "t712934", "p024-128-holo.webp.webp", "p025-128-holo.webp.webp", "p026-128-holo.webp.webp", "p027-128-holo.webp.webp", "p028-128-holo.webp.webp", "p029-128-holo.webp.webp", "p030-128-holo.webp.webp", "p031-128-holo.webp.webp", "p032-128-holo.webp.webp", "p033-128-holo.webp.webp", "p034-128-holo.webp.webp", "p035-128-holo.webp.webp", "t696680", "t696681", "p038-128-holo.webp.webp", "p039-128-holo.webp.webp", "p040-128-holo.webp.webp", "p041-128-holo.webp.webp", "p042-128-holo.webp.webp", "p043-128-holo.webp.webp", "p044-128-holo.webp.webp", "p045-128-holo.webp.webp", "p046-128-holo.webp.webp", "t696682", "p048-128-holo.webp.webp", "p049-128-holo.webp.webp", "p050-128-holo.webp.webp", "p051-128-holo.webp.webp", "p052-128-holo.webp.webp", "p053-128-holo.webp.webp", "p054-128-holo.webp.webp", "p055-128-holo.webp.webp", "p056-128-holo.webp.webp", "p057-128-holo.jpg.webp", "p058-128-holo.webp.webp", "p059-128-holo.webp.webp", "p060-128-holo.webp.webp", "p061-128-holo.webp.webp", "p062-128-holo.webp.webp", "p063-128-holo.webp.webp", "p064-128-holo.webp.webp", "p065-128-holo.webp.webp", "p066-128-holo.webp.webp", "p067-128-holo.webp.webp", "p068-128-holo.webp.webp", "t696678", "t696834", "t696677", "p072-128-holo.webp.webp", "p073-128-holo.webp.webp", "p074-128-holo.webp.webp", "p075-128-holo.webp.webp", "p076-128-holo.webp.webp", "p077-128-holo.webp.webp", "p078-128-holo.webp.webp", "p079-128-holo.webp.webp", "p080-128-holo.webp.webp", "p081-128-holo.webp.webp", "p082-128-holo.webp.webp", "p083-128-holo.webp.webp", "p084-128-holo.webp.webp", "p085-128-holo.webp.webp", "p086-128-holo.webp.webp", "p087-128-holo.webp.webp", "t716484", "t714359", "p090-128-holo.webp.webp", "t696679", "t696835", "p093-128-holo.webp.webp", "p094-128-holo.webp.webp", "p095-128-holo.webp.webp", "p096-128-holo.webp.webp", "p097-128-holo.webp.webp", "p098-128-holo.webp.webp", "p099-128-holo.webp.webp", "p100-128-holo.webp.webp", "p101-128-holo.webp.webp", "t716495", "p103-128-holo.webp.webp", "p104-128-holo.webp.webp", "p105-128-holo.webp.webp", "p106-128-holo.webp.webp", "p107-128-holo.webp.webp", "p108-128-holo.webp.webp", "p109-128-holo.webp.webp", "p110-128-holo.webp.webp", "p111-128-holo.webp.webp", "p112-128-holo.webp.webp", "p113-128-holo.webp.webp", "p114-128-holo.webp.webp", "p115-128-holo.webp.webp", "p116-128-holo.webp.webp", "p117-128-holo.jpg.webp", "p118-128-holo.jpg.webp", "p119-128-holo.webp.webp", "p120-128-holo.webp.webp", "p121-128-holo.webp.webp", "p122-128-holo.webp.webp", "p123-128-holo.webp.webp", "p124-128-holo.webp.webp", "p125-128-holo.webp.webp", "p126-128-holo.webp.webp", "p127-128-holo.webp.webp", "p128-128-holo.webp.webp", "p129-128-holo.webp.webp", "p130-128-holo.webp.webp", "t696683", "p132-128-holo.webp.webp", "p133-128-holo.webp.webp", "p134-128-holo.webp.webp", "p135-128-holo.webp.webp", "t696684", "p137-128-holo.webp.webp", "t696685", "t714360", "p140-128-holo.webp.webp", "p141-128-holo.webp.webp", "p142-128-holo.webp.webp", "p143-128-holo.webp.webp", "p144-128-holo.webp.webp", "t696686", "p146-128-holo.webp.webp", "p147-128-holo.webp.webp", "p148-128-holo.webp.webp", "p149-128-holo.webp.webp", "p150-128-holo.webp.webp", "p151-128-holo.webp.webp", "p152-128-holo.webp.webp", "p153-128-holo.webp.webp", "p154-128-holo.webp.webp", "p155-128-holo.webp.webp", "p156-128-holo.png.webp", "t696687", "t696688", "pr-rgb-holo.webp.webp", "pg-rgb-holo.webp.webp", "pb-rgb-holo.webp.webp", "pclassic-01-holo.webp.webp", "pclassic-02-holo.webp.webp", "pclassic-03-holo.webp.webp", "t716195", "pclassic-05-holo.webp.webp", "pclassic-06-holo.webp.webp", "pclassic-07-holo.webp.webp", "pclassic-08-holo.webp.webp", "pclassic-09-holo.webp.webp", "pclassic-10-holo.webp.webp", "pclassic-11-holo.webp.webp", "pclassic-12-holo.webp.webp", "pclassic-13-holo.webp.webp", "pclassic-14-holo.webp.webp", "pclassic-15-holo.webp.webp", "pclassic-16-holo.webp.webp", "pclassic-17-holo-cresselia-v2.webp.webp", "pclassic-18-holo.jpg.webp", "pclassic-19-holo.webp.webp", "pclassic-20-holo.webp.webp", "pclassic-21-holo.webp.webp", "pclassic-22-holo.webp.webp", "pclassic-23-holo.webp.webp", "pclassic-24-holo.webp.webp", "pclassic-25-holo.webp.webp", "pclassic-26-holo.webp.webp", "pclassic-27-holo.webp.webp", "pclassic-28-holo.webp.webp", "pclassic-29-holo.webp.webp", "pclassic-30-holo.webp.webp", "s682a3307f6bd950e4b98cbb9/fa7d420d-8558-496a-ab9e-a1d808973fe8/basic+grass+30+celebration.webp", "s682a3307f6bd950e4b98cbb9/7fdf551c-80bf-4aed-8bb0-9097b574b552/30th+celebration+fire.webp", "s682a3307f6bd950e4b98cbb9/e22378b6-1ec5-4d6c-8937-d3718a41ebae/water+30th+celebration.webp", "s682a3307f6bd950e4b98cbb9/632cd61c-3bf8-4fac-8802-8235fe6ab4c0/30th+electricty.webp", "s682a3307f6bd950e4b98cbb9/f95b4540-acce-436e-8fea-53faa731ae07/30th+psychic.webp", "s682a3307f6bd950e4b98cbb9/70ac9a79-6487-4466-914d-c4bf62de9a9f/30th+fighting.webp", "s682a3307f6bd950e4b98cbb9/63306109-6abd-43fe-8b3b-24445a8e324b/darkness+30th.webp", "s682a3307f6bd950e4b98cbb9/193aae09-4545-4671-86a4-9be37604e72c/30th+celebration.webp"],
    imgSource: n => {
      const f = SETS.c30.imgFiles[n - 1], hosts = {
        t: 'https://tcgplayer-cdn.tcgplayer.com/product/{}_in_1000x1000.jpg',
        p: 'https://pokecottagecdn.com/mastersets/images/card-library-display/en/30th-celebration/{}',
        s: 'https://images.squarespace-cdn.com/content/{}' };
      return hosts[f[0]].replace('{}', f.slice(1));
    },
    raw: "Exeggcute|C;Alolan Exeggutor|C;Volbeat|C;Illumise|C;Tropius|C;Cherubi|C;Cherrim|C;Vivillon|C;Vulpix|C;Ninetales|C;Moltres|C;Ho-Oh|R;Victini|C;Reshiram|R;Fuecoco ex|DR;Slowpoke|C;Lapras|C;Articuno|C;Kyogre|R;Palkia|R;Greninja ex|DR;Wishiwashi|C;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu|PR;Pikachu ex|DR;Pikachu ex|DR;Zapdos|C;Zekrom|R;Zeraora|C;Toxel|C;Toxtricity|C;Toxtricity|C;Morpeko|C;Miraidon|R;Mewtwo|R;Mewtwo ex|DR;Mew|R;Mew ex|DR;Marill|C;Azumarill|C;Espeon|C;Espeon ex|DR;Sylveon ex|DR;Unown|C;Drifloon|C;Cresselia|C;Chandelure|C;Xerneas|R;Comfey|C;Cosmog|C;Cosmoem|C;Lunala|R;Gimmighoul|C;Groudon|R;Lucario|C;Seismitoad|C;Lycanroc|C;Koraidon|R;Nidoran F|C;Nidorina|C;Alolan Meowth|C;Gengar ex|DR;Umbreon|C;Umbreon ex|DR;Murkrow|C;Scraggy|C;Zorua|C;Zoroark|C;Deino|C;Zweilous|C;Hydreigon|C;Yveltal|R;Galarian Meowth|C;Jirachi ex|DR;Dialga|R;Ferrothorn|C;Solgaleo|R;Zacian|R;Zamazenta|R;Gholdengo|C;Salamence ex|DR;Jangmo-o|C;Hakamo-o|C;Kommo-o|C;Meowth|C;Kangaskhan|C;Ditto|C;Eevee|C;Eevee|C;Eevee|C;Snorlax|C;Igglybuff|C;Lugia|R;Hisuian Zorua|C;Hisuian Zoroark|C;Minior|C;Maushold|C;Poké Pad|C;Switch|C;Ultra Ball|C;Alolan Exeggutor|IR;Moltres|IR;Lapras|IR;Articuno|IR;Zapdos|IR;Toxtricity|IR;Morpeko|IR;Drifloon|IR;Chandelure|IR;Lycanroc|IR;Alolan Meowth|IR;Scraggy|IR;Galarian Meowth|IR;Gholdengo|IR;Kommo-o|IR;Meowth|IR;Hisuian Zorua|IR;Maushold|IR;Fuecoco ex|SIR;Greninja ex|SIR;Pikachu ex|SIR;Pikachu ex|SIR;Mewtwo ex|SIR;Mew ex|SIR;Sylveon ex|SIR;Gengar ex|SIR;Jirachi ex|SIR;Salamence ex|SIR;Mewtwo ex|FUR;Mew ex|FUR;Mew (Red)|RGB;Mew (Green)|RGB;Mew (Blue)|RGB;Pikachu|CC;Charizard|CC;Misty|CC;Erika's Jigglypuff|CC;Sneasel|CC;Shining Celebi|CC;Lugia|CC;Delcatty|CC;Dark Tyranitar|CC;Scizor ex|CC;Metagross δ|CC;Palkia LV.X|CC;Uxie|CC;Crobat G|CC;Gengar|CC;Darkrai & Cresselia LEGEND (Top)|CC;Darkrai & Cresselia LEGEND (Bottom)|CC;N|CC;Rayquaza EX|CC;Genesect EX|CC;M Gardevoir EX|CC;Greninja BREAK|CC;Solgaleo GX|CC;Buzzwole GX|CC;Pikachu & Zekrom GX|CC;Zacian V|CC;Raikou|CC;Mew VMAX|CC;Arceus VSTAR|CC;Magikarp|CC;Basic Grass Energy|E;Basic Fire Energy|E;Basic Water Energy|E;Basic Lightning Energy|E;Basic Psychic Energy|E;Basic Fighting Energy|E;Basic Darkness Energy|E;Basic Metal Energy|E",
    noRev: [],
    special: {
      63: 'Stamped holo (What\'s Your Favorite?)'
    }
  },
  hob: {
    name: 'Hobbit Book Covers', slug: 'hobbit-book-covers', tab: 'Hobbit Book Covers', main: 10, packsKey: 'packs hob',
    // Magic: The Gathering | The Hobbit book cover cards 239-248 (non-foil and foil) and their surge foils 275-284.
    stdName: 'Non-foil', revName: 'Foil', sfName: 'Surge foil',
    images: 'Hobbit Book Covers Images', imageFolder: 'Hobbit Book Covers Card Images', color: '#d6a35c',
    pids: [709068, 707279, 707049, 707046, 693040, 707037, 709008, 707069, 693046, 707060, 709470, 707280, 707050, 707047, 693041, 707038, 709009, 707070, 693047, 707062],   // TCGplayer product IDs, for the card pictures
    // Pictures from Scryfall (TCGplayer's picture for #239 shows a token instead of the card).
    scryfall: ["4/a/4a4ca473-3000-4e98-9881-03372c4f79a5.png", "8/a/8acfaac6-5a63-4fd6-999b-562e989e2ce1.png", "0/c/0c13e282-bbfb-4601-94ff-803874634371.png", "e/f/efc66a6b-8ac7-4cb7-82f1-710fb0e86f82.png", "2/4/2401d2a5-f65b-4a13-906c-999990589a1e.png", "a/4/a4adb258-381e-4e64-9f93-9fcf943be360.png", "1/8/189a7d55-c3ec-4402-a3b3-72817f533e87.png", "a/4/a416ca91-e646-40b4-824c-24aed6b9c683.png", "6/c/6c6193e8-453b-49dd-ad65-ee6e363bff93.png", "d/9/d9919a30-d60e-438e-b132-22e56b3cdf68.png", "4/2/42a1986c-9585-4544-b5a7-bee4be5c4506.png", "b/0/b0f29cce-324d-4229-8e29-692594b2e3c7.png", "1/2/12d441b7-9349-47a1-b61e-9d563bc085b5.png", "0/d/0db45ef8-5bc5-4914-9918-dae4ebf48153.png", "0/e/0e29ba51-763c-48ec-95ec-9d6916f4db44.png", "f/7/f7c75c32-a24f-46e5-9128-2df9a2ec11f9.png", "5/0/5091e2bd-247d-4a1d-adf4-6e66324ee20b.png", "4/9/49539856-989e-4f95-8e67-9cff4408cd87.png", "9/a/9a0d62ce-8fd3-4465-b3aa-5d5052df30dc.png", "e/d/edff761b-2c2a-414f-b0a3-25c3fdbcb0bc.png"],
    imgSource: n => 'https://cards.scryfall.io/png/front/' + SETS.hob.scryfall[n - 1],
    raw: "Gleaming Splendor|BC;The Lord of the Eagles|BC;Gollum, Riddle Master|BC;Gandalf, Goblins\' Bane|BC;Thorin, Mountain-king|BC;Bard, King of Dale|BC;Smaug, Wicked Worm|BC;Thranduil, the Elvenking|BC;The Arkenstone|BC;The Lonely Mountain|BC;Gleaming Splendor|SF;The Lord of the Eagles|SF;Gollum, Riddle Master|SF;Gandalf, Goblins\' Bane|SF;Thorin, Mountain-king|SF;Bard, King of Dale|SF;Smaug, Wicked Worm|SF;Thranduil, the Elvenking|SF;The Arkenstone|SF;The Lonely Mountain|SF",
    noRev: [],
    special: {}
  }
};

const SET_ORDER = ['dr', 'c30', 'hob', 'pb']; // tab order in the sheet
const META_TAB = 'Meta';
const LOG_TAB = 'Log';
const HEADER = ['Key', '#', 'Card', 'Rarity', 'Version', 'Have', 'Extras', 'Wishlist', 'Updated', 'Traded', 'Bought'];
const LOG_HEADER = ['Time', 'Key', '#', 'Card', 'Version', 'Change', 'Set'];
const COL = { key: 1, n: 2, card: 3, rarity: 4, version: 5, have: 6, extra: 7, want: 8, updated: 9, traded: 10, bought: 11 };
const RARITY = { C: 'Common', U: 'Uncommon', R: 'Rare', DR: 'Double Rare', IR: 'Illustration Rare', UR: 'Ultra Rare', SIR: 'Special Illustration Rare', MHR: 'Mega Hyper Rare (gold)',
                 PR: 'Pikachu Rare', CC: 'Classic Collection', FUR: 'Futuristic Rare', RGB: 'RGB Rare', E: 'Basic Energy',
                 BC: 'Book Cover', SF: 'Book Cover (Surge Foil)', BSP: 'Black Star Promo' };

/** A set's card tab or images tab, under its current name or the name it had before. */
function tabOf_(set, kind) {
  const ss = SpreadsheetApp.getActive();
  const name = kind === 'images' ? set.images : set.tab, old = kind === 'images' ? set.oldImages : set.oldTab;
  return (name && ss.getSheetByName(name)) || (old && ss.getSheetByName(old)) || null;
}

/** The set a request is for. Requests without one are Delta Reign (older versions of the app). */
function set_(id) {
  id = String(id || 'dr');
  if (!SETS[id]) throw new Error('Unknown set: ' + id);
  return Object.assign({ id: id }, SETS[id]);
}

/** Every version of a set, in binder order: each card, its reverse holo, then special prints. Key: "12", "12r", "21s". */
function items_(set) {
  const cards = set.raw.split(';').map((s, i) => { const p = s.split('|'); return { n: i + 1, name: p[0], r: p[1] }; });
  const out = [];
  cards.forEach(c => {
    const regular = c.r === 'SF' && set.sfName ? set.sfName : set.stdName ? set.stdName : (!set.allHolo && (c.r === 'C' || c.r === 'U')) ? 'Regular' : 'Holo';
    out.push({ k: String(c.n), n: c.n, name: c.name, r: c.r, version: regular });
    if (set.reverse !== false && c.n <= set.main && set.noRev.indexOf(c.n) < 0) out.push({ k: c.n + 'r', n: c.n, name: c.name, r: c.r, version: set.revName || 'Reverse holo' });
  });
  Object.keys(set.special).forEach(n => {
    const c = cards[Number(n) - 1];
    out.push({ k: n + 's', n: c.n, name: c.name, r: c.r, version: set.special[n] });
  });
  promos_(set).forEach(p => out.push({ k: p.k, n: p.label, name: p.name, r: 'BSP', version: (p.promo.label || 'Promo') + ' (' + p.promo.src + ')' }));
  return out;
}

/** A set's Black Star Promos. Card numbers from 901 up (the app uses the same), Key "p111", label "MEP 111". */
function promos_(set) {
  const pr = set.promos;
  return pr ? pr.list.map((p, i) => ({ k: 'p' + p.id, n: 901 + i, name: p.name, label: pr.code + ' ' + (p.num || p.id), promo: p })) : [];
}

/** Adds rows (at the bottom) for any versions the tab doesn't have yet, such as promos. Existing rows aren't touched. */
function addMissingRows_(set, sh) {
  const have = rowIndex_(sh);
  const rows = items_(set).filter(it => !have[it.k]).map(it => [it.k, it.n, it.name, RARITY[it.r], it.version, false, 0, false, '', 0, 0]);
  if (!rows.length) return 0;
  const at = sh.getLastRow() + 1;
  sh.getRange(at, COL.key, rows.length, 1).setNumberFormat('@');
  sh.getRange(at, 1, rows.length, HEADER.length).setValues(rows);
  return rows.length;
}

/** Run by hand (safe to run again): adds a tab for every set that doesn't have one, and any new rows (promos) to tabs that do. */
function setup() {
  logSheet_(); metaSheet_();
  const done = [];
  Object.keys(SETS).forEach(id => {
    const set = set_(id);
    const sh = tabOf_(set, 'cards');
    if (sh && String(sh.getRange(1, 1).getValue()) === 'Key') {
      const added = addMissingRows_(set, sh);
      done.push(set.name + (added ? ': added ' + added + ' new row' + (added === 1 ? '' : 's') : ': already set up'));
      return;
    }
    buildTab_(set);
    done.push(set.name + ': tab "' + set.tab + '" created');
  });
  done.push(tidyTabs_());
  const msg = done.join(' · ');
  Logger.log(msg);
  try { SpreadsheetApp.getActive().toast(msg, 'MaslinDex setup', 15); } catch (e) {}
}

/**
 * Tidies the tabs (run as part of setup): gives old tab names the new ones, puts each set's tab first
 * in set order, then the Log, then the script-only tabs (Images, Meta), which are hidden. Hidden tabs
 * still work; right-click any tab → View hidden sheets to see them. Nothing is ever deleted.
 */
function tidyTabs_() {
  const ss = SpreadsheetApp.getActive();
  const known = [], visible = [], hidden = [];
  SET_ORDER.forEach(id => {
    const set = set_(id);
    const cards = tabOf_(set, 'cards');
    if (cards) { if (cards.getName() !== set.tab) cards.setName(set.tab); if (set.color) cards.setTabColor(set.color); visible.push(cards); }
    const img = set.images ? tabOf_(set, 'images') : null;
    if (img) { if (img.getName() !== set.images) img.setName(set.images); img.setTabColor('#9ca3af'); hidden.push(img); }
  });
  const log = ss.getSheetByName(LOG_TAB); if (log) { log.setTabColor('#f59e0b'); visible.push(log); }
  const meta = ss.getSheetByName(META_TAB); if (meta) { meta.setTabColor('#9ca3af'); hidden.push(meta); }
  // Moving a tab means making it the active tab, and Sheets shows a hidden tab when it becomes active.
  // So: move only tabs that are out of place, go back to the first set's tab, apply all that, and only then hide.
  const order = visible.concat(hidden);
  order.forEach((sh, i) => {
    known.push(sh.getName());
    if (sh.getIndex() === i + 1) return; // already in place
    if (sh.isSheetHidden()) sh.showSheet();
    ss.setActiveSheet(sh);
    ss.moveActiveSheet(i + 1);
  });
  if (visible.length) ss.setActiveSheet(visible[0]);
  SpreadsheetApp.flush();
  hidden.forEach(sh => { if (!sh.isSheetHidden()) sh.hideSheet(); });
  SpreadsheetApp.flush();
  const other = ss.getSheets().map(sh => sh.getName()).filter(n => known.indexOf(n) < 0);
  return 'Tabs tidied' + (other.length ? '. Not used by MaslinDex (left alone, safe to delete if you don\'t need them): ' + other.join(', ') : '');
}

/** Builds (or rebuilds) one set's tab, keeping any boxes already ticked there. */
function buildTab_(set) {
  const ss = SpreadsheetApp.getActive();
  const cards = tabOf_(set, 'cards') || ss.insertSheet(set.tab);
  const keep = {};
  const last = cards.getLastRow();
  if (last > 1) {
    const head = cards.getRange(1, 1, 1, cards.getLastColumn()).getValues()[0].map(String);
    const vals = cards.getRange(2, 1, last - 1, head.length).getValues();
    const iKey = head.indexOf('Key');
    let iHave = head.indexOf('Have'), iEx = head.indexOf('Extras'), iWant = head.indexOf('Wishlist'), iUpd = head.indexOf('Updated'), iTr = head.indexOf('Traded'), iBo = head.indexOf('Bought');
    // The save code writes Traded and Bought to columns J and K even before their headers exist.
    if (iTr < 0 && iKey === 0 && head.length >= COL.traded && !head[COL.traded - 1]) iTr = COL.traded - 1;
    if (iBo < 0 && iKey === 0 && head.length >= COL.bought && !head[COL.bought - 1]) iBo = COL.bought - 1;
    if (iKey >= 0) vals.forEach(r => {
      const k = String(r[iKey]);
      if (k) keep[k] = [truthy_(r[iHave]), Number(r[iEx]) || 0, truthy_(r[iWant]), iUpd >= 0 ? r[iUpd] : '', iTr >= 0 ? (Number(r[iTr]) || 0) : 0, iBo >= 0 ? (Number(r[iBo]) || 0) : 0];
    });
  }
  const rows = items_(set).map(it => {
    const k = keep[it.k] || [false, 0, false, '', 0, 0];
    return [it.k, it.n, it.name, RARITY[it.r], it.version, k[0], k[1], k[2], k[3], k[4], k[5]];
  });
  cards.clear();
  cards.getRange(1, 1, 1, HEADER.length).setValues([HEADER]).setFontWeight('bold').setBackground('#f3f3f3');
  cards.getRange(2, COL.key, rows.length, 1).setNumberFormat('@');
  cards.getRange(2, 1, rows.length, HEADER.length).setValues(rows);
  cards.getRange(2, COL.have, rows.length, 1).insertCheckboxes();
  cards.getRange(2, COL.want, rows.length, 1).insertCheckboxes();
  cards.setFrozenRows(1);
  if (cards.getMaxRows() > rows.length + 1) cards.deleteRows(rows.length + 2, cards.getMaxRows() - rows.length - 1);
  cards.autoResizeColumns(1, HEADER.length);
}

/** GET (?set=pb) → that set's collection as JSON. No set = Delta Reign. */
function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.history) return json_(readHistory_(set_(p.set))); // the app asks for this only for the new-cards-per-pack graph
    return json_(readState_(set_(p.set)));
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

/**
 * POST (body is JSON text): {set, op:"batch", ops:[...], key} where each op is one of
 *   {op:"card", k, have, extra, want, traded, bought}   one version changed (k like "12", "12r", "21s")
 *   {op:"packs", packs}                                   packs-opened counter
 *   {op:"replace", have:{}, extra:{}, want:{}, traded:{}, bought:{}, packs}   whole collection (import / reset / first upload)
 * No set = Delta Reign. Every change is also written to the Log tab. Returns that set's state after the change.
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    // Family password: when the FAMILY_PASSWORD script property is set, every change must carry it.
    const pw = PropertiesService.getScriptProperties().getProperty('FAMILY_PASSWORD');
    if (pw && String(body.key || '') !== pw) {
      return json_({ ok: false, locked: true, error: 'Family password needed to make changes.' });
    }
    delete body.key;
    const set = set_(body.set);
    const sheet = cardsSheet_(set);
    apply_(body.op === 'batch' ? body : { op: 'batch', ops: [body] }, set, sheet, rowIndex_(sheet));
    SpreadsheetApp.flush();
    return json_(readState_(set));
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function apply_(body, set, sheet, index, log) {
  const now = new Date();
  if (body.op === 'batch') {
    const rows = [];
    (body.ops || []).forEach(op => apply_(op, set, sheet, index, rows));
    if (rows.length) { const lg = logSheet_(); lg.getRange(lg.getLastRow() + 1, 1, rows.length, LOG_HEADER.length).setValues(rows); }
    return;
  }
  log = log || [];

  if (body.op === 'card') {
    const k = String(body.k != null ? body.k : body.n);
    const row = index[k];
    if (!row) throw new Error('Unknown card: ' + k + ' in ' + set.name + ' (run setup?)');
    const old = sheet.getRange(row, 1, 1, HEADER.length).getValues()[0];
    const nu = { have: !!body.have, extra: Math.max(0, Number(body.extra) || 0), want: !!body.want, traded: Math.max(0, Number(body.traded) || 0), bought: Math.max(0, Number(body.bought) || 0) };
    sheet.getRange(row, COL.have, 1, 6).setValues([[nu.have, nu.extra, nu.want, now, nu.traded, nu.bought]]);
    const change = describe_(old, nu);
    if (change) log.push([now, k, old[COL.n - 1], old[COL.card - 1], old[COL.version - 1], change, set.id]);
    return;
  }

  if (body.op === 'packs') {
    const was = getPacks_(set), v = Math.max(0, Number(body.packs) || 0);
    setPacks_(set, v);
    if (was !== v) log.push([now, '', '', '', '', 'Packs opened ' + was + ' → ' + v, set.id]);
    return;
  }

  if (body.op === 'replace') {
    const have = body.have || {}, extra = body.extra || {}, want = body.want || {}, traded = body.traded || {}, bought = body.bought || {};
    const keys = sheet.getRange(2, COL.key, sheet.getLastRow() - 1, 1).getValues();
    const rows = keys.map(r => { const k = String(r[0]); return [!!have[k], Math.max(0, Number(extra[k]) || 0), !!want[k], now, Math.max(0, Number(traded[k]) || 0), Math.max(0, Number(bought[k]) || 0)]; });
    sheet.getRange(2, COL.have, rows.length, 6).setValues(rows);
    setPacks_(set, Math.max(0, Number(body.packs) || 0));
    log.push([now, '', '', '', '', 'Whole collection replaced (backup import, reset or first upload)', set.id]);
    return;
  }

  throw new Error('Unknown op: ' + body.op);
}

function readState_(set) {
  const sheet = cardsSheet_(set);
  const n = sheet.getLastRow() - 1;
  const have = {}, extra = {}, want = {}, traded = {}, bought = {};
  let latest = 0;
  if (n > 0) {
    sheet.getRange(2, 1, n, HEADER.length).getValues().forEach(r => {
      const k = String(r[COL.key - 1]);
      if (!k) return;
      if (truthy_(r[COL.have - 1])) have[k] = true;
      if (Number(r[COL.extra - 1]) > 0) extra[k] = Number(r[COL.extra - 1]);
      if (truthy_(r[COL.want - 1])) want[k] = true;
      if (Number(r[COL.traded - 1]) > 0) traded[k] = Number(r[COL.traded - 1]);
      if (Number(r[COL.bought - 1]) > 0) bought[k] = Number(r[COL.bought - 1]);
      const u = r[COL.updated - 1];
      if (u instanceof Date && u.getTime() > latest) latest = u.getTime();
    });
  }
  // "set" tells the app which tab this came from, so a set can't ever be saved into another set's tab.
  return { ok: true, set: set.id, have, extra, want, traded, bought, packs: getPacks_(set), images: readImages_(set), log: readLog_(set, 30), updated: latest ? new Date(latest).toISOString() : null };
}

/** Plain-words summary of what changed on one card row, or '' if nothing did. */
function describe_(old, nu) {
  const was = { have: truthy_(old[COL.have - 1]), extra: Number(old[COL.extra - 1]) || 0, want: truthy_(old[COL.want - 1]), traded: Number(old[COL.traded - 1]) || 0, bought: Number(old[COL.bought - 1]) || 0 };
  const out = [];
  if (was.have !== nu.have) out.push(nu.have ? 'Caught!' : 'Back to Need');
  if (was.extra !== nu.extra) out.push('Spares ' + was.extra + ' → ' + nu.extra);
  if (was.traded !== nu.traded) out.push('Traded away ' + was.traded + ' → ' + nu.traded);
  if (was.bought !== nu.bought) out.push('Bought ' + was.bought + ' → ' + nu.bought);
  if (was.want !== nu.want) out.push(nu.want ? 'Added to wishlist' : 'Removed from wishlist');
  return out.join('; ');
}
function logSheet_() {
  const ss = SpreadsheetApp.getActive();
  let log = ss.getSheetByName(LOG_TAB);
  if (!log) {
    log = ss.insertSheet(LOG_TAB);
    log.getRange(1, 1, 1, LOG_HEADER.length).setValues([LOG_HEADER]).setFontWeight('bold').setBackground('#f3f3f3');
    log.setFrozenRows(1);
    log.getRange('A:A').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
    log.getRange('B:B').setNumberFormat('@');
    log.setColumnWidth(4, 180); log.setColumnWidth(6, 320);
  } else if (String(log.getRange(1, 7).getValue()) !== 'Set') {
    log.getRange(1, 7).setValue('Set').setFontWeight('bold').setBackground('#f3f3f3'); // older log: rows without a set are Delta Reign
  }
  return log;
}
/** Every logged change for one set, oldest first, as [time, key, change]. Used for the new-cards-per-pack graph. */
function readHistory_(set) {
  const log = SpreadsheetApp.getActive().getSheetByName(LOG_TAB);
  const history = [];
  if (log && log.getLastRow() >= 2) {
    log.getRange(2, 1, log.getLastRow() - 1, LOG_HEADER.length).getValues().forEach(r => {
      if ((String(r[6] || '') || 'dr') !== set.id) return;
      const change = String(r[5] || '');
      if (!r[1] && !/replaced/.test(change)) return; // pack-counter rows aren't needed
      history.push([r[0] instanceof Date ? r[0].toISOString() : String(r[0]), String(r[1]), change]);
    });
  }
  return { ok: true, set: set.id, history: history };
}

/** The set's last n changes, newest first. */
function readLog_(set, n) {
  const log = SpreadsheetApp.getActive().getSheetByName(LOG_TAB);
  if (!log || log.getLastRow() < 2) return [];
  const scan = Math.min(log.getLastRow() - 1, 3000);
  const rows = log.getRange(log.getLastRow() - scan + 1, 1, scan, LOG_HEADER.length).getValues().reverse();
  const out = [];
  for (let i = 0; i < rows.length && out.length < n; i++) {
    const r = rows[i];
    if ((String(r[6] || '') || 'dr') !== set.id) continue;
    out.push({ t: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), k: String(r[1]), change: String(r[5]) });
  }
  return out;
}

/**
 * Run by hand: copies every set's card pictures into a Drive folder next to this sheet (one folder per set)
 * and lists their file IDs on that set's Images tab. Skips cards already saved, so if it stops early
 * (Apps Script has a 6-minute limit) or some fail, just run it again.
 */
function importImages() {
  const start = Date.now();
  const ss = SpreadsheetApp.getActive();
  const msgs = [];
  Object.keys(SETS).forEach(id => {
    const set = set_(id);
    if (!set.images) return;
    if (Date.now() - start > 5 * 60 * 1000) { msgs.push(set.name + ': not started, run again'); return; }
    const folder = imageFolder_(ss, set.imageFolder);
    let tab = tabOf_(set, 'images');
    if (!tab) {
      tab = ss.insertSheet(set.images);
      const names = set.raw.split(';').map(s => s.split('|')[0]);
      const rows = names.map((name, i) => [i + 1, name, '', '', '']);
      tab.getRange(1, 1, 1, 5).setValues([['#', 'Card', 'File ID', 'Image link', 'Status']]).setFontWeight('bold').setBackground('#f3f3f3');
      tab.getRange(2, 1, rows.length, 5).setValues(rows);
      tab.setFrozenRows(1);
    }
    // Promo pictures: rows numbered 901 and up, added to the Images tab if they aren't there yet.
    const known = {}; tab.getRange(2, 1, Math.max(1, tab.getLastRow() - 1), 1).getValues().forEach(r => { known[String(r[0])] = true; });
    const extra = promos_(set).filter(p => !known[String(p.n)]).map(p => [p.n, p.label + ' ' + p.name + (p.promo.label ? ' (' + p.promo.label + ')' : ''), '', '', '']);
    if (extra.length) tab.getRange(tab.getLastRow() + 1, 1, extra.length, 5).setValues(extra);
    const rows = tab.getRange(2, 1, tab.getLastRow() - 1, 5).getValues();
    const todo = rows.map((r, i) => ({ n: Number(r[0]), row: i + 2, id: r[2] })).filter(x => x.n && !x.id);
    let saved = 0, failed = 0;
    for (let i = 0; i < todo.length; i += 10) {
      if (Date.now() - start > 5 * 60 * 1000) break; // stop before the 6-minute limit; run again to finish
      const batch = todo.slice(i, i + 10);
      const src = n => n > 900 ? 'https://tcgplayer-cdn.tcgplayer.com/product/' + promos_(set)[n - 901].promo.pid + '_in_1000x1000.jpg' : set.imgSource(n);
      const responses = UrlFetchApp.fetchAll(batch.map(x => ({ url: src(x.n), muteHttpExceptions: true, followRedirects: true })));
      responses.forEach((res, j) => {
        const x = batch[j];
        if (res.getResponseCode() === 200 && res.getBlob().getBytes().length > 1000) {
          const type = String(res.getHeaders()['Content-Type'] || res.getHeaders()['content-type'] || 'image/webp');
        const ext = /jpe?g/.test(type) ? '.jpg' : /png/.test(type) ? '.png' : '.webp';
        const file = folder.createFile(res.getBlob().setName(('00' + x.n).slice(-3) + ext));
          try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
          const fid = file.getId();
          tab.getRange(x.row, 3, 1, 3).setValues([[fid, 'https://lh3.googleusercontent.com/d/' + fid + '=w800', 'Saved']]);
          saved++;
        } else {
          tab.getRange(x.row, 5).setValue('Failed (' + res.getResponseCode() + ') — run again');
          failed++;
        }
      });
      SpreadsheetApp.flush();
    }
    const left = tab.getRange(2, 3, tab.getLastRow() - 1, 1).getValues().filter(r => !r[0]).length;
    msgs.push(set.name + ': saved ' + saved + (failed ? ', ' + failed + ' failed' : '') + (left ? ', ' + left + ' still to do (run again)' : ', all in Drive'));
  });
  tidyTabs_(); // a new Images tab joins the others: hidden, at the end
  const msg = msgs.join(' · ');
  Logger.log(msg);
  try { ss.toast(msg, 'Card images', 15); } catch (e) {}
}

function imageFolder_(ss, name) {
  const parent = DriveApp.getFileById(ss.getId()).getParents();
  const where = parent.hasNext() ? parent.next() : DriveApp.getRootFolder();
  const found = where.getFoldersByName(name);
  const folder = found.hasNext() ? found.next() : where.createFolder(name);
  try { folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  return folder;
}

function readImages_(set) {
  const out = {};
  if (!set.images) return out;
  const tab = tabOf_(set, 'images');
  if (!tab || tab.getLastRow() < 2) return out;
  tab.getRange(2, 1, tab.getLastRow() - 1, 3).getValues().forEach(r => { if (r[0] && r[2]) out[String(r[0])] = String(r[2]); });
  return out;
}

function cardsSheet_(set) {
  const sheet = tabOf_(set, 'cards');
  if (!sheet || String(sheet.getRange(1, 1).getValue()) !== 'Key') throw new Error('The ' + set.name + ' tab needs setup: run the setup function in Apps Script.');
  return sheet;
}
function rowIndex_(sheet) {
  const idx = {};
  sheet.getRange(2, COL.key, Math.max(1, sheet.getLastRow() - 1), 1).getValues().forEach((r, i) => { if (r[0] !== '') idx[String(r[0])] = i + 2; });
  return idx;
}
function truthy_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
function metaSheet_() {
  const ss = SpreadsheetApp.getActive();
  let meta = ss.getSheetByName(META_TAB);
  if (!meta) {
    meta = ss.insertSheet(META_TAB);
    meta.getRange('A1:B2').setValues([['Key', 'Value'], ['packs', 0]]);
    meta.getRange('A1:B1').setFontWeight('bold').setBackground('#f3f3f3');
  }
  return meta;
}
// Packs-opened counters live on the Meta tab, one row per set ("packs" is Delta Reign's, in B2).
function packsRow_(set, create) {
  const meta = metaSheet_();
  const keys = meta.getRange(1, 1, Math.max(1, meta.getLastRow()), 1).getValues().map(r => String(r[0]));
  let i = keys.indexOf(set.packsKey);
  if (i < 0) { if (!create) return 0; i = keys.length; meta.getRange(i + 1, 1, 1, 2).setValues([[set.packsKey, 0]]); }
  return i + 1;
}
function getPacks_(set) { const row = packsRow_(set, false); return row ? Number(metaSheet_().getRange(row, 2).getValue()) || 0 : 0; }
function setPacks_(set, v) { metaSheet_().getRange(packsRow_(set, true), 2).setValue(v); }
function json_(obj) {
  if (obj && typeof obj === 'object') obj.script = SCRIPT_VERSION; // the app shows this, so you can see which version is deployed
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/************************************************************************
 * WEEKLY BACKUP (same idea as Maslinflix)
 *
 * backupWeekly() saves dated files into a "MaslinDex Backups" folder next to this sheet:
 *   1. a full copy of this Google Sheet (every tab, every set), and
 *   2. one .json backup per set in the app's own format, so a set can be restored from the app
 *      (Stats → Backup → Import, with that set open).
 * It keeps the newest 8 of each kind and moves older ones to the Drive trash.
 *
 * ONE-TIME SETUP: pick installWeeklyBackup in the function list and click Run.
 * (Already done? Then there's nothing to do; the timer keeps running with this new code.)
 ************************************************************************/
const BACKUP_FOLDER = 'MaslinDex Backups';
const BACKUP_KEEP = 8;

function installWeeklyBackup() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'backupWeekly')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('backupWeekly').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(3).create();
  backupWeekly();
  const msg = 'Weekly backup is on (Sundays around 3 AM). First backup saved to the "' + BACKUP_FOLDER + '" folder.';
  Logger.log(msg);
  try { SpreadsheetApp.getActive().toast(msg, 'MaslinDex backup', 10); } catch (e) {}
}

function backupWeekly() {
  const ss = SpreadsheetApp.getActive();
  const folder = backupFolder_(ss);
  const day = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  // 1. Full copy of the sheet
  DriveApp.getFileById(ss.getId()).makeCopy('Delta Reign Backend — ' + day, folder);
  prune_(folder, 'Delta Reign Backend — ');
  // 2. App-format backup for each set that has a tab (restorable with Import in the app)
  Object.keys(SETS).forEach(id => {
    const set = set_(id);
    let st; try { st = readState_(set); } catch (e) { return; } // set not set up yet
    const data = { app: set.slug, saved: new Date().toISOString(), have: st.have, extra: st.extra, want: st.want,
                   traded: st.traded, bought: st.bought, packs: st.packs };
    folder.createFile(set.slug + '-backup-' + day + '.json', JSON.stringify(data, null, 1), MimeType.PLAIN_TEXT);
    prune_(folder, set.slug + '-backup-');
  });
  Logger.log('Backup saved for ' + day);
}

function backupFolder_(ss) {
  const parent = DriveApp.getFileById(ss.getId()).getParents();
  const where = parent.hasNext() ? parent.next() : DriveApp.getRootFolder();
  const found = where.getFoldersByName(BACKUP_FOLDER);
  return found.hasNext() ? found.next() : where.createFolder(BACKUP_FOLDER);
}

// Keep the newest BACKUP_KEEP files whose names start with prefix; trash the rest.
function prune_(folder, prefix) {
  const files = [];
  const it = folder.getFiles();
  while (it.hasNext()) { const f = it.next(); if (f.getName().indexOf(prefix) === 0) files.push(f); }
  files.sort((a, b) => b.getName().localeCompare(a.getName()));
  files.slice(BACKUP_KEEP).forEach(f => f.setTrashed(true));
}
