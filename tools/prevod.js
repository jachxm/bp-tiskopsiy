// Převede CSV exporty z Excelu (data/zdroj/*.csv) na data/ciselnik.json
const fs = require('fs');
const path = require('path');

const ZDROJ = path.join(__dirname, '..', 'data', 'zdroj');
const VYSTUP = path.join(__dirname, '..', 'data', 'ciselnik.json');
const FIXNI = ['kod', 'nazev', 'vydani', 'vysvetlivkyUrl'];

function parseCsv(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const delim = text.split('\n')[0].includes(';') ? ';' : ',';
  const rows = [];
  let row = [], cell = '', vUvozovkach = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (vUvozovkach) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') vUvozovkach = false;
      else cell += c;
    } else if (c === '"') vUvozovkach = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      rows.push(row); row = [];
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(v => v.trim() !== ''));
}

function nactiTabulku(soubor) {
  const rows = parseCsv(fs.readFileSync(path.join(ZDROJ, soubor), 'utf8'));
  const hlavicka = rows[0].map(h => h.trim());
  const duplicity = hlavicka.filter((h, i) => hlavicka.indexOf(h) !== i);
  if (duplicity.length) {
    console.error(`${soubor}: duplicitní sloupce: ${duplicity.join(', ')}`);
    process.exit(1);
  }
  return rows.slice(1).map(r => {
    const o = {};
    hlavicka.forEach((h, i) => { o[h] = (r[i] ?? '').trim(); });
    return o;
  });
}

const chyby = [];
const varovani = [];

// 1) Pole
const pole = {};
for (const r of nactiTabulku('Pole.csv')) {
  if (pole[r.id]) chyby.push(`Pole: duplicitní id ${r.id}`);
  const p = {
    id: r.id, popisek: r.popisek, typ: r.typ,
    povinne: (r.povinne || '').toLowerCase() === 'ano', prvekXml: r.prvekXml
  };
  if (r.popisekZa) p.popisekZa = r.popisekZa;
  if (r.napoveda) p.napoveda = r.napoveda;
  if (r.minDelka) p.minDelka = Number(r.minDelka);
  if (r.maxDelka) p.maxDelka = Number(r.maxDelka);
  if (r.vzor) p.vzor = r.vzor;
  pole[r.id] = p;
}

// 2) Hodnoty pro pole typu vyber / radio
const hodnoty = {};
for (const r of nactiTabulku('Hodnoty.csv')) {
  if (!pole[r.poleId]) { chyby.push(`Hodnoty: neznámé pole ${r.poleId}`); continue; }
  if (r.kod === '') chyby.push(`Hodnoty: prázdný kód u pole ${r.poleId} (${r.nazev})`);
  (hodnoty[r.poleId] ||= []).push({ kod: r.kod, nazev: r.nazev, poradi: Number(r.poradi) });
}
for (const [id, seznam] of Object.entries(hodnoty)) {
  seznam.sort((a, b) => a.poradi - b.poradi);
  const kody = seznam.map(h => h.kod);
  if (new Set(kody).size !== kody.length) chyby.push(`Hodnoty: opakovaný kód u pole ${id}`);
  pole[id].hodnoty = seznam.map(({ kod, nazev }) => ({ kod, nazev }));
}
for (const p of Object.values(pole)) {
  if ((p.typ === 'vyber' || p.typ === 'radio') && !p.hodnoty) {
    chyby.push(`Pole ${p.id}: typ ${p.typ} nemá žádné hodnoty`);
  }
  if (p.typ !== 'popis' && !p.prvekXml) chyby.push(`Pole ${p.id}: chybí prvekXml`);
  if (p.vzor) { try { new RegExp(p.vzor); } catch (e) { chyby.push(`Pole ${p.id}: neplatný vzor ${p.vzor}`); } }
}

// 3) Tiskopisy (matice tiskopis x pole, v buňce je pořadí pole)
const tiskopisy = {};
const pouzita = new Set();
for (const r of nactiTabulku('Tiskopisy.csv')) {
  const seznam = [];
  for (const [sloupec, hodnota] of Object.entries(r)) {
    if (FIXNI.includes(sloupec) || hodnota === '') continue;
    if (!pole[sloupec]) { chyby.push(`Tiskopisy: sloupec ${sloupec} není v listu Pole`); continue; }
    if (!/^\d+$/.test(hodnota)) { chyby.push(`Tiskopisy: ${r.kod}/${sloupec}: pořadí "${hodnota}" není číslo`); continue; }
    seznam.push({ poleId: sloupec, poradi: Number(hodnota) });
    pouzita.add(sloupec);
  }
  const poradi = seznam.map(s => s.poradi);
  if (new Set(poradi).size !== poradi.length) chyby.push(`Tiskopisy: ${r.kod} má opakované pořadí polí`);
  seznam.sort((a, b) => a.poradi - b.poradi);
  if (!r.nazev) chyby.push(`Tiskopisy: ${r.kod} nemá název`);
  tiskopisy[r.kod] = {
    kod: r.kod, nazev: r.nazev, vydani: r.vydani, vysvetlivkyUrl: r.vysvetlivkyUrl,
    pole: seznam.map(({ poleId }) => ({ poleId }))
  };
}
for (const id of Object.keys(pole)) {
  if (!pouzita.has(id)) varovani.push(`Pole ${id} není použité v žádném tiskopisu`);
}

// 4) Podmínky zobrazení (poleId=hodnota)
for (const r of nactiTabulku('Podminky.csv')) {
  const t = tiskopisy[r.kod];
  const polozka = t && t.pole.find(p => p.poleId === r.poleId);
  if (!polozka) { chyby.push(`Podminky: ${r.kod}/${r.poleId} není v Tiskopisy`); continue; }
  const i = r.zobrazitPokud.indexOf('=');
  if (i < 1) { chyby.push(`Podminky: špatný zápis "${r.zobrazitPokud}"`); continue; }
  const zdroj = r.zobrazitPokud.slice(0, i).trim();
  const hodnota = r.zobrazitPokud.slice(i + 1).trim();
  if (!t.pole.some(p => p.poleId === zdroj)) chyby.push(`Podminky: pole ${zdroj} není v tiskopisu ${r.kod}`);
  else if (!pole[zdroj].hodnoty?.some(h => h.kod === hodnota)) chyby.push(`Podminky: hodnota ${hodnota} není u pole ${zdroj}`);
  polozka.zobrazitPokud = { poleId: zdroj, hodnota };
}

if (varovani.length) console.warn('Upozornění:\n' + varovani.map(c => ' - ' + c).join('\n'));
if (chyby.length) {
  console.error('Chyby:\n' + chyby.map(c => ' - ' + c).join('\n'));
  process.exit(1);
}
fs.writeFileSync(VYSTUP, JSON.stringify({ pole, tiskopisy }, null, 2) + '\n', 'utf8');
console.log(`Hotovo: ${Object.keys(pole).length} polí, ${Object.keys(tiskopisy).length} tiskopisů`);