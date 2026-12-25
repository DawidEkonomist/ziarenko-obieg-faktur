// Wspolne dla prob: logowanie do probnego n8n i czyszczenie probnego rejestru. Odmawia pracy na prawdziwym folderze projektu.
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert'; import { fileURLToPath } from 'node:url';
export const F = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'faktury'), U = process.env.N8N_URL, W = process.env.ZIARENKO_WYMIANA, k = JSON.parse(fs.readFileSync(process.env.ZIARENKO_KONTO));
assert(U && W && !path.resolve(W).startsWith(path.resolve(F, '..')), 'tylko dane próbne'); export const spij = (ms) => new Promise((r) => setTimeout(r, ms));
const l = await fetch(U + '/rest/login', { method: 'POST', headers: { 'content-type': 'application/json', 'browser-id': 'ziarenko' }, body: JSON.stringify({ emailOrLdapLoginId: k.email, password: k.password }) });
const h = { cookie: l.headers.getSetCookie()[0].split(';')[0], 'browser-id': 'ziarenko' }, get = async (s) => (await (await fetch(U + '/rest' + s, { headers: h })).json()).data;
const pr = (await get('/projects/personal')).id, id = (await get(`/projects/${pr}/data-tables?take=100`)).data.find((t) => t.name === 'ziarenko_rejestr').id;
export const rejestr = async () => (await get(`/projects/${pr}/data-tables/${id}/rows?take=250`)).data;
// czyszczenie tylko danych probnych (folder wymiany jest poza projektem, pilnuje tego asercja wyzej)
await fetch(U + `/rest/projects/${pr}/data-tables/${id}/rows?filter=` + encodeURIComponent(JSON.stringify({ type: 'and', filters: [{ columnName: 'sprawa', condition: 'neq', value: '' }] })), { method: 'DELETE', headers: h });
for (const d of ['do wpisania', 'wyniki']) for (const n of fs.readdirSync(path.join(W, d))) fs.unlinkSync(path.join(W, d, n));
assert.equal((await rejestr()).length, 0, 'rejestr próbny musi być pusty');
