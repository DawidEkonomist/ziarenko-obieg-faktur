// Czysty start: kopiuje rejestr, Ksiege i folder wymiany do podanego folderu, dopiero potem je oprozni. Uzycie: node od-nowa.mjs <folder na kopie>
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert'; import { fileURLToPath } from 'node:url';
const P = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), U = 'http://127.0.0.1:5680', C = process.argv[2]; assert(C, 'podaj folder na kopię');
const k = JSON.parse(fs.readFileSync(path.join(P, 'n8n/dane/konto-testowe.json')));
const l = await fetch(U + '/rest/login', { method: 'POST', headers: { 'content-type': 'application/json', 'browser-id': 'ziarenko' }, body: JSON.stringify({ emailOrLdapLoginId: k.email, password: k.password }) }); assert(l.ok);
const h = { cookie: l.headers.getSetCookie()[0].split(';')[0], 'browser-id': 'ziarenko' }, get = async (s) => (await (await fetch(U + '/rest' + s, { headers: h })).json()).data;
const pr = (await get('/projects/personal')).id, id = (await get(`/projects/${pr}/data-tables?take=100`)).data.find((t) => t.name === 'ziarenko_rejestr').id, u = `/projects/${pr}/data-tables/${id}/rows`;
const kopia = path.join(C, 'kopia ' + new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')); fs.mkdirSync(kopia, { recursive: true });
fs.writeFileSync(path.join(kopia, 'rejestr.json'), JSON.stringify((await get(u + '?take=250')).data, null, 1)); fs.cpSync(path.join(P, 'wymiana'), path.join(kopia, 'wymiana'), { recursive: true });
const ks = path.join(P, 'ksiega/dane/ksiega.csv'); if (fs.existsSync(ks)) { fs.copyFileSync(ks, path.join(kopia, 'ksiega.csv')); fs.unlinkSync(ks); }
await fetch(U + '/rest' + u + '?filter=' + encodeURIComponent(JSON.stringify({ type: 'and', filters: [{ columnName: 'sprawa', condition: 'neq', value: '' }] })), { method: 'DELETE', headers: h });
for (const d of ['do wpisania', 'wpisane', 'blad', 'wyniki']) for (const n of fs.readdirSync(path.join(P, 'wymiana', d))) if (/^S\d+\./.test(n)) fs.unlinkSync(path.join(P, 'wymiana', d, n));
console.log('kopia:', kopia, '| w rejestrze zostało', (await get(u + '?take=250')).data.length);
