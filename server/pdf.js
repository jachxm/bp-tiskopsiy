const PDFdocument = require('pdfkit');
const path = require('path');
const { viditelnaPole } = require('./kontrola');

function vytvorPdf(zprava, ciselnik) {
	const tiskopis = ciselnik.tiskopisy[zprava.kod];
	if (!tiskopis) {
		throw new Error(`Neznámý kód tiskopisu: ${zprava.kod}`);
	}
	return new Promise((resolve, reject) => {
		const doc = new PDFdocument();
		doc.registerFont(
			'normal',
			path.join(__dirname, 'fonty', 'OpenSans-Regular.ttf'),
		);
		doc.registerFont(
			'tucne',
			path.join(__dirname, 'fonty', 'OpenSans-Bold.ttf'),
		);
		doc.font('normal');

		const kousky = [];
		doc.on('data', (kus) => kousky.push(kus));
		doc.on('end', () => {
			resolve(Buffer.concat(kousky));
		});
		doc.on('error', reject);

		const caraY = doc.y - 20;
		doc.strokeColor('#2e3e96')
			.lineWidth(10)
			.moveTo(doc.page.margins.left, caraY)
			.lineTo(doc.page.width - doc.page.margins.right, caraY)
			.stroke();
            doc.moveDown();

		// Vytvoření nadpisu
        doc.font('tucne').fontSize(16);
		doc.text(tiskopis.nazev, { align: 'center'});
		doc.font('normal').fontSize(12);
		doc.moveDown();
		//procházení polí a výpis jejich popisu a hodnot do PDF
		for (const polozka of viditelnaPole(zprava, ciselnik)) {
			const pole = ciselnik.pole[polozka.poleId];

			if (pole.typ === 'popis') {
				doc.text(pole.popisek, { align: 'justify' });
				doc.moveDown();
				continue;
			}

			const hodnota = zprava.hodnoty[pole.id] ?? '';
			let zobrazenaHodnota = hodnota;
			if (pole.hodnoty) {
				const moznost = pole.hodnoty.find((h) => h.kod === hodnota);
				if (moznost) zobrazenaHodnota = moznost.nazev;
			}

            if (pole.typ === 'datum') {
				zobrazenaHodnota = new Date(zobrazenaHodnota).toLocaleDateString('cs-CZ');
			}

			doc.text(
				`${pole.popisek} ${zobrazenaHodnota}`.trim(),
			);
			doc.moveDown();
		}

		const stranky = doc.bufferedPageRange();
		for (let i = 0; i < stranky.count; i++) {
			doc.switchToPage(i);
			doc.font('normal').fontSize(10);
			const patickaY = doc.page.height - doc.page.margins.bottom - 28;
			doc.fillColor('#2e3e96');
            doc.text(
				'adresa: sadasdasdasdad, tel: 123456789\n' +
					'datová schránka: asdasdas, Banka abc',
				doc.page.margins.left,
				patickaY,
				{
					align: 'justify',
					width:
						(doc.page.width - doc.page.margins.left - doc.page.margins.right) / 2,
				}
			);
            doc.fillColor("black");
			doc.text(
				`${tiskopis.kod}\n ${tiskopis.vydani}`,
				doc.page.margins.left,
				patickaY,
				{
					align: 'right',
					width:
						doc.page.width - doc.page.margins.left - doc.page.margins.right,
					lineBreak: false,
				}
			);
		}

		doc.end();
	});
}

module.exports = { vytvorPdf };
