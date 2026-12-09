# bp-tiskopsiy

Webová aplikace pro vyplňování tiskopisů a odesílání do datové schránky
(praktická část bakalářské práce „Life-cycle vývoje webové aplikace“, VŠE FIS).

## Požadavky
Node.js 20.6 nebo novější.

## Spuštění
1. `npm install`
2. Zkopírovat `server/.env.example` do `server/.env` a vyplnit přihlašovací
   údaje k testovací datové schránce a identifikátor příjemce.
3. `npm start`
4. Otevřít http://localhost:3000

Bez souboru `.env` funguje aplikace po náhled PDF, odeslání do datové schránky
selže.

## Struktura
- `public/` – část běžící v prohlížeči
- `server/` – server a moduly (kontrola, PDF, XML, datová schránka)
- `data/ciselnik.json` – číselník tiskopisů, `data/zdroj/` – jeho zdroj,
  `tools/prevod.js` – převod zdroje do JSON

Vzorové tiskopisy ZAD01 až ZAD03 používají vymyšlené údaje.