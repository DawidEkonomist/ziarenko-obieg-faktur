// Czyta tekst faktury i sprawdza 7 rzeczy. Ten sam kod trafia do nodu Code w n8n (wstawia go zbuduj-workflow.mjs).
const PROG = 20000;

function liczba(t) {
  return t == null ? null : Math.round(parseFloat(t.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')) * 100) / 100;
}
function data(t) {
  const m = t && t.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : t || null;
}
function odczytaj(tekst) {
  const t = (tekst || '').replace(/[\u00a0\u202f]/g, ' ');
  const z = (...w) => { for (const x of w) { const m = t.match(x); if (m) return m[1].trim(); } return null; };
  const KW = '(-?\\d[\\d ]*,\\d{2})';
  return {
    numer: z(/Numer faktury:\s*([^\n]+)/, /Faktura nr\s+([^\n]+)/),
    nip: (z(/(?:^|\n)\s*NIP:?\s+([\d-]{10,13})/) || '').replace(/-/g, '') || null,
    data: data(z(/Data wystawienia:\s*(\d{4}-\d\d-\d\d)/, /Wystawiono\s+(\d\d\.\d\d\.\d{4})/)),
    termin: data(z(/Termin płatności:\s*(\d{4}-\d\d-\d\d)/, /płatne do\s+(\d\d\.\d\d\.\d{4})/)),
    netto: liczba(z(new RegExp('Netto:\\s*' + KW), new RegExp('Wartość netto\\s+' + KW))),
    vat: liczba(z(new RegExp('\\nVAT:\\s*' + KW), new RegExp('Kwota VAT\\s+' + KW))),
    brutto: liczba(z(new RegExp('Brutto:\\s*' + KW), new RegExp('Do zapłaty\\s+' + KW))),
    konto: (z(/(?:Konto:|Nr rachunku)\s*((?:\d ?){26})/) || '').replace(/ /g, '') || null,
  };
}
function nipPoprawny(n) {
  if (!/^\d{10}$/.test(n || '')) return false;
  const k = [6, 5, 7, 2, 3, 4, 5, 6, 7].reduce((s, w, i) => s + w * +n[i], 0) % 11;
  return k === +n[9];
}
// znane: numery juz przyjete, w postaci "nip|numer"
function sprawdz(f, dostawcy, znane) {
  const powody = [];
  const brak = Object.entries(f).filter(([, v]) => v === null || Number.isNaN(v)).map(([k]) => k);
  if (brak.length) return { ...f, dostawca: null, status: 'do decyzji', powody: ['nieczytelna'], opis: 'Nie odczytano: ' + brak.join(', ') };
  const d = dostawcy.find((x) => x.nip === f.nip);
  if (!nipPoprawny(f.nip)) powody.push('nip');
  else if (!d) powody.push('dostawca');
  if (Math.round((f.netto + f.vat - f.brutto) * 100) !== 0) powody.push('suma');
  if (d && d.konto !== f.konto) powody.push('konto');
  if (znane.includes(f.nip + '|' + f.numer)) powody.push('duplikat');
  if (f.brutto >= PROG) powody.push('kwota');
  const zl = (n) => n.toFixed(2).replace('.', ',') + ' zł';
  const OPIS = { nip: 'NIP ma złą cyfrę kontrolną', dostawca: 'Nie znamy tego dostawcy', suma: `Netto + VAT to ${zl(f.netto + f.vat)}, a na fakturze jest ${zl(f.brutto)}`,
    konto: 'Numer konta jest inny niż zapisany u dostawcy. Zadzwoń, zanim zapłacisz', duplikat: 'Ta faktura już była', kwota: `Kwota od ${PROG} zł wymaga zgody` };
  return { ...f, dostawca: d ? d.nazwa : null, status: powody.length ? 'do decyzji' : 'dobra', powody, opis: powody.map((p) => OPIS[p]).join('. ') };
}
if (typeof module !== 'undefined') module.exports = { odczytaj, sprawdz, nipPoprawny, liczba };
