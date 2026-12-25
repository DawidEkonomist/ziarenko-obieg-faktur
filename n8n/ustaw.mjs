// Stawia przeplywy w dzialajacym n8n: konto testowe, 3 tabele, dostawcy, 6 przeplywow. Mozna uruchamiac wiele razy.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { PRZEPLYWY, TABELE } from './przeplywy.mjs';
const TU = path.dirname(fileURLToPath(import.meta.url)), URLN = process.env.N8N_URL || 'http://127.0.0.1:5680', KONTO = process.env.ZIARENKO_KONTO || path.join(TU, 'dane', 'konto-testowe.json');
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(URLN)) throw new Error('Tylko n8n na tym komputerze');
let ciastko = '';
async function api(m, sciezka, body) {
  const o = await fetch(URLN + '/rest' + sciezka, { method: m, headers: { 'content-type': 'application/json', cookie: ciastko, 'browser-id': 'ziarenko' }, body: body && JSON.stringify(body) });
  const c = o.headers.getSetCookie().find((x) => x.startsWith('n8n-auth=')); if (c) ciastko = c.split(';')[0];
  const t = await o.text(); if (!o.ok) throw Object.assign(new Error(`${m} ${sciezka}: ${o.status} ${t.slice(0, 300)}`), { kod: o.status });
  return t ? JSON.parse(t).data : null;
}
for (let i = 0; ; i++) {   // n8n odpowiada, zanim jest gotowy
  try { await api('GET', '/settings'); break; } catch (e) { if (i > 90) throw e; await new Promise((r) => setTimeout(r, 1000)); }
}
if (!fs.existsSync(KONTO)) {
  const k = { email: 'ksiegowa@ziarenko.test', password: 'Zi1' + crypto.randomBytes(15).toString('base64url') };
  await api('POST', '/owner/setup', { ...k, firstName: 'Księgowa', lastName: 'Ziarenko' });
  fs.mkdirSync(path.dirname(KONTO), { recursive: true }); fs.writeFileSync(KONTO, JSON.stringify(k));
}
const k = JSON.parse(fs.readFileSync(KONTO)); await api('POST', '/login', { emailOrLdapLoginId: k.email, password: k.password });
const projekt = (await api('GET', '/projects/personal')).id;
const sa = (await api('GET', `/projects/${projekt}/data-tables?take=100`)).data;
for (const [name, kol] of Object.entries(TABELE)) if (!sa.find((t) => t.name === name)) {
  const t = await api('POST', `/projects/${projekt}/data-tables`, { name, columns: Object.entries(kol).map(([n, type]) => ({ name: n, type })) });
  if (name === 'ziarenko_dostawcy') await api('POST', `/projects/${projekt}/data-tables/${t.id}/insert`, { data: JSON.parse(fs.readFileSync(path.join(TU, '..', 'faktury', 'dostawcy.json'))), returnType: 'count' });
}
for (const p of PRZEPLYWY) {
  let w; try { w = await api('GET', '/workflows/' + p.id); } catch (e) { if (![403, 404].includes(e.kod)) throw e; }
  const { active, ...cialo } = p;
  w = w ? await api('PATCH', `/workflows/${p.id}?forceSave=true`, { ...cialo, versionId: w.versionId }) : await api('POST', '/workflows', cialo);
  if (w.id !== p.id) throw new Error('n8n zmienił identyfikator: ' + w.id);
  await api('POST', `/workflows/${w.id}/activate`, { versionId: w.versionId });
  console.log('działa:', p.name);
}
