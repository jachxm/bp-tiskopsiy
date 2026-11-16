module.exports = {vytvorXml};

const { viditelnaPole } = require ('./kontrola');


function escapujXml(text){
    //převzato a upraveno z https://gist.github.com/mootoh/5131361
        return text.replace(/&/g, '&amp;')
               .replace(/</g, '&lt;')
               .replace(/>/g, '&gt;')
               .replace(/'/g, '&apos;')
               .replace(/"/g, '&quot;');
  }


function vytvorXml(zprava, ciselnik) {
    const tiskopis = ciselnik.tiskopisy[zprava.kod];
    if(!tiskopis) return null;
    
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += " <tiskopis>\n";
    xml += "  <kod>"+zprava.kod+"</kod>\n";
    xml += "  <vydani>"+tiskopis.vydani+"</vydani>\n";
    xml += "  <hodnoty>\n";
    for (const polozka of viditelnaPole(zprava, ciselnik)) {
        const pole = ciselnik.pole[polozka.poleId];
        if (pole.typ === "popis") continue;
        const prvekXml = pole.prvekXml;
        const hodnota = zprava.hodnoty[polozka.poleId] ?? "";
        xml += "   <"+prvekXml+">"+escapujXml(hodnota)+"</"+prvekXml+">\n";
        }
    xml += "  </hodnoty>\n";
    xml += " </tiskopis>\n";
    return xml;
}   