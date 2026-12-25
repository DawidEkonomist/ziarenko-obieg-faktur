// Proba calosci na dzialajacym n8n: 60 faktur przez formularz, decyzje przez formularz, udawany robot.
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert';
import { F, U, W, spij, rejestr } from './probne.mjs';
const czekaj = async (f, s, co) => { for (const t = Date.now(); Date.now() - t < s * 1000; await spij(500)) { const r = await rejestr(); if (f(r)) return r; } console.log(co, (await rejestr()).map((r) => r.status + ':' + r.sprawa).join(' ')); throw new Error('za długo: ' + co); };
const oczek = fs.readFileSync(path.join(F, 'oczekiwane.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map((x) => x.split(';'));
const awarie = async () => +(await (await fetch(U + '/webhook/ziarenko-rejestr')).text()).match(/<b>(\d+)<\/b>awarie/)[1], byloAwarii = await awarie();   // stare awarie zostaja, licza sie nowe
const t0 = Date.now();
for (const [plik] of oczek) { const d = new FormData(); d.append('field-0', new Blob([fs.readFileSync(path.join(F, plik))], { type: 'application/pdf' }), plik); const o = await fetch(U + '/form/ziarenko-faktura', { method: 'POST', body: d }); assert.equal(o.status, 200, plik); }
let r = await czekaj((r) => r.length === 60 && r.every((x) => x.status === 'do wpisania' || x.link), 60, 'przyjęcie'); console.log('60 przyjętych w', ((Date.now() - t0) / 1000).toFixed(1), 's');
for (const [plik, numer, dostawca, nip, data, termin, netto, vat, brutto, powod] of oczek) { const x = r.find((y) => y.plik === plik); assert.equal(x.powody, powod, plik); assert.equal(x.status, powod ? 'do decyzji' : 'do wpisania', plik); if (powod !== 'nieczytelna') assert.deepEqual([x.numer, x.nip, x.data, x.termin, x.netto, x.vat, x.brutto], [numer, nip, data, termin, +netto, +vat, +brutto], plik); }
assert.equal(fs.readdirSync(path.join(W, 'do wpisania')).length, 45); console.log('OK 45 dobrych, 15 zatrzymanych, wszystkie powody zgodne');
const decyduj = async (x, co) => { const d = new FormData(); d.append('field-0', co); d.append('field-1', 'próba'); const o = await fetch(x.link, { method: 'POST', body: d }); assert(o.ok, 'decyzja ' + o.status); };
for (const x of r.filter((y) => y.link)) await decyduj(x, ['nip', 'dostawca'].includes(x.powody) ? 'Odrzuć' : 'Zatwierdź');
r = await czekaj((r) => !r.some((x) => x.status === 'do decyzji' || x.status === 'zatwierdzona'), 40, 'decyzje');
const ile = (s) => r.filter((x) => x.status === s).length; assert.deepEqual([ile('do wpisania'), ile('odrzucona'), ile('do ręcznego wpisania')], [48, 5, 7]);
assert.equal(fs.readdirSync(path.join(W, 'do wpisania')).length, 48); console.log('OK decyzje: 3 zatwierdzone dla robota, 5 odrzuconych, 7 do ręcznego wpisania');
for (const [i, n] of fs.readdirSync(path.join(W, 'do wpisania')).entries()) { const z = JSON.parse(fs.readFileSync(path.join(W, 'do wpisania', n), 'utf8').replace(/^\ufeff/, '')); fs.writeFileSync(path.join(W, 'wyniki', n), JSON.stringify(i ? { sprawa: z.sprawa, status: 'wpisana', nr_wpisu: 'KZ/' + i, opis: '', sekundy: '3,5', zakonczono: '2026-12-25 12:00:00' } : { sprawa: z.sprawa, status: 'błąd wpisu', nr_wpisu: '', opis: 'okno nie odpowiada', sekundy: '1', zakonczono: '2026-12-25 12:00:00' })); }
r = await czekaj((r) => !r.some((x) => x.status === 'do wpisania'), 75, 'odbiór'); assert.deepEqual([r.filter((x) => x.status === 'wpisana').length, r.filter((x) => x.status === 'błąd wpisu').length], [47, 1]); assert.equal(r.find((x) => x.nr_wpisu === 'KZ/1').sekundy, 3.5);
const s = await (await fetch(U + '/webhook/ziarenko-rejestr')).text(); assert(s.includes('<b>47</b>wpisane')); assert.equal(await awarie(), byloAwarii, 'nowe awarie'); console.log('OK odbiór wyników i strona rejestru, 0 nowych awarii');
