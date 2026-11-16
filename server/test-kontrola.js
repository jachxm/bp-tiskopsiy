const fs = require('fs');
const path = require('path');
const { zkontrolujZpravu } = require('./kontrola');
const { vytvorXml } = require('./xml');

const ciselnik = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'data', 'ciselnik.json'), 'utf8')
);

const zprava = {
  kod: 'ZAD02',
  hodnoty: {
    ddProvozniUtvar: 'PR',
    nazevKlienta: 'Škola ',
    pro: 'moravský kraj',
    ico: '12345678',
    idKlienta: 'A123',
    prihlasovani: 'uzivatele',
    jmeno: 'Jan Novák',
    datum: '2026-11-16'
  }
}


//console.log(vytvorXml(zprava, ciselnik));

//console.log("kontrola zprávy")
//console.log(zkontrolujZpravu(zprava, ciselnik));
console.log(zprava)


/*

Ruční test serveru z konzole prohlížeče:  otevřít http://localhost:3000, F12, Console, a vložit:
fetch('/api/odeslat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ kod: 'ZAD03', hodnoty: {} })
}).then(r => r.json()).then(v => console.log(v));

Očekávaná odpověd : { "stav": "chyba", "chyby": [...] }
*/