console.log('formular.js načten');
const kod = new URLSearchParams(window.location.search).get('kod');
let zpravaKPotvrzeni = null;

function zkontrolujPole(pole, hodnota) {
	if (pole.povinne && !hodnota) {
		return 'pole je povinné.';
	}

	if (hodnota === '') {
		return '';
	}

	if (pole.minDelka && hodnota.length < pole.minDelka) {
		return 'pole je příliš krátké.';
	}

	if (pole.maxDelka && hodnota.length > pole.maxDelka) {
		return 'pole je příliš dlouhé.';
	}

	if (pole.vzor && !new RegExp(pole.vzor).test(hodnota)) {
		return 'pole neodpovídá vzoru.';
	}

	return '';
}

function zkontrolujVsechnaPole(poleKOdeslani) {
	let jeVsechnoSpravne = true;
	for (const pole of poleKOdeslani) {
		const radek = document.getElementById('radek_' + pole.id);
		const stara = radek.querySelector('.chyba');
		if (stara) stara.remove();

		const chyba = zkontrolujPole(pole, hodnotaPole(pole.id));
		if (chyba) {
			jeVsechnoSpravne = false;
			const chybaDiv = document.createElement('div');
			chybaDiv.className = 'chyba';
			chybaDiv.textContent = chyba;
			radek.appendChild(chybaDiv);
		}
	}
	return jeVsechnoSpravne;
}

function odeslatHodnoty(viditelnaPole, tiskopis) {
	const hodnoty = {};
	console.log('odesílám hodnoty pro tiskopis:', viditelnaPole);
	for (const pole of viditelnaPole) {
		hodnoty[pole.id] = hodnotaPole(pole.id);
	}
	const zprava = {
		kod: tiskopis.kod,
		hodnoty: hodnoty,
	};
	fetch('/api/nahled', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(zprava),
	})
		.then((odpoved) => odpoved.json())
		.then((vysledek) => {
			if (vysledek.stav === 'prijato') {
				document.getElementById('formular').hidden = true;
				document.getElementById('odeslat').hidden = true;
				zpravaKPotvrzeni = zprava;
				document.getElementById('nahledPdf').src =
					'data:application/pdf;base64,' + vysledek.pdf;
				document.getElementById('nahledPdf').hidden = false;
				document.getElementById('tlacitka').hidden = false;
				document.getElementById('potvrdit').disabled = false;
			}
		})
		.catch((chyba) => console.error('Chyba při odesílání:', chyba));
}

function zpet() {
	document.getElementById('formular').hidden = false;
	document.getElementById('odeslat').hidden = false;
	document.getElementById('nahledPdf').hidden = true;
	document.getElementById('tlacitka').hidden = true;
	document.getElementById('vysledek').hidden = true;
}

function potvrdit() {
	document.getElementById('vysledek').hidden = true;
	document.getElementById('potvrdit').disabled = true;
	fetch('/api/odeslat', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(zpravaKPotvrzeni),
	})
		.then((response) => response.json())
		.then((data) => {
			if (data.stav === 'odeslano') {
				document.getElementById('vysledek').textContent =
					'Zpráva byla úspěšně odeslána. ID: ' + data.dmId;
				document.getElementById('vysledek').hidden = false;
				document.getElementById('vysledek').style.color = 'green';
				document.getElementById('tlacitka').hidden = true;
				document.getElementById('zpet').disabled = true;
			} else {
				console.error('Chyba při odesílání:', data);
				document.getElementById('vysledek').textContent =
					'Došlo k chybě při odesílání zprávy.';
				document.getElementById('vysledek').hidden = false;
				document.getElementById('vysledek').style.color = 'red';
				document.getElementById('potvrdit').disabled = false;
			}
		})
		.catch((error) => {
			console.error('Chyba při odesílání:', error);
			document.getElementById('vysledek').textContent =
				'Došlo k chybě při odesílání zprávy.';
			document.getElementById('vysledek').hidden = false;
			document.getElementById('vysledek').style.color = 'red';
			document.getElementById('potvrdit').disabled = false;
		});
}

//pomocná funkce pro získání viditelných polí
function ziskejViditelnaPole(ciselnik, tiskopis) {
	const viditelne = [];
	for (const polozka of tiskopis.pole) {
		const pole = ciselnik.pole[polozka.poleId];
		const radek = document.getElementById('radek_' + pole.id);
		if (pole.typ !== 'popis' && !radek.hidden) viditelne.push(pole);
	}
	return viditelne;
}

