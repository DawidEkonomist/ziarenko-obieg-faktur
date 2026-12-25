const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { odczytaj, sprawdz, nipPoprawny } = require('../n8n/kontrola.js');
const F = path.join(__dirname, '..', 'faktury');
const wiersze = fs.readFileSync(path.join(F, 'oczekiwane.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map((l) => l.split(';'));
const teksty = JSON.parse(fs.readFileSync(path.join(__dirname, 'teksty.json'), 'utf8')), dost = JSON.parse(fs.readFileSync(path.join(F, 'dostawcy.json'), 'utf8'));
test('60 faktur: kazda decyzja zgodna ze spisana odpowiedzia', () => {
  const znane = []; let dobre = 0;
  for (const [plik, numer, dostawca, nip, data, termin, netto, vat, brutto, powod] of wiersze) {
    const f = odczytaj(teksty[plik]), w = sprawdz(f, dost, znane);
    assert.deepEqual(w.powody, powod ? [powod] : [], plik);
    if (powod !== 'nieczytelna') assert.deepEqual([f.numer, f.nip, f.data, f.termin, f.netto, f.vat, f.brutto], [numer, nip, data, termin, +netto, +vat, +brutto], plik);
    if (!powod) { dobre++; znane.push(f.nip + '|' + f.numer); assert.equal(w.dostawca, dostawca); }
  }
  assert.equal(dobre, 45); assert.equal(wiersze.length, 60);
});
test('nip i pusty tekst', () => { assert.ok(nipPoprawny('5260250274')); assert.ok(!nipPoprawny('5260250275')); assert.ok(!nipPoprawny('')); assert.deepEqual(sprawdz(odczytaj(''), dost, []).powody, ['nieczytelna']); });
test('kilka powodow naraz', () => { const f = { numer: 'X', nip: dost[0].nip, data: '2026-12-01', termin: '2026-12-02', netto: 20000, vat: 1000, brutto: 21001, konto: '0' }; assert.deepEqual(sprawdz(f, dost, []).powody, ['suma', 'konto', 'kwota']); });
