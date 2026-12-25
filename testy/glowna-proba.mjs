// Glowna proba na wlasciwym n8n z prawdziwym robotem Power Automate. Niczego nie czysci; nie ruszy, gdy rejestr ma juz wpisy.
// Czesc 1: node glowna-proba.mjs wyslij | Czesc 2: node glowna-proba.mjs sprawdz (czeka na robota i porownuje Ksiege z kluczem)
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert'; import { fileURLToPath } from 'node:url';
const P = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), U = 'http://127.0.0.1:5680', F = path.join(P, 'faktury'), CZAS = path.join(P, 'testy', 'glowna-proba-czas.json');
const spij = (ms) => new Promise((r) => setTimeout(r, ms)), k = JSON.parse(fs.readFileSync(path.join(P, 'n8n/dane/konto-testowe.json')));
const l = await fetch(U + '/rest/login', { method: 'POST', headers: { 'content-type': 'application/json', 'browser-id': 'ziarenko' }, body: JSON.stringify({ emailOrLdapLoginId: k.email, password: k.password }) });
assert(l.ok, 'logowanie ' + l.status); const h = { cookie: l.headers.getSetCookie()[0].split(';')[0], 'browser-id': 'ziarenko' };
const get = async (s) => (await (await fetch(U + '/rest' + s, { headers: h })).json()).data;
const pr = (await get('/projects/personal')).id, id = (await get(`/projects/${pr}/data-tables?take=100`)).data.find((t) => t.name === 'ziarenko_rejestr').id;
const rejestr = async () => (await get(`/projects/${pr}/data-tables/${id}/rows?take=250`)).data;
const czekaj = async (f, s, co) => { for (const t = Date.now(); Date.now() - t < s * 1000; await spij(1500)) { const r = await rejestr().catch(() => null); if (r && f(r)) return r; } throw new Error('za długo: ' + co); };
const oczek = fs.readFileSync(path.join(F, 'oczekiwane.csv'), 'utf8').replace(/^\ufeff/, '').trim().split(/\r?\n/).slice(1).map((x) => x.split(';')), licz = (r) => r.reduce((a, x) => ({ ...a, [x.status]: (a[x.status] || 0) + 1 }), {});
if (process.argv[2] === 'wyslij') {
  assert.equal((await rejestr()).length, 0, 'rejestr nie jest pusty'); const t0 = Date.now();
  for (const [plik] of oczek) { const d = new FormData(); d.append('field-0', new Blob([fs.readFileSync(path.join(F, plik))], { type: 'application/pdf' }), plik); const o = await fetch(U + '/form/ziarenko-faktura', { method: 'POST', body: d }); assert.equal(o.status, 200, plik); }
  const r = await czekaj((r) => r.length === 60 && r.every((x) => x.status !== 'dobra' && (!x.powody || x.link)), 90, 'przyjęcie'); console.log('60 przyjętych w', ((Date.now() - t0) / 1000).toFixed(1), 's', licz(r));
  for (const [plik, , , , , , , , , powod] of oczek) assert.equal(r.find((y) => y.plik === plik).powody, powod, plik); console.log('OK powody zgodne 60/60');
  for (const x of r.filter((y) => y.link)) { const d = new FormData(); d.append('field-0', ['nip', 'dostawca'].includes(x.powody) ? 'Odrzuć' : 'Zatwierdź'); d.append('field-1', 'główna próba'); const o = await fetch(x.link, { method: 'POST', body: d }); assert(o.ok, 'decyzja ' + o.status); }
  fs.writeFileSync(CZAS, JSON.stringify({ start: t0 })); console.log('decyzje', licz(await czekaj((r) => !r.some((x) => x.status === 'do decyzji' || x.status === 'zatwierdzona'), 60, 'decyzje')));
} else {
  const r = await czekaj((r) => r.length === 60 && !r.some((x) => ['do wpisania', 'dobra', 'zatwierdzona', 'do decyzji'].includes(x.status)), 1500, 'robot');
  console.log(licz(r)); const w = r.filter((x) => x.status === 'wpisana'), s = w.map((x) => x.sekundy).sort((a, b) => a - b);
  console.log('sekundy na fakturę: min', s[0].toFixed(1), 'mediana', s[s.length >> 1].toFixed(1), 'max', s.at(-1).toFixed(1), 'razem min', (s.reduce((a, b) => a + b, 0) / 60).toFixed(1), '| całość od wysłania', ((Date.now() - JSON.parse(fs.readFileSync(CZAS)).start) / 60000).toFixed(1), 'min');
  for (const x of r.filter((x) => x.status === 'błąd wpisu')) console.log('BŁĄD', x.sprawa, x.opis);
  const pl = (x) => (+x).toFixed(2).replace('.', ','), ks = fs.readFileSync(path.join(P, 'ksiega/dane/ksiega.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map((x) => x.split(';')); let zle = 0;
  for (const x of w) { const o = oczek.find((y) => y[0] === x.plik), z = ks.find((y) => y[0] === x.nr_wpisu), ma = z && z.slice(1).join(';').replace(/[ \u00a0]/g, ' '), chce = [o[1], o[3], o[2], o[4], o[5], pl(o[6]), pl(o[7]), pl(o[8])].join(';'); if (ma !== chce) { zle++; console.log('RÓŻNICA', x.sprawa, '\n ma  ', ma, '\n chce', chce); } }
  console.log(`Księga: ${ks.length} wierszy, zgodne z kluczem ${w.length - zle}/${w.length}, powtórzone ${ks.length - new Set(ks.map((x) => x[1] + x[2])).size}`);
}
