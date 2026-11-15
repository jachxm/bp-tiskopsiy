fetch('/api/ciselnik')
    .then(odpoved => odpoved.json())
    .then(ciselnik => {
        const seznam = document.getElementById('seznam_tiskopisu');
        
        for (const tiskopis of Object.values(ciselnik.tiskopisy)) {
           const polozka = document.createElement('li');
           const odkaz = document.createElement('a');
            odkaz.href = "formular.html?kod=" + tiskopis.kod;
            odkaz.textContent = tiskopis.kod + " - " + tiskopis.nazev;
            polozka.appendChild(odkaz);
            seznam.appendChild(polozka);
        };
        });

