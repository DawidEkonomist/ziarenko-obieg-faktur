// Proby awarii na danych probnych. Kroki: A (znika folder, dwie takie same faktury naraz) i B (po restarcie n8n decyzja nadal dziala).
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert'; import { fileURLToPath } from 'node:url';
const F = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'faktury'), U = process.env.N8N_URL, W = process.env.ZIARENKO_WYMIANA, spij = (ms) => new Promise((r) => setTimeout(r, ms));
assert(!path.resolve(W).startsWith(path.resolve(F, '..')));
const wyslij = async (plik, nazwa = plik) => { const d = new FormData(); d.append('field-0', new Blob([fs.readFileSync(path.join(F, plik))], { type: 'application/pdf' }), nazwa); assert.equal((await fetch(U + '/form/ziarenko-faktura', { method: 'POST', body: d })).status, 200); };
const strona = async () => (await fetch(U + '/webhook/ziarenko-rejestr')).text();
const wiersze = async () => [...(await strona()).split('<h2>Wszystkie</h2>')[1].matchAll(/<tr><td>(S\d+)<\/td>.*?<\/tr>/g)].map((m) => m[0]);
const linki = async () => [...new Set([...(await strona()).matchAll(/href="([^"]+form-waiting[^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&')))];
const czekaj = async (f, s, co) => { for (const t = Date.now(); Date.now() - t < s * 1000; await spij(1000)) if (await f()) return ((Date.now() - t) / 1000).toFixed(0); throw new Error('za długo: ' + co); };
const ileAwarii = (s) => +s.match(/<b>(\d+)<\/b>awarie/)[1];
const O = fs.readFileSync(path.join(F, 'oczekiwane.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map((x) => x.split(';')), dobre = O.filter((x) => !x[9]).map((x) => x[0]), konto = O.find((x) => x[9] === 'konto')[0];
if (process.argv[2] === 'A') {
  await import('./probne.mjs');   // czysty rejestr na start
  const przed = (await wiersze()).length;
  await Promise.all([wyslij(dobre[0]), wyslij(dobre[0], 'ta-sama.pdf')]); await czekaj(async () => (await wiersze()).length === przed + 2 && (await linki()).length === 1, 20, 'dwie naraz');
  console.log('OK dwie takie same naraz: jedna do robota, druga zatrzymana');
  const d = path.join(W, 'do wpisania'); fs.renameSync(d, d + '-znikl'); fs.writeFileSync(d, 'blokada');
  const bylo = ileAwarii(await strona()); await wyslij(dobre[1]); await czekaj(async () => ileAwarii(await strona()) > bylo, 30, 'awaria'); console.log('OK brak folderu: awaria widoczna na stronie');
  fs.unlinkSync(d); fs.renameSync(d + '-znikl', d); const ile = fs.readdirSync(d).length;
  console.log('OK po naprawie sprawa wróciła sama po', await czekaj(async () => fs.readdirSync(d).length === ile + 1, 150, 'powrót'), 's');
  await wyslij(konto); await czekaj(async () => (await linki()).length === 2, 20, 'decyzja'); console.log('A gotowe, czekają 2 decyzje');
} else {
  const l = await linki(); assert.equal(l.length, 2, 'decyzje przetrwały restart');
  const zla = await fetch(l[0].replace(/(signature|token)=[^&]+/i, '$1=zly')); console.log('podrobiony link: kod', zla.status); assert(!zla.ok);
  for (const x of l) { const d = new FormData(); d.append('field-0', 'Zatwierdź'); d.append('field-1', 'po restarcie'); assert((await fetch(x, { method: 'POST', body: d })).ok); }
  await czekaj(async () => (await linki()).length === 0, 20, 'po restarcie'); const s = await strona(); assert(s.includes('do ręcznego wpisania')); console.log('OK po restarcie decyzje działają');
}
