module.exports = {
    viditelnaPole,
    zkontrolujZpravu,
    oriznoutHodnoty
  };

function oriznoutHodnoty(zprava){
    for (const key of Object.keys(zprava.hodnoty)) {
        if (typeof zprava.hodnoty[key] === 'string') {
            zprava.hodnoty[key] = zprava.hodnoty[key].trim();
        }
    }
}

function viditelnaPole(zprava, ciselnik) {
    const tiskopis = ciselnik.tiskopisy[zprava.kod];
    if (!tiskopis) return [];

    return tiskopis.pole.filter((polozka) => {
        if (!polozka.zobrazitPokud) return true;

        const kdo = polozka.zobrazitPokud.poleId;
        const co = polozka.zobrazitPokud.hodnota;
        return zprava.hodnoty[kdo] === co;
    });
}

function zkontrolujPole(pole, hodnota) {
    if (typeof hodnota !== 'string') {return "neplatný typ hodnoty";}
    
    if (pole.povinne && !hodnota) {
        return  "pole je povinné.";
    }

    if (hodnota === "") { return ""; }
    
    if(pole.minDelka && hodnota.length < pole.minDelka) {
        return "pole je příliš krátké.";
    }

    if(pole.maxDelka && hodnota.length > pole.maxDelka) {
        return "pole je příliš dlouhé.";
    }

    if(pole.vzor && !new RegExp(pole.vzor).test(hodnota)) {
        return "pole neodpovídá vzoru.";
    }

    if(pole.hodnoty && !pole.hodnoty.some(h => h.kod === hodnota)) {
        return "neplatná hodnota";
    }

    return "";
}

    function zkontrolujZpravu(zprava, ciselnik) {
    const tiskopis = ciselnik.tiskopisy[zprava.kod];
    if(!tiskopis) return ["neplatný kód tiskopisu"];
    const chyby = [];
    for (const polozka of viditelnaPole(zprava, ciselnik)) {
        const pole = ciselnik.pole[polozka.poleId];
        if (pole.typ === "popis") continue;
        const chyba = zkontrolujPole(pole, zprava.hodnoty[polozka.poleId] ?? "");
        if(chyba) { chyby.push(pole.id + ": " + chyba); }
    }
    return chyby;
}
