const fs = require('fs');
const path = require('path');
const { zkontrolujZpravu } = require('./kontrola');
const { vytvorPdf } = require('./pdf');
const ciselnik = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'data', 'ciselnik.json'), 'utf8')
);

const zprava = {
  kod: 'ZAD01',
  hodnoty: {
    ddProvozniUtvar: 'PR',
    jmeno: 'Jáchym',
    prijmeni: 'Winter',
    rodneCislo: '123456789',
    ddUcty: 'jeden',
    ucet1: '12345678/1234',
    idKlienta: 'A123',
    zpusobAutorizace: 'smsNeboPodpis',
    datum: '2026-11-05'
  }
};

vytvorPdf(zprava, ciselnik)
  .then(buffer => {
    fs.writeFileSync('vystup.pdf', buffer);
  })
  .catch(chyba => console.error("Chyba při vytváření PDF:", chyba));
