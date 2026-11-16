//funkce pro odeslání zprávy do datové schránky
const https = require('https');

function odesliDoDatovky(pdf, xml, kod) {
	const telo = sestavZpravu(pdf, xml, kod);
	return new Promise((resolve, reject) => {
		const adresa = new URL(process.env.DS_URL);
		const prihlaseni = Buffer.from(
			`${process.env.DS_JMENO}:${process.env.DS_HESLO}`,
		).toString('base64');
		const pozadavek = https.request(
			adresa,
			{
				method: 'POST',
				headers: {
					'Content-Type': 'text/xml; charset=utf-8',
					'Content-Length': Buffer.byteLength(telo),
					Authorization: 'Basic ' + prihlaseni,
				},
			},
			(odpoved) => {
				let odpovedTelo = '';
				odpoved.on('data', (chunk) => {
					odpovedTelo += chunk;
				});
				odpoved.on('end', () => {
					if (odpoved.statusCode !== 200) {
						reject(new Error('Datovka vrátila HTTP ' + odpoved.statusCode));
						return;
					}
					const kodShoda = odpovedTelo.match(/<(?:\w+:)?dmStatusCode>(.*?)</);
					const zpravaShoda = odpovedTelo.match(
						/<(?:\w+:)?dmStatusMessage>(.*?)</,
					);
					const idShoda = odpovedTelo.match(/<(?:\w+:)?dmID>(.*?)</);

					const stav = kodShoda ? kodShoda[1] : '';
					if (stav !== '0000') {
						reject(
							new Error(
								'Datovka vrátila chybu ' +
									stav +
									': ' +
									(zpravaShoda ? zpravaShoda[1] : ''),
							),
						);
						return;
					}
					resolve(idShoda ? idShoda[1] : '');
				});
			},
		);

		pozadavek.on('error', reject);
		pozadavek.write(telo);
		pozadavek.end();
	});
}

function sestavZpravu(pdf, xml, kod) {
	return `
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
<soapenv:Body>
    <p:CreateMessage xmlns:p="http://isds.czechpoint.cz/v20"
 xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
 <p:dmEnvelope>
 <p:dmSenderOrgUnit xsi:nil="true"/>
 <p:dmSenderOrgUnitNum xsi:nil="true"/>
 <p:dbIDRecipient>${process.env.DS_PRIJEMCE}</p:dbIDRecipient>
    <p:dmRecipientOrgUnit xsi:nil="true"/>
 <p:dmRecipientOrgUnitNum xsi:nil="true"/>
 <p:dmToHands xsi:nil="true"/>
 <p:dmAnnotation>Tiskopis ${kod}</p:dmAnnotation>
 <p:dmRecipientRefNumber xsi:nil="true"/>
 <p:dmSenderRefNumber xsi:nil="true"/>
 <p:dmRecipientIdent xsi:nil="true"/>
 <p:dmSenderIdent xsi:nil="true"/>
 <p:dmLegalTitleLaw xsi:nil="true"/>
 <p:dmLegalTitleYear xsi:nil="true"/>
 <p:dmLegalTitleSect xsi:nil="true"/>
 <p:dmLegalTitlePar xsi:nil="true"/>
 <p:dmLegalTitlePoint xsi:nil="true"/>
 <p:dmPersonalDelivery>0</p:dmPersonalDelivery>
 <p:dmAllowSubstDelivery xsi:nil="true"/>
 </p:dmEnvelope>
 <p:dmFiles>
 <p:dmFile dmMimeType="application/pdf" dmFileMetaType="main"
dmFileDescr="tiskopis.pdf">
 <p:dmEncodedContent>${pdf.toString('base64')}</p:dmEncodedContent>
 </p:dmFile>
<p:dmFile dmMimeType="application/xml" dmFileMetaType="enclosure" dmFileDescr="tiskopis.xml">
    <p:dmEncodedContent>${Buffer.from(xml).toString('base64')}</p:dmEncodedContent>
</p:dmFile>
 </p:dmFiles>
</p:CreateMessage>
</soapenv:Body>
</soapenv:Envelope>
`;
}

module.exports = { odesliDoDatovky };