//funkce vykreslí formulář podle kódu tiskopisu
function vykresliTiskopis(ciselnik, tiskopis) {
	document.getElementById('nazev_tiskopisu').textContent = tiskopis.nazev;
	const formular = document.getElementById('formular');

	for (const polozka of tiskopis.pole) {
		const pole = ciselnik.pole[polozka.poleId];
		const radek = document.createElement('div');
		radek.id = 'radek_' + pole.id;

		if (pole.typ === 'text') {
			const label = document.createElement('label');
			label.textContent = pole.popisek + ' ';
			label.htmlFor = pole.id;

			const input = document.createElement('input');
			input.type = 'text';
			input.id = pole.id;

			radek.appendChild(label);
			radek.appendChild(input);
		}

		if (pole.typ === 'vyber') {
			const label = document.createElement('label');
			label.textContent = pole.popisek + ' ';
			label.htmlFor = pole.id;

			const select = document.createElement('select');

			const vyzva = document.createElement('option');
			vyzva.value = '';
			vyzva.textContent = 'Vyberte…';
			select.appendChild(vyzva);

			select.id = pole.id;
			console.log(
				'Vytvářím select pro pole:',
				pole.id,
				's možnostmi:',
				pole.hodnoty,
			);
			for (const moznost of pole.hodnoty) {
				const option = document.createElement('option');
				option.value = moznost.kod;
				option.textContent = moznost.nazev;
				select.appendChild(option);
			}

			radek.appendChild(label);
			radek.appendChild(select);
		}

		if (pole.typ === 'radio') {
			const popisek = document.createElement('div');
			popisek.className = 'popis';
			popisek.textContent = pole.popisek;
			radek.appendChild(popisek);
			for (const moznost of pole.hodnoty) {
				const id = pole.id + '_' + moznost.kod;

				const radio = document.createElement('input');
				radio.type = 'radio';
				radio.name = pole.id;
				radio.id = id;
				radio.value = moznost.kod;

				const label = document.createElement('label');
				label.className = 'radio';
				label.textContent = moznost.nazev;
				label.htmlFor = id;

				const volba = document.createElement('div');
				volba.className = 'radio';
				volba.appendChild(radio);
				volba.appendChild(label);
				radek.appendChild(volba);
			}
		}

		if (pole.typ === 'popis') {
			// Přidá popisek pod pole
			const popisek = document.createElement('div');
			popisek.className = 'popis';
			popisek.textContent = pole.popisek;
			radek.appendChild(popisek);
		}
		if (pole.typ === 'datum') {
			// Přidá popisek pod pole
			const label = document.createElement('label');
			label.textContent = pole.popisek + ' ';
			label.htmlFor = pole.id;

			const input = document.createElement('input');
			input.type = 'date';
			input.id = pole.id;

			radek.appendChild(label);
			radek.appendChild(input);
		}

		formular.appendChild(radek);
	}
}

// kontroluje podmínky pro zobrazení polí a aktualizuje jejich viditelnost
function aktualizujPodminky(tiskopis) {
	for (const pole of tiskopis.pole) {
		if (pole.zobrazitPokud) {
			const potrebna = pole.zobrazitPokud.hodnota;
			const aktualni = hodnotaPole(pole.zobrazitPokud.poleId);
			document.getElementById('radek_' + pole.poleId).hidden =
				aktualni !== potrebna;
		}
	}
}

//získá hodnotu pole podle jeho id, pro textové a select pole vrací hodnotu, pro radio vrací hodnotu vybraného radio buttonu
function hodnotaPole(poleId) {
	const prvek = document.getElementById(poleId);
	if (prvek) return prvek.value.trim();

	const vybrane = document.querySelector(
		'input[name="' + poleId + '"]:checked',
	);
	return vybrane ? vybrane.value : '';
}

//získá číselník z API a vykreslí formulář podle kódu tiskopisu v URL
fetch('/api/ciselnik')
	.then((odpoved) => {
		if (!odpoved.ok) {
			throw new Error('Číselník se nepodařilo načíst');
		}
		return odpoved.json();
	})
	.then((ciselnik) => {
		const tiskopis = ciselnik.tiskopisy[kod];
		vykresliTiskopis(ciselnik, tiskopis);
		aktualizujPodminky(tiskopis);
		document
			.getElementById('formular')
			.addEventListener('change', () => aktualizujPodminky(tiskopis));
		document.getElementById('odeslat').addEventListener('click', () => {
			const poleKOdeslani = ziskejViditelnaPole(ciselnik, tiskopis);
			if (!zkontrolujVsechnaPole(poleKOdeslani)) return;

			odeslatHodnoty(poleKOdeslani, tiskopis);
		});
		document.getElementById('zpet').addEventListener('click', () => {
			zpet();
		});
		document.getElementById('potvrdit').addEventListener('click', () => {
			potvrdit();
		});
	})
	.catch((chyba) => {
		console.error(chyba);
	});
