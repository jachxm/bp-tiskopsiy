const http = require('http');
const path = require('path');
const fs = require('fs');
const SLOZKA_PUBLIC = path.join(__dirname, '..', 'public');
const SOUBOR_CISELNIKU = path.join(__dirname, '..', 'data', 'ciselnik.json');
const TYPY = {
	'.html': 'text/html; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
};
const { zkontrolujZpravu, oriznoutHodnoty } = require('./kontrola');
const { vytvorXml } = require('./xml');
const { vytvorPdf } = require('./pdf');
const { odesliDoDatovky } = require('./datovka');
const ciselnik = JSON.parse(fs.readFileSync(SOUBOR_CISELNIKU, 'utf8'));

const server = http.createServer((req, res) => {
	console.log(req.method, req.url);
	const adresa = new URL(req.url, 'http://localhost').pathname;
	if (adresa === '/api/ciselnik') {
		fs.readFile(SOUBOR_CISELNIKU, (err, data) => {
			if (err) {
				console.log(err);
				res.writeHead(500);
				res.end('Číselník nelze načíst');
				return;
			}
			console.log('Číselník načten');
			console.log('Hledám soubor:', SOUBOR_CISELNIKU);
			res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
			res.end(data);
		});
		return;
	}

	if (req.method === 'POST' && adresa === '/api/odeslat') {
		let telo = '';
		req.on('data', (cast) => {
			telo += cast;
		});
		req.on('end', async () => {
			try {
				const zprava = JSON.parse(telo);
				oriznoutHodnoty(zprava);
				const chyby = zkontrolujZpravu(zprava, ciselnik);
				if (chyby.length > 0) {
					res.writeHead(400, {
						'Content-Type': 'application/json; charset=utf-8',
					});
					res.end(JSON.stringify({ stav: 'chyba', chyby }));
					return;
				}
				console.log('Přijata zpráva:', zprava);
				const xml = vytvorXml(zprava, ciselnik);
				const pdf = await vytvorPdf(zprava, ciselnik);
				const vysledek = await odesliDoDatovky(pdf, xml, zprava.kod);
				console.log('Výsledek odeslání do datovky:', vysledek);
				res.writeHead(200, {
					'Content-Type': 'application/json; charset=utf-8',
				});
				res.end(
					JSON.stringify({
						stav: 'odeslano',
						dmId: vysledek,
					}),
				);
			} catch (chyba) {
				console.error('Chyba při odesílání do datovky:', chyba.message);
				res.writeHead(502, {
					'Content-Type': 'application/json; charset=utf-8',
				});
				res.end(JSON.stringify({ stav: 'chyba' }));
			}
		});
		return;
	}

	if (req.method === 'POST' && adresa === '/api/nahled') {
		let telo = '';
		req.on('data', (cast) => {
			telo += cast;
		});
		req.on('end', async () => {
			try {
				const zprava = JSON.parse(telo);
				oriznoutHodnoty(zprava);
				const chyby = zkontrolujZpravu(zprava, ciselnik);
				if (chyby.length > 0) {
					res.writeHead(400, {
						'Content-Type': 'application/json; charset=utf-8',
					});
					res.end(JSON.stringify({ stav: 'chyba', chyby }));
					return;
				}
				console.log('Přijata zpráva:', zprava);
				const xml = vytvorXml(zprava, ciselnik);
				const pdf = await vytvorPdf(zprava, ciselnik);
				res.writeHead(200, {
					'Content-Type': 'application/json; charset=utf-8',
				});
				res.end(
					JSON.stringify({
						stav: 'prijato',
						xml: xml,
						pdf: pdf.toString('base64'),
					}),
				);
			} catch (chyba) {
				res.writeHead(400, {
					'Content-Type': 'application/json; charset=utf-8',
				});
				res.end(JSON.stringify({ stav: 'chyba' }));
			}
		});
		return;
	}

	const nazev = adresa === '/' ? 'index.html' : adresa;
	const cesta = path.join(SLOZKA_PUBLIC, nazev);
	if (!cesta.startsWith(SLOZKA_PUBLIC + path.sep)) {
		res.writeHead(403);
		res.end('Zakázáno');
		return;
	}

	fs.readFile(cesta, (err, data) => {
		if (err) {
			res.writeHead(404);
			console.log('Soubor nenalezen:', cesta);
			res.end('Nenalezeno');
			return;
		}
		const typ = TYPY[path.extname(cesta)] || 'application/octet-stream';
		console.log('Odesílám soubor:', cesta, 'typ:', typ);
		res.writeHead(200, { 'Content-Type': typ });
		res.end(data);
	});
});

server.listen(3000, () => {
	console.log('Server běží na http://localhost:3000, ahoj');
});
