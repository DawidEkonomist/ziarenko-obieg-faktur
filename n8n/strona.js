// Why Code: jedna strona HTML z dwóch tabel. Każdy tekst z faktury przechodzi przez e(), bo pochodzi z obcego pliku.
const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const zl = (n) => n == null || n === '' ? '' : Number(n).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+,)/g, ' ') + ' zł';
const r = $('Rejestr').all().map((i) => i.json).filter((x) => x.sprawa).sort((a, b) => b.id - a.id);
const a = $('Awarie').all().map((i) => i.json).filter((x) => x.kiedy).reverse();
const ile = (s) => r.filter((x) => x.status === s).length;
const link = (x) => /^http:\/\/(localhost|127\.0\.0\.1):\d+\/form-waiting\//.test(x.link || '') ? `<a href="${e(x.link)}" target="_blank" rel="noopener">Zdecyduj</a>` : '';
const wiersz = (x) => `<tr><td>${e(x.sprawa)}</td><td>${e(x.numer || x.plik)}</td><td>${e(x.dostawca || 'nieznany')}</td><td class="k">${zl(x.brutto)}</td><td>${e(x.status)}</td><td>${e(x.nr_wpisu || x.opis)} ${link(x)}</td></tr>`;
const kafel = (t, n) => `<div><b>${n}</b>${t}</div>`;
const tabela = (w) => `<table><tr><th>Sprawa</th><th>Faktura</th><th>Dostawca</th><th>Brutto</th><th>Status</th><th>Wpis albo powód</th></tr>${w.map(wiersz).join('')}</table>`;
const czeka = r.filter((x) => x.status === 'do decyzji');
const html = `<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Rejestr faktur Ziarenko</title><style>
body{font:16px/1.5 "Segoe UI",sans-serif;color:#2b2118;background:#faf6ef;max-width:1100px;margin:32px auto;padding:0 20px}h1{margin:0}.kafle{display:flex;gap:12px;flex-wrap:wrap;margin:24px 0}.kafle div{background:#fff;border:1px solid #e5dac8;border-radius:8px;padding:12px 18px}.kafle b{display:block;font-size:28px}
.t{overflow-x:auto}table{border-collapse:collapse;width:100%;background:#fff}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #eee4d4;vertical-align:top}.k{text-align:right;white-space:nowrap}a{color:#8a3b12;font-weight:600}</style>
<h1>Rejestr faktur</h1><p>Ziarenko, firma zmyślona. Projekt szkoleniowy.</p><div class="kafle">${kafel('do decyzji', czeka.length)}${kafel('do wpisania', ile('do wpisania'))}${kafel('wpisane', ile('wpisana'))}${kafel('do ręcznego wpisania', ile('do ręcznego wpisania'))}${kafel('odrzucone', ile('odrzucona'))}${kafel('błąd wpisu', ile('błąd wpisu'))}${kafel('awarie', a.length)}</div>
${czeka.length ? `<h2>Czekają na decyzję</h2><div class="t">${tabela(czeka)}</div>` : '<p>Nic nie czeka na decyzję.</p>'}<h2>Wszystkie</h2><div class="t">${tabela(r)}</div>
${a.length ? `<h2>Awarie</h2><ul>${a.slice(0, 20).map((x) => `<li>${e(x.kiedy)}: ${e(x.przeplyw)}, ${e(x.wezel)}: ${e(x.blad)}</li>`).join('')}</ul>` : ''}</html>`;
return [{ json: { html } }];
